from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from backend.database import get_db
from backend.modules.admin.models import SMTPConfig
from backend.modules.email_marketing.models import EmailCampaign, EmailSend
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import logging
import uuid
from datetime import datetime
from backend.modules.email_marketing.utils.tracking_utils import record_email_send

router = APIRouter(tags=["emails"])

logger = logging.getLogger(__name__)

class EmailSendRequest(BaseModel):
    recipients: List[str]
    subject: str
    html_content: str
    from_name: Optional[str] = None
    campaign_name: str = "Email Campaign"

class EmailSendResponse(BaseModel):
    success: bool
    message: str
    sent_count: int
    failed_count: int
    failed_emails: List[str] = []
    campaign_id: Optional[int] = None

@router.post("/send", response_model=EmailSendResponse)
async def send_email(request: EmailSendRequest, db: Session = Depends(get_db)):
    """
    Send emails using the active SMTP configuration with tracking
    """
    try:
        # Get active SMTP config
        smtp_config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
        if not smtp_config:
            raise HTTPException(status_code=400, detail="No active SMTP configuration found")
        
        # Validate recipients
        if not request.recipients:
            raise HTTPException(status_code=400, detail="No recipients specified")
        
        sent_count = 0
        failed_count = 0
        failed_emails = []
        campaign_id = None
        
        # Setup SMTP connection
        if smtp_config.use_ssl:
            server = smtplib.SMTP_SSL(smtp_config.host, smtp_config.port, timeout=10)
        else:
            server = smtplib.SMTP(smtp_config.host, smtp_config.port, timeout=10)
            if smtp_config.use_tls:
                server.starttls()
        
        # Login to SMTP server
        server.login(smtp_config.username, smtp_config.password)
        
        # Send emails to each recipient
        for recipient in request.recipients:
            try:
                # Use utility to record send and update metrics
                safe_from_name = request.from_name if request.from_name is not None else ""
                if campaign_id is not None:
                    campaign_id = record_email_send(
                        db=db,
                        recipient=recipient,
                        subject=request.subject,
                        html_content=request.html_content,
                        from_name=safe_from_name,
                        campaign_name=request.campaign_name,
                        smtp_from_email=smtp_config.from_email,
                        campaign_id=campaign_id
                    )
                else:
                    campaign_id = record_email_send(
                        db=db,
                        recipient=recipient,
                        subject=request.subject,
                        html_content=request.html_content,
                        from_name=safe_from_name,
                        campaign_name=request.campaign_name,
                        smtp_from_email=smtp_config.from_email
                    )
                # Create message with tracking
                msg = MIMEMultipart('alternative')
                msg['Subject'] = request.subject
                msg['From'] = f"{safe_from_name} <{smtp_config.from_email}>" if safe_from_name else smtp_config.from_email
                msg['To'] = recipient
                html_part = MIMEText(request.html_content, 'html')
                msg.attach(html_part)
                server.send_message(msg)
                sent_count += 1
                logger.info(f"Email sent successfully to {recipient}")
            except Exception as e:
                failed_count += 1
                failed_emails.append(recipient)
                logger.error(f"Failed to send email to {recipient}: {str(e)}")
        
        # Close SMTP connection
        server.quit()
        
        # Prepare response
        if failed_count == 0:
            message = f"Successfully sent {sent_count} emails"
        else:
            message = f"Sent {sent_count} emails, {failed_count} failed"
        
        return EmailSendResponse(
            success=failed_count == 0,
            message=message,
            sent_count=sent_count,
            failed_count=failed_count,
            failed_emails=failed_emails,
            campaign_id=campaign_id
        )
        
    except Exception as e:
        logger.error(f"Email sending error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to send emails: {str(e)}")

def add_tracking_to_html(html_content: str, tracking_id: str, campaign_id: Optional[int] = None) -> str:
    """
    Add tracking pixel and contact form link to HTML content with unique tracking_id and campaign_id
    """
    # Add tracking pixel for email opens
    tracking_pixel = f'<img src="https://erp.airansuite.com/api/email_marketing/tracking/open/{tracking_id}" width="1" height="1" style="display:none;" />'
    
    # Add contact form link with campaign and mail references
    contact_form_link = ""
    if campaign_id:
        contact_form_link = f'''
        <div style="margin: 20px 0; padding: 15px; background-color: #f8f9fa; border-radius: 5px; text-align: center;">
            <p style="margin: 0 0 10px 0; color: #333; font-size: 16px;">Have questions? We'd love to hear from you!</p>
            <a href="https://erp.airansuite.com/contact?campaign_id={campaign_id}&source_id={tracking_id}" 
               style="display: inline-block; background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">
                Contact Us
            </a>
        </div>
        '''
    
    # Insert tracking pixel before closing body tag
    if '</body>' in html_content:
        html_content = html_content.replace('</body>', f'{tracking_pixel}</body>')
    else:
        html_content += tracking_pixel
    
    # Insert contact form link before closing body tag (after tracking pixel)
    if '</body>' in html_content:
        html_content = html_content.replace('</body>', f'{contact_form_link}</body>')
    else:
        html_content += contact_form_link
    
    return html_content

@router.get("/smtp-status")
async def get_smtp_status(db: Session = Depends(get_db)):
    """
    Check if SMTP is configured and active
    """
    smtp_config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
    
    if not smtp_config:
        return {"configured": False, "message": "No active SMTP configuration found"}
    
    return {
        "configured": True,
        "host": smtp_config.host,
        "port": smtp_config.port,
        "from_email": smtp_config.from_email,
        "connection_name": smtp_config.connection_name
    } 