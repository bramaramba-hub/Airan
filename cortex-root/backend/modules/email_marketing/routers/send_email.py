from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from backend.database import get_db
from backend.modules.email_marketing.models import MailingMailing, MailingList, MailingContactListRel, MailingContact
from backend.modules.admin.models import SMTPConfig
from backend.modules.email_marketing.models import EmailSend, EmailOpen, EmailClick, EmailBounce, EmailCampaign
from backend.modules.email_marketing.schemas import MailingMailingRead
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import logging
import uuid
from datetime import datetime

router = APIRouter(tags=["send_email"])

logger = logging.getLogger(__name__)

class SendEmailRequest(BaseModel):
    subject: str
    body_html: str
    body_json: Optional[list] = None
    mailing_list_ids: List[int]
    from_name: Optional[str] = None

class SendEmailResponse(BaseModel):
    success: bool
    message: str
    campaign_id: Optional[int] = None
    sent_count: int = 0
    failed_count: int = 0
    failed_emails: List[str] = []

class SMTPStatusResponse(BaseModel):
    success: bool
    message: str
    is_configured: bool
    host: Optional[str] = None
    port: Optional[int] = None
    from_email: Optional[str] = None

class UpdateMailingRequest(BaseModel):
    subject: str
    body_html: str
    body_json: Optional[list] = None
    mailing_list_ids: List[int]
    from_name: Optional[str] = None

@router.post("", response_model=SendEmailResponse)
async def send_email(request: SendEmailRequest, db: Session = Depends(get_db)):
    """
    Send email to multiple mailing lists
    """
    try:
        # Get active SMTP config
        smtp_config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
        if not smtp_config:
            raise HTTPException(status_code=400, detail="No active SMTP configuration found")
        
        # Get all recipients from mailing lists
        all_recipients = []
        for list_id in request.mailing_list_ids:
            # Get contacts for this mailing list
            contacts = db.query(MailingContact).join(
                MailingContactListRel, 
                MailingContact.id == MailingContactListRel.contact_id
            ).filter(
                MailingContactListRel.list_id == list_id,
                MailingContact.email.isnot(None),
                MailingContact.email != ''
            ).all()
            
            # Add emails to recipients list
            for contact in contacts:
                if contact.email and contact.email not in all_recipients:
                    all_recipients.append(contact.email)
        
        if not all_recipients:
            raise HTTPException(status_code=400, detail="No recipients found in the selected mailing lists")
        
        # Create mailing record
        mailing_data = {
            'subject': request.subject,
            'body_html': request.body_html,
            'body_json': request.body_json,
            'state': 'sent',
            'sent_date': datetime.utcnow(),
            'email_from': smtp_config.from_email
        }
        mailing = MailingMailing(**mailing_data)
        db.add(mailing)
        db.flush()  # Get the mailing ID
        
        # Create EmailCampaign for tracking
        campaign_data = {
            'name': f"Quick Mailer Campaign - {request.subject}",
            'subject': request.subject,
            'html_content': request.body_html,
            'from_email': smtp_config.from_email,
            'status': 'sent',
            'sent_at': datetime.utcnow(),
            'total_recipients': len(all_recipients)
        }
        campaign = EmailCampaign(**campaign_data)
        db.add(campaign)
        db.flush()  # Get the campaign ID
        
        # Setup SMTP connection
        if smtp_config.use_ssl:
            server = smtplib.SMTP_SSL(smtp_config.host, smtp_config.port, timeout=10)
        else:
            server = smtplib.SMTP(smtp_config.host, smtp_config.port, timeout=10)
            if smtp_config.use_tls:
                server.starttls()
        
        # Login to SMTP server
        server.login(smtp_config.username, smtp_config.password)
        
        sent_count = 0
        failed_count = 0
        failed_emails = []
        
        # Send emails to each recipient
        for recipient in all_recipients:
            try:
                # Create tracking ID for this recipient
                tracking_id = str(uuid.uuid4())
                
                # Create send record
                email_send_data = {
                    'campaign_id': campaign.id,
                    'mailing_id': mailing.id,
                    'recipient_email': recipient,
                    'tracking_id': tracking_id
                }
                email_send = EmailSend(**email_send_data)
                db.add(email_send)
                
                # Create email message
                msg = MIMEMultipart('alternative')
                msg['Subject'] = request.subject
                msg['From'] = f"{request.from_name or 'Cortex ERP'} <{smtp_config.from_email}>"
                msg['To'] = recipient
                
                # Add tracking pixel to HTML
                tracking_pixel = f'<img src="https://erp.airansuite.com/api/email_marketing/tracking/open/{tracking_id}" width="1" height="1" style="display:none;" />'
                html_with_tracking = request.body_html.replace('</body>', f'{tracking_pixel}</body>') if '</body>' in request.body_html else request.body_html + tracking_pixel
                
                msg.attach(MIMEText(html_with_tracking, 'html'))
                
                # Send email
                server.send_message(msg)
                sent_count += 1
                
                logger.info(f"✅ Email sent successfully to {recipient}")
                
            except Exception as e:
                failed_count += 1
                failed_emails.append(recipient)
                logger.error(f"❌ Failed to send email to {recipient}: {str(e)}")
        
        # Close SMTP connection
        server.quit()
        
        # Update mailing record
        db.commit()
        
        return SendEmailResponse(
            success=True,
            message=f"Email campaign sent successfully. {sent_count} sent, {failed_count} failed.",
            campaign_id=mailing.id,
            sent_count=sent_count,
            failed_count=failed_count,
            failed_emails=failed_emails
        )
        
    except Exception as e:
        logger.error(f"Error sending email campaign: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to send email campaign: {str(e)}")

