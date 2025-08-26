from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from backend.database import get_db
from backend.modules.admin.models import SMTPConfig
from backend.modules.email_marketing.models import MailingMailing, MarketingEmailTemplate, EmailSend, EmailCampaign
from backend.auth import get_current_active_user
from backend.modules.admin.models import User
from backend.modules.email_marketing.schemas import MailingMailingCreate, MailingMailingRead, MailingMailingUpdate, MarketingEmailTemplateCreate
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import logging
import uuid
from datetime import datetime

router = APIRouter(tags=["mailing_mailing"])

logger = logging.getLogger(__name__)

class EmailSendRequest(BaseModel):
    mailing_id: int
    recipients: List[str]
    from_name: Optional[str] = None
    body_html: Optional[str] = None

class EmailSendResponse(BaseModel):
    success: bool
    message: str
    sent_count: int
    failed_count: int
    failed_emails: List[str] = []

def add_tracking_to_html(html_content: str, tracking_id: str, campaign_id: Optional[int] = None) -> str:
    """Add tracking pixel and contact form link to HTML content with unique tracking_id and campaign_id"""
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

@router.get("", response_model=List[MailingMailingRead])
@router.get("/", response_model=List[MailingMailingRead])
def list_mailing_mailings(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """List all mailing mailings"""
    mailings = db.query(MailingMailing).offset(skip).limit(limit).all()
    return mailings

@router.get("/{mailing_id}", response_model=MailingMailingRead)
def get_mailing_mailing(mailing_id: int, db: Session = Depends(get_db)):
    """Get a specific mailing mailing by ID"""
    mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
    if not mailing:
        raise HTTPException(status_code=404, detail="Mailing mailing not found")
    return mailing

@router.post("", response_model=MailingMailingRead)
@router.post("/", response_model=MailingMailingRead)
def create_mailing_mailing(mailing: MailingMailingCreate, db: Session = Depends(get_db)):
    """Create a new mailing mailing"""
    db_mailing = MailingMailing(**mailing.dict())
    db.add(db_mailing)
    db.commit()
    db.refresh(db_mailing)
    return db_mailing

@router.put("/{mailing_id}", response_model=MailingMailingRead)
def update_mailing_mailing(mailing_id: int, mailing: MailingMailingUpdate, db: Session = Depends(get_db)):
    """Update a mailing mailing"""
    db_mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
    if not db_mailing:
        raise HTTPException(status_code=404, detail="Mailing mailing not found")
    
    update_data = mailing.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_mailing, field, value)
    
    db.commit()
    db.refresh(db_mailing)
    return db_mailing

@router.delete("/{mailing_id}")
def delete_mailing_mailing(mailing_id: int, db: Session = Depends(get_db)):
    """Delete a mailing mailing (soft delete by setting active=False)"""
    db_mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
    if not db_mailing:
        raise HTTPException(status_code=404, detail="Mailing mailing not found")
    
    db_mailing.active = False
    db.commit()
    return {"message": "Mailing mailing deleted successfully"}

@router.post("/{mailing_id}/send", response_model=EmailSendResponse)
async def send_mailing_email(mailing_id: int, request: EmailSendRequest, db: Session = Depends(get_db)):
    """Send email using mailing mailing record"""
    try:
        # Get mailing record
        mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
        if not mailing:
            raise HTTPException(status_code=404, detail="Mailing mailing not found")
        
        # Get SMTP config
        smtp_config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
        if not smtp_config:
            raise HTTPException(status_code=400, detail="No active SMTP configuration found")
        
        # Validate recipients
        if not request.recipients:
            raise HTTPException(status_code=400, detail="No recipients specified")
        
        # Log the sending details
        logger.info(f"🚀 Sending email campaign '{mailing.subject}' to {len(request.recipients)} recipients")
        logger.info(f"📧 Recipients: {request.recipients}")
        logger.info(f"📝 Request body_html length: {len(request.body_html) if request.body_html else 0}")
        logger.info(f"📝 Stored body_html length: {len(mailing.body_html) if mailing.body_html else 0}")
        
        # Create or get campaign for tracking
        campaign_id = mailing.campaign_id
        if not campaign_id:
            # Create a new campaign for this mailing if none exists
            campaign = EmailCampaign(
                name=f"Campaign from Mailing {mailing.id}",
                subject=mailing.subject,
                html_content=request.body_html if request.body_html else (mailing.body_html or ''),
                from_name=request.from_name,
                from_email=smtp_config.from_email,
                status='sent',
                sent_at=datetime.utcnow(),
                total_recipients=len(request.recipients)
            )
            db.add(campaign)
            db.flush()  # Get the campaign ID
            campaign_id = campaign.id
            
            # Update the mailing with the campaign_id
            mailing.campaign_id = campaign_id
        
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
        for recipient in request.recipients:
            try:
                # Create tracking ID for this recipient
                tracking_id = str(uuid.uuid4())
                
                # Create send record
                email_send = EmailSend(
                    campaign_id=campaign_id,  # Now we have a valid campaign_id
                    recipient_email=recipient,
                    tracking_id=tracking_id
                )
                db.add(email_send)
                
                # Create message
                msg = MIMEMultipart('alternative')
                msg['Subject'] = mailing.subject
                msg['From'] = f"{request.from_name} <{smtp_config.from_email}>" if request.from_name else smtp_config.from_email
                msg['To'] = recipient
                
                # Add HTML content - use request body_html if provided, otherwise use stored body_html
                html_content = request.body_html if request.body_html else (mailing.body_html or '')
                logger.info(f"📧 Using HTML content length: {len(html_content)}")
                if not html_content:
                    logger.warning("⚠️ No HTML content found for email!")
                html_content = add_tracking_to_html(html_content, tracking_id, campaign_id)
                html_part = MIMEText(html_content, 'html')
                msg.attach(html_part)
                
                # Send email
                server.send_message(msg)
                sent_count += 1
                logger.info(f"Email sent successfully to {recipient}")
                
            except Exception as e:
                failed_count += 1
                failed_emails.append(recipient)
                logger.error(f"Failed to send email to {recipient}: {str(e)}")
        
        # Close SMTP connection
        server.quit()
        
        # Update mailing status
        mailing.state = 'done'
        mailing.sent_date = datetime.utcnow()
        db.commit()
        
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
            failed_emails=failed_emails
        )
        
    except Exception as e:
        logger.error(f"Email sending error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to send emails: {str(e)}")

