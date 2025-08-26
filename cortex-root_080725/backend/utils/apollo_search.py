import requests
import logging
from typing import Dict, List, Optional, Any
from sqlalchemy.orm import Session
from backend.modules.admin.models import ApolloSearchConfig

logger = logging.getLogger(__name__)

class ApolloSearchService:
    """Service class for Apollo Search API operations"""
    
    def __init__(self, db: Session):
        self.db = db
        self.config = self._get_active_config()
    
    def _get_active_config(self) -> Optional[ApolloSearchConfig]:
        """Get the active Apollo Search configuration"""
        return self.db.query(ApolloSearchConfig).filter(ApolloSearchConfig.is_active == True).first()
    
    def _get_headers(self) -> Dict[str, str]:
        """Get headers for API requests"""
        if not self.config:
            raise ValueError("No active Apollo Search configuration found")
        
        return {
            'X-API-KEY': self.config.api_key,
            'Content-Type': 'application/json'
        }
    
    def search_people(self, 
                     query: str = None,
                     organization_domains: List[str] = None,
                     titles: List[str] = None,
                     departments: List[str] = None,
                     seniority_levels: List[str] = None,
                     locations: List[str] = None,
                     contact_email_status: List[str] = None,
                     page: int = 1,
                     per_page: int = 25) -> Dict[str, Any]:
        """
        Search for people using Apollo Search API
        
        Args:
            query: Main search query (will be used as organization domain if no domains provided)
            organization_domains: List of organization domains to search
            titles: List of job titles to filter by
            departments: List of departments to filter by
            seniority_levels: List of seniority levels to filter by
            locations: List of locations to filter by
            contact_email_status: List of email statuses to filter by
            page: Page number for pagination
            per_page: Number of results per page
            
        Returns:
            Dictionary containing search results
        """
        if not self.config:
            raise ValueError("No active Apollo Search configuration found")
        
        # Prepare search parameters
        search_data = {
            "api_key": self.config.api_key,
            "page": page,
            "per_page": per_page
        }
        
        # Add filters if provided
        if organization_domains:
            search_data["q_organization_domains"] = organization_domains
        elif query:
            search_data["q_organization_domains"] = [query]
        
        if titles:
            search_data["q_titles"] = titles
        if departments:
            search_data["q_departments"] = departments
        if seniority_levels:
            search_data["q_seniority_levels"] = seniority_levels
        if locations:
            search_data["q_locations"] = locations
        if contact_email_status:
            search_data["contact_email_status"] = contact_email_status
        
        try:
            response = requests.post(
                f'{self.config.base_url}/people/search',
                headers=self._get_headers(),
                json=search_data,
                timeout=30
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"Apollo Search API error: {str(e)}")
            raise
    
    def enrich_person(self, 
                     email: str = None,
                     domain: str = None,
                     first_name: str = None,
                     last_name: str = None) -> Dict[str, Any]:
        """
        Enrich person data using Apollo Search API
        
        Args:
            email: Email address to enrich
            domain: Company domain
            first_name: First name
            last_name: Last name
            
        Returns:
            Dictionary containing enriched person data
        """
        if not self.config:
            raise ValueError("No active Apollo Search configuration found")
        
        # Prepare enrich parameters
        enrich_data = {
            "api_key": self.config.api_key
        }
        
        if email:
            enrich_data["email"] = email
        elif domain and first_name and last_name:
            enrich_data.update({
                "domain": domain,
                "first_name": first_name,
                "last_name": last_name
            })
        else:
            raise ValueError("Either email or domain + first_name + last_name must be provided")
        
        try:
            response = requests.post(
                f'{self.config.base_url}/people/match',
                headers=self._get_headers(),
                json=enrich_data,
                timeout=30
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"Apollo Enrich API error: {str(e)}")
            raise
    
    def search_organizations(self, 
                           query: str,
                           page: int = 1,
                           per_page: int = 25) -> Dict[str, Any]:
        """
        Search for organizations using Apollo Search API
        
        Args:
            query: Search query (organization domain)
            page: Page number for pagination
            per_page: Number of results per page
            
        Returns:
            Dictionary containing organization search results
        """
        if not self.config:
            raise ValueError("No active Apollo Search configuration found")
        
        search_data = {
            "api_key": self.config.api_key,
            "page": page,
            "per_page": per_page,
            "q_organization_domains": [query]
        }
        
        try:
            response = requests.post(
                f'{self.config.base_url}/organizations/search',
                headers=self._get_headers(),
                json=search_data,
                timeout=30
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"Apollo Organization Search API error: {str(e)}")
            raise
    
    def get_rate_limits(self) -> Dict[str, str]:
        """
        Get current rate limit information
        
        Returns:
            Dictionary containing rate limit information
        """
        if not self.config:
            raise ValueError("No active Apollo Search configuration found")
        
        try:
            response = requests.get(
                f'{self.config.base_url}/people/search',
                headers=self._get_headers(),
                params={"api_key": self.config.api_key, "page": 1, "per_page": 1},
                timeout=10
            )
            
            return {
                "rate_limit_remaining": response.headers.get('X-RateLimit-Remaining', 'Unknown'),
                "rate_limit_reset": response.headers.get('X-RateLimit-Reset', 'Unknown'),
                "rate_limit_limit": response.headers.get('X-RateLimit-Limit', 'Unknown')
            }
        except requests.exceptions.RequestException as e:
            logger.error(f"Failed to get rate limits: {str(e)}")
            raise
    
    def test_connection(self) -> Dict[str, Any]:
        """
        Test the Apollo Search API connection
        
        Returns:
            Dictionary containing test results
        """
        if not self.config:
            raise ValueError("No active Apollo Search configuration found")
        
        try:
            # Simple test query
            test_data = {
                "api_key": self.config.api_key,
                "page": 1,
                "per_page": 1,
                "q_organization_domains": ["example.com"]  # Use a test domain
            }
            
            response = requests.post(
                f'{self.config.base_url}/people/search',
                headers=self._get_headers(),
                json=test_data,
                timeout=30
            )
            
            if response.status_code == 200:
                return {
                    "status": "success",
                    "message": "Successfully connected to Apollo Search API",
                    "rate_limit_remaining": response.headers.get('X-RateLimit-Remaining', 'Unknown')
                }
            else:
                return {
                    "status": "error",
                    "message": f"Apollo Search API returned status {response.status_code}: {response.text}"
                }
                
        except requests.exceptions.RequestException as e:
            logger.error(f"Apollo Search connection test failed: {str(e)}")
            return {
                "status": "error",
                "message": f"Failed to connect to Apollo Search API: {str(e)}"
            } 