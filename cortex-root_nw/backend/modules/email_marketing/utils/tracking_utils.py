import re
from typing import List, Dict, Any, Optional
from urllib.parse import urlparse, parse_qs, urlencode, urlunparse
import uuid

from backend.modules.email_marketing.models import EmailCampaign, EmailSend
from sqlalchemy.orm import Session
from datetime import datetime

def add_tracking_to_html(html_content: str, tracking_id: str, base_url: str = "https://erp.airansuite.com", campaign_id: Optional[int] = None) -> str:
    """
    Enhanced tracking function that adds open tracking pixel, click tracking, and contact form link
    """
    # Add tracking pixel for opens
    tracking_pixel = f'<img src="{base_url}/api/email_marketing/tracking/open/{tracking_id}" width="1" height="1" style="display:none;" />'
    
    # Add contact form link with campaign and mail references
    contact_form_link = ""
    if campaign_id:
        contact_form_link = f'''
        <div style="margin: 20px 0; padding: 15px; background-color: #f8f9fa; border-radius: 5px; text-align: center;">
            <p style="margin: 0 0 10px 0; color: #333; font-size: 16px;">Have questions? We'd love to hear from you!</p>
            <a href="{base_url}/contact?campaign_id={campaign_id}&source_id={tracking_id}" 
               style="display: inline-block; background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">
                Contact Us
            </a>
        </div>
        '''
    
    # Add tracking pixel to HTML
    if '</body>' in html_content:
        html_content = html_content.replace('</body>', f'{tracking_pixel}</body>')
    else:
        html_content += tracking_pixel
    
    # Add contact form link before closing body tag (after tracking pixel)
    if '</body>' in html_content:
        html_content = html_content.replace('</body>', f'{contact_form_link}</body>')
    else:
        html_content += contact_form_link
    
    # Add click tracking to all links
    html_content = add_click_tracking_to_links(html_content, tracking_id, base_url)
    
    return html_content

def add_click_tracking_to_links(html_content: str, tracking_id: str, base_url: str) -> str:
    """
    Replace all links in HTML with tracking URLs
    """
    # Pattern to match href attributes in anchor tags
    link_pattern = r'href=["\']([^"\']+)["\']'
    
    def replace_link(match):
        original_url = match.group(1)
        
        # Skip if it's already a tracking URL or a mailto link
        if 'mailto:' in original_url or base_url in original_url:
            return match.group(0)
        
        # Create tracking URL
        tracking_url = f"{base_url}/api/email_marketing/tracking/click/{tracking_id}?url={original_url}"
        return f'href="{tracking_url}"'
    
    return re.sub(link_pattern, replace_link, html_content)

def generate_tracking_id() -> str:
    """Generate a unique tracking ID"""
    return str(uuid.uuid4())

def extract_links_from_html(html_content: str) -> List[str]:
    """Extract all links from HTML content"""
    link_pattern = r'href=["\']([^"\']+)["\']'
    links = re.findall(link_pattern, html_content)
    return [link for link in links if not link.startswith('mailto:')]

def validate_email(email: str) -> bool:
    """Basic email validation"""
    email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(email_pattern, email) is not None

def parse_bounce_data(raw_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Parse bounce data from various email service providers
    """
    # Common bounce indicators
    bounce_indicators = [
        'bounce', 'bounced', 'failed', 'rejected', 'dropped', 
        'undelivered', 'delivery failed', 'mailbox full'
    ]
    
    # Extract email address
    email = None
    for key in ['email', 'recipient', 'to', 'address']:
        if key in raw_data:
            email = raw_data[key]
            break
    
    # Extract bounce reason
    reason = "Unknown"
    for key in ['reason', 'error', 'message', 'description']:
        if key in raw_data:
            reason = raw_data[key]
            break
    
    # Determine bounce type
    bounce_type = "soft"
    if any(indicator in reason.lower() for indicator in ['permanent', 'hard', 'invalid', 'does not exist']):
        bounce_type = "hard"
    
    return {
        "email": email,
        "bounce_type": bounce_type,
        "reason": reason,
        "raw_data": raw_data
    }

def calculate_delivery_rate(sent_count: int, bounce_count: int) -> float:
    """Calculate email delivery rate"""
    if sent_count == 0:
        return 0.0
    return ((sent_count - bounce_count) / sent_count) * 100

def calculate_engagement_rate(opens: int, clicks: int, sent_count: int) -> float:
    """Calculate overall engagement rate"""
    if sent_count == 0:
        return 0.0
    return ((opens + clicks) / sent_count) * 100

def format_tracking_url(base_url: str, tracking_id: str, action: str, **params) -> str:
    """Format tracking URLs consistently"""
    url = f"{base_url}/api/email_marketing/tracking/{action}/{tracking_id}"
    if params:
        query_string = urlencode(params)
        url += f"?{query_string}"
    return url 

def record_email_send(db: Session, recipient: str, subject: str, html_content: str, from_name: str, campaign_name: str = "Email Campaign", smtp_from_email: str = None, campaign_id: int = None) -> int:
    """
    Create or update EmailCampaign and EmailSend, increment total_sent, and return campaign_id.
    If campaign_id is provided, use it; otherwise, create a new campaign.
    """
    if campaign_id:
        campaign = db.query(EmailCampaign).filter(EmailCampaign.id == campaign_id).first()
    else:
        campaign = EmailCampaign(
            name=campaign_name,
            subject=subject,
            html_content=html_content,
            from_name=from_name,
            from_email=smtp_from_email,
            status='sent',
            sent_at=datetime.utcnow(),
            total_recipients=1
        )
        db.add(campaign)
        db.flush()  # Get campaign.id

    tracking_id = str(uuid.uuid4())
    email_send = EmailSend(
        campaign_id=campaign.id,
        recipient_email=recipient,
        tracking_id=tracking_id
    )
    db.add(email_send)
    campaign.total_sent = (campaign.total_sent or 0) + 1
    db.commit()
    return campaign.id 