@router.post("/{mailing_id}/save-as-template")
def save_as_template(mailing_id: int, template_name: str, db: Session = Depends(get_db)):
    """Save current mailing content as a new template"""
    try:
        # Get mailing record
        mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
        if not mailing:
            raise HTTPException(status_code=404, detail="Mailing mailing not found")
        
        # Create new template
        new_template = MarketingEmailTemplate(
            name=template_name,
            subject=mailing.subject,
            body_html=mailing.body_html or '',
            active=True
        )
        db.add(new_template)
        db.commit()
        db.refresh(new_template)
        
        return {
            "success": True,
            "message": f"Template '{template_name}' created successfully",
            "template_id": new_template.id
        }
        
    except Exception as e:
        logger.error(f"Save as template error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to save template: {str(e)}")

@router.get("/{mailing_id}/template-content")
def get_template_content_for_mailing(template_id: int, db: Session = Depends(get_db)):
    """Get template content for copying to mailing form"""
    template = db.query(MarketingEmailTemplate).filter(MarketingEmailTemplate.id == template_id, MarketingEmailTemplate.active == True).first()
    if not template:
        raise HTTPException(status_code=404, detail="Email template not found")
    
    return {
        "id": template.id,
        "name": template.name,
        "subject": template.subject,
        "body_html": template.body_html
    }

@router.get("/{mailing_id}/debug")
def debug_mailing_content(mailing_id: int, db: Session = Depends(get_db)):
    """Debug endpoint to check mailing content"""
    mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
    if not mailing:
        raise HTTPException(status_code=404, detail="Mailing mailing not found")
    
    return {
        "id": mailing.id,
        "subject": mailing.subject,
        "body_html_length": len(mailing.body_html) if mailing.body_html else 0,
        "body_json_length": len(mailing.body_json) if mailing.body_json else 0,
        "body_html_preview": mailing.body_html[:200] + "..." if mailing.body_html and len(mailing.body_html) > 200 else mailing.body_html,
        "body_json_preview": str(mailing.body_json)[:200] + "..." if mailing.body_json else None
    }

@router.get("/{mailing_id}/metrics")
def get_mailing_metrics(
    mailing_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get metrics for a specific mailing"""
    try:
        # Get mailing
        mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
        if not mailing:
            raise HTTPException(status_code=404, detail="Mailing not found")
        
        # Get email campaign associated with this mailing
        email_campaign = db.query(EmailCampaign).filter(
            EmailCampaign.name == mailing.subject
        ).order_by(EmailCampaign.created_at.desc()).first()
        
        if email_campaign:
            # Calculate metrics
            total_sent = email_campaign.total_sent
            total_opens = email_campaign.total_opens
            total_clicks = email_campaign.total_clicks
            total_bounces = email_campaign.total_bounces
            total_replies = email_campaign.total_replies
            
            # Calculate rates
            open_rate = (total_opens / total_sent * 100) if total_sent > 0 else 0
            click_rate = (total_clicks / total_sent * 100) if total_sent > 0 else 0
            bounce_rate = (total_bounces / total_sent * 100) if total_sent > 0 else 0
            reply_rate = (total_replies / total_sent * 100) if total_sent > 0 else 0
            delivery_rate = ((total_sent - total_bounces) / total_sent * 100) if total_sent > 0 else 0
            
            return {
                "mailing_id": mailing.id,
                "total_sent": total_sent,
                "total_opens": total_opens,
                "total_clicks": total_clicks,
                "total_bounces": total_bounces,
                "total_replies": total_replies,
                "open_rate": round(open_rate, 2),
                "click_rate": round(click_rate, 2),
                "bounce_rate": round(bounce_rate, 2),
                "reply_rate": round(reply_rate, 2),
                "delivery_rate": round(delivery_rate, 2)
            }
        else:
            # Return default metrics if no email campaign found
            return {
                "mailing_id": mailing.id,
                "total_sent": 0,
                "total_opens": 0,
                "total_clicks": 0,
                "total_bounces": 0,
                "total_replies": 0,
                "open_rate": 0,
                "click_rate": 0,
                "bounce_rate": 0,
                "reply_rate": 0,
                "delivery_rate": 0
            }
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting mailing metrics for mailing {mailing_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get mailing metrics: {str(e)}") 