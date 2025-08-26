from typing import Optional, Dict, Any
import requests
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from ..models import LinkedInConfig
from ..database import get_db

class LinkedInPublisher:
    def __init__(self, db: Session):
        self.db = db
        self.config = self._get_active_config()
        self.base_url = "https://api.linkedin.com/v2"
        self.headers = self._get_headers()

    def _get_active_config(self) -> Optional[LinkedInConfig]:
        """Get the active LinkedIn configuration"""
        return self.db.query(LinkedInConfig).filter(LinkedInConfig.is_active == True).first()

    def _get_headers(self) -> Dict[str, str]:
        """Get headers for LinkedIn API requests"""
        if not self.config or not self.config.access_token:
            raise ValueError("No active LinkedIn configuration found")
        
        return {
            'Authorization': f'Bearer {self.config.access_token}',
            'X-Restli-Protocol-Version': '2.0.0',
            'Content-Type': 'application/json'
        }

    def _check_token_expiry(self):
        """Check if token needs refresh and refresh if necessary"""
        if not self.config or not self.config.token_expires_at:
            return
        
        if datetime.now() >= self.config.token_expires_at:
            self._refresh_token()

    def _refresh_token(self):
        """Refresh the LinkedIn access token"""
        if not self.config:
            raise ValueError("No active LinkedIn configuration found")

        response = requests.post(
            'https://www.linkedin.com/oauth/v2/accessToken',
            data={
                'grant_type': 'refresh_token',
                'refresh_token': self.config.refresh_token,
                'client_id': self.config.client_id,
                'client_secret': self.config.client_secret
            }
        )
        response.raise_for_status()
        token_data = response.json()

        self.config.access_token = token_data['access_token']
        self.config.refresh_token = token_data.get('refresh_token', self.config.refresh_token)
        self.config.token_expires_at = datetime.now() + timedelta(seconds=token_data['expires_in'])
        
        self.db.commit()
        self.headers = self._get_headers()

    def publish_post(self, content: str, visibility: str = 'public', url: Optional[str] = None) -> Dict[str, Any]:
        """
        Publish a post to LinkedIn
        
        Args:
            content: The text content of the post
            visibility: 'public' or 'connections'
            url: Optional URL to include in the post
            
        Returns:
            Dict containing the post details and LinkedIn post ID
        """
        self._check_token_expiry()

        # Prepare the post data
        post_data = {
            "author": f"urn:li:organization:{self.config.organization_id}",
            "lifecycleState": "PUBLISHED",
            "specificContent": {
                "com.linkedin.ugc.ShareContent": {
                    "shareCommentary": {
                        "text": content
                    },
                    "shareMediaCategory": "NONE"
                }
            },
            "visibility": {
                "com.linkedin.ugc.MemberNetworkVisibility": visibility.upper()
            }
        }

        # Add URL if provided
        if url:
            post_data["specificContent"]["com.linkedin.ugc.ShareContent"]["shareMediaCategory"] = "ARTICLE"
            post_data["specificContent"]["com.linkedin.ugc.ShareContent"]["media"] = [{
                "status": "READY",
                "originalUrl": url
            }]

        # Make the API request
        response = requests.post(
            f"{self.base_url}/ugcPosts",
            headers=self.headers,
            json=post_data
        )
        response.raise_for_status()
        
        return {
            "linkedin_post_id": response.headers.get("x-restli-id"),
            "status": "published",
            "published_at": datetime.now().isoformat()
        }

    def get_post_metrics(self, post_id: str) -> Dict[str, Any]:
        """Get metrics for a published post"""
        self._check_token_expiry()

        response = requests.get(
            f"{self.base_url}/socialMetrics",
            headers=self.headers,
            params={
                "q": "organizationalEntity",
                "organizationalEntity": f"urn:li:organization:{self.config.organization_id}",
                "timeIntervals.timeGranularity.type": "TOTAL",
                "timeIntervals.timeRange.start": "0",
                "timeIntervals.timeRange.end": str(int(datetime.now().timestamp() * 1000))
            }
        )
        response.raise_for_status()
        
        return response.json()

def get_linkedin_publisher() -> LinkedInPublisher:
    """Get a LinkedIn publisher instance"""
    db = next(get_db())
    return LinkedInPublisher(db) 