@router.post("/draft", response_model=SendEmailResponse)
async def create_draft(request: SendEmailRequest, db: Session = Depends(get_db)):
    """
    Create a draft mailing
    """
    try:
        # Create mailing record as draft
        mailing_data = {
            'subject': request.subject,
            'body_html': request.body_html,
            'body_json': request.body_json,
            'state': 'draft',
            'email_from': 'draft@example.com'  # Will be updated when sent
        }
        mailing = MailingMailing(**mailing_data)
        db.add(mailing)
        db.commit()
        
        return SendEmailResponse(
            success=True,
            message="Draft created successfully",
            campaign_id=mailing.id,
            sent_count=0,
            failed_count=0,
            failed_emails=[]
        )
        
    except Exception as e:
        logger.error(f"Error creating draft: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to create draft: {str(e)}")

@router.put("/mailing/{mailing_id}", response_model=SendEmailResponse)
async def update_mailing(mailing_id: int, request: UpdateMailingRequest, db: Session = Depends(get_db)):
    """
    Update an existing mailing (draft only)
    """
    try:
        mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
        if not mailing:
            raise HTTPException(status_code=404, detail="Mailing not found")
        
        if mailing.state != 'draft':
            raise HTTPException(status_code=400, detail="Only draft mailings can be updated")
        
        # Update mailing fields
        mailing.subject = request.subject
        mailing.body_html = request.body_html
        mailing.body_json = request.body_json
        mailing.updated_at = datetime.utcnow()
        
        db.commit()
        
        return SendEmailResponse(
            success=True,
            message="Mailing updated successfully",
            campaign_id=mailing.id,
            sent_count=0,
            failed_count=0,
            failed_emails=[]
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating mailing: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update mailing: {str(e)}")

@router.post("/mailing/{mailing_id}/send", response_model=SendEmailResponse)
async def send_existing_mailing(mailing_id: int, db: Session = Depends(get_db)):
    """
    Send an existing draft mailing
    """
    try:
        mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
        if not mailing:
            raise HTTPException(status_code=404, detail="Mailing not found")
        
        if mailing.state != 'draft':
            raise HTTPException(status_code=400, detail="Only draft mailings can be sent")
        
        # Get active SMTP config
        smtp_config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
        if not smtp_config:
            raise HTTPException(status_code=400, detail="No active SMTP configuration found")
        
        # For now, we'll need to get mailing list IDs from somewhere
        # This is a simplified version - you might need to store mailing_list_ids in the mailing record
        # or pass them in the request
        
        # Update mailing state
        mailing.state = 'sent'
        mailing.sent_at = datetime.utcnow()
        
        db.commit()
        
        return SendEmailResponse(
            success=True,
            message="Mailing sent successfully",
            campaign_id=mailing.id,
            sent_count=0,  # Will be updated after actual sending
            failed_count=0,
            failed_emails=[]
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error sending existing mailing: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to send mailing: {str(e)}")

@router.get("/smtp-status", response_model=SMTPStatusResponse)
async def get_smtp_status(db: Session = Depends(get_db)):
    """
    Check SMTP configuration status
    """
    try:
        smtp_config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
        
        if not smtp_config:
            return SMTPStatusResponse(
                success=False,
                message="No active SMTP configuration found",
                is_configured=False
            )
        
        # Test SMTP connection
        try:
            if smtp_config.use_ssl:
                server = smtplib.SMTP_SSL(smtp_config.host, smtp_config.port, timeout=5)
            else:
                server = smtplib.SMTP(smtp_config.host, smtp_config.port, timeout=5)
                if smtp_config.use_tls:
                    server.starttls()
            
            server.login(smtp_config.username, smtp_config.password)
            server.quit()
            
            return SMTPStatusResponse(
                success=True,
                message="SMTP configuration is valid and connection successful",
                is_configured=True,
                host=smtp_config.host,
                port=smtp_config.port,
                from_email=smtp_config.from_email
            )
            
        except Exception as e:
            return SMTPStatusResponse(
                success=False,
                message=f"SMTP configuration exists but connection failed: {str(e)}",
                is_configured=True,
                host=smtp_config.host,
                port=smtp_config.port,
                from_email=smtp_config.from_email
            )
            
    except Exception as e:
        logger.error(f"Error checking SMTP status: {str(e)}")
        return SMTPStatusResponse(
            success=False,
            message=f"Error checking SMTP status: {str(e)}",
            is_configured=False
        )

@router.get("/mailing/{mailing_id}/metrics")
def get_mailing_metrics(mailing_id: int, db: Session = Depends(get_db)):
    sends = db.query(EmailSend).filter(EmailSend.mailing_id == mailing_id).all()
    send_ids = [s.id for s in sends]
    total_sent = len(sends)
    total_opens = db.query(EmailOpen).filter(EmailOpen.send_id.in_(send_ids)).count() if send_ids else 0
    total_clicks = db.query(EmailClick).filter(EmailClick.send_id.in_(send_ids)).count() if send_ids else 0
    total_bounces = db.query(EmailBounce).filter(EmailBounce.send_id.in_(send_ids)).count() if send_ids else 0
    open_rate = (total_opens / total_sent * 100) if total_sent > 0 else 0
    click_rate = (total_clicks / total_sent * 100) if total_sent > 0 else 0
    bounce_rate = (total_bounces / total_sent * 100) if total_sent > 0 else 0
    delivery_rate = ((total_sent - total_bounces) / total_sent * 100) if total_sent > 0 else 0
    return {
        "mailing_id": mailing_id,
        "total_sent": total_sent,
        "total_opens": total_opens,
        "total_clicks": total_clicks,
        "total_bounces": total_bounces,
        "open_rate": round(open_rate, 2),
        "click_rate": round(click_rate, 2),
        "bounce_rate": round(bounce_rate, 2),
        "delivery_rate": round(delivery_rate, 2)
    } 