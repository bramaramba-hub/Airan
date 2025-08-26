from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from backend.database import get_db
from backend.modules.admin.models import SMTPConfig
from backend.modules.email_marketing.models import EmailCampaign, EmailSend, EmailOpen, EmailClick, EmailBounce, MailingMailing
from backend.modules.email_marketing.schemas import EmailCampaignRead, EmailSendRead, CampaignAnalytics, MailingMailingUpdate
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import logging
import uuid
from datetime import datetime
from backend.modules.email_marketing.routers.campaign_automation import router as campaign_automation_router

router = APIRouter(tags=["email_marketing"])

logger = logging.getLogger(__name__)

# EasyEmail Integration Schemas
class SaveEmailHtmlRequest(BaseModel):
    mailing_id: int
    html_content: str
    subject: Optional[str] = None
    email_from: Optional[str] = None

class SaveEmailHtmlResponse(BaseModel):
    success: bool
    message: str
    mailing_id: Optional[int] = None

class FetchEmailHtmlResponse(BaseModel):
    success: bool
    message: str
    html_content: Optional[str] = None
    subject: Optional[str] = None
    email_from: Optional[str] = None

class SendEmailWithHtmlRequest(BaseModel):
    mailing_id: int
    recipients: List[str]
    subject: Optional[str] = None
    email_from: Optional[str] = None

# Unified request model for all operations
class EmailMarketingRequest(BaseModel):
    action: str  # 'send_email', 'get_analytics', 'get_smtp_status', 'get_campaigns'
    data: Optional[dict] = None
    campaign_id: Optional[int] = None
    tracking_id: Optional[str] = None

# Unified response model
class EmailMarketingResponse(BaseModel):
    success: bool
    message: str
    data: Optional[dict] = None
    error: Optional[str] = None

# EasyEmail Integration Endpoints
@router.post("/save-email-html", response_model=SaveEmailHtmlResponse)
async def save_email_html(request: SaveEmailHtmlRequest, db: Session = Depends(get_db)):
    """
    Save HTML content from EasyEmail editor to mailing_mailing table
    """
    try:
        # Find the mailing
        mailing = db.query(MailingMailing).filter(MailingMailing.id == request.mailing_id).first()
        if not mailing:
            raise HTTPException(status_code=404, detail="Mailing not found")
        
        # Update the mailing with HTML content
        update_data = {"body_html": request.html_content}
        if request.subject:
            update_data["subject"] = request.subject
        if request.email_from:
            update_data["email_from"] = request.email_from
        
        # Update the mailing
        for field, value in update_data.items():
            setattr(mailing, field, value)
        
        mailing.write_date = datetime.utcnow()
        db.commit()
        
        return SaveEmailHtmlResponse(
            success=True,
            message="Email HTML content saved successfully",
            mailing_id=request.mailing_id
        )
        
    except Exception as e:
        logger.error(f"Error saving email HTML: {str(e)}")
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to save email HTML: {str(e)}")

@router.get("/fetch-email-html/{mailing_id}", response_model=FetchEmailHtmlResponse)
async def fetch_email_html(mailing_id: int, db: Session = Depends(get_db)):
    """
    Fetch HTML content from mailing_mailing table for EasyEmail editor
    """
    try:
        # Find the mailing
        mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
        if not mailing:
            raise HTTPException(status_code=404, detail="Mailing not found")
        
        return FetchEmailHtmlResponse(
            success=True,
            message="Email HTML content fetched successfully",
            html_content=mailing.body_html,
            subject=mailing.subject,
            email_from=mailing.email_from
        )
        
    except Exception as e:
        logger.error(f"Error fetching email HTML: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch email HTML: {str(e)}")

@router.post("/send-email-with-html", response_model=EmailMarketingResponse)
async def send_email_with_html(request: SendEmailWithHtmlRequest, db: Session = Depends(get_db)):
    """
    Send email using HTML content stored in mailing_mailing table
    """
    try:
        # Find the mailing
        mailing = db.query(MailingMailing).filter(MailingMailing.id == request.mailing_id).first()
        if not mailing:
            raise HTTPException(status_code=404, detail="Mailing not found")
        
        if not mailing.body_html:
            raise HTTPException(status_code=400, detail="No HTML content found for this mailing")
        
        # Get SMTP config
        smtp_config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
        if not smtp_config:
            raise HTTPException(status_code=400, detail="No active SMTP configuration found")
        
        # Use mailing subject and email_from if not provided in request
        subject = request.subject or mailing.subject
        email_from = request.email_from or mailing.email_from
        
        if not subject:
            raise HTTPException(status_code=400, detail="Subject is required")
        if not email_from:
            raise HTTPException(status_code=400, detail="From email is required")
        
        # Setup SMTP
        try:
            server = smtplib.SMTP(smtp_config.smtp_server, smtp_config.smtp_port)
            if smtp_config.smtp_use_tls:
                server.starttls()
            server.login(smtp_config.smtp_username, smtp_config.smtp_password)
            
            # Send emails to all recipients
            sent_count = 0
            failed_count = 0
            
            for recipient in request.recipients:
                try:
                    # Create message
                    msg = MIMEMultipart('alternative')
                    msg['Subject'] = subject
                    msg['From'] = email_from
                    msg['To'] = recipient
                    
                    # Add HTML content
                    html_part = MIMEText(mailing.body_html, 'html')
                    msg.attach(html_part)
                    
                    # Send email
                    server.send_message(msg)
                    sent_count += 1
                    
                except Exception as e:
                    logger.error(f"Failed to send email to {recipient}: {str(e)}")
                    failed_count += 1
            
            server.quit()
            
            # Update mailing status
            mailing.state = 'done'
            mailing.sent_date = datetime.utcnow()
            db.commit()
            
            return EmailMarketingResponse(
                success=True,
                message=f"Email sent successfully to {sent_count} recipients{f' ({failed_count} failed)' if failed_count > 0 else ''}",
                data={
                    "sent_count": sent_count,
                    "failed_count": failed_count,
                    "total_recipients": len(request.recipients)
                }
            )
            
        except Exception as e:
            logger.error(f"SMTP error: {str(e)}")
            raise HTTPException(status_code=500, detail=f"SMTP error: {str(e)}")
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error sending email with HTML: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")

@router.post("/api", response_model=EmailMarketingResponse)
async def email_marketing_api(request: EmailMarketingRequest, db: Session = Depends(get_db)):
    """
    Unified API endpoint for all email marketing operations
    """
    try:
        action = request.action
        
        if action == "send_email":
            return await handle_send_email(request.data, db)
        elif action == "get_analytics":
            return await handle_get_analytics(request.campaign_id, db)
        elif action == "get_smtp_status":
            return await handle_get_smtp_status(db)
        elif action == "get_campaigns":
            return await handle_get_campaigns(db)
        elif action == "track_open":
            return await handle_track_open(request.tracking_id, db)
        elif action == "track_click":
            return await handle_track_click(request.tracking_id, request.data.get("url"), db)
        else:
            raise HTTPException(status_code=400, detail=f"Unknown action: {action}")
            
    except Exception as e:
        logger.error(f"Email marketing API error: {str(e)}")
        return EmailMarketingResponse(
            success=False,
            message="Operation failed",
            error=str(e)
        )

async def handle_send_email(data: dict, db: Session) -> EmailMarketingResponse:
    """Handle email sending"""
    try:
        recipients = data.get("recipients", [])
        subject = data.get("subject", "")
        html_content = data.get("html_content", "")
        from_name = data.get("from_name")
        campaign_name = data.get("campaign_name", "Email Campaign")
        
        if not recipients:
            return EmailMarketingResponse(success=False, message="No recipients specified")
        
        # Get SMTP config
        smtp_config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
        if not smtp_config:
            return EmailMarketingResponse(success=False, message="No active SMTP configuration found")
        
        # Create campaign
        campaign = EmailCampaign(
            name=campaign_name,
            subject=subject,
            html_content=html_content,
            from_name=from_name,
            from_email=smtp_config.from_email,
            status='sent',
            sent_at=datetime.utcnow(),
            total_recipients=len(recipients)
        )
        db.add(campaign)
        db.flush()
        
        # Add tracking to HTML
        tracking_html = add_tracking_to_html(html_content, campaign.id)
        
        # Setup SMTP
        if smtp_config.use_ssl:
            server = smtplib.SMTP_SSL(smtp_config.host, smtp_config.port, timeout=10)
        else:
            server = smtplib.SMTP(smtp_config.host, smtp_config.port, timeout=10)
            if smtp_config.use_tls:
                server.starttls()
        
        server.login(smtp_config.username, smtp_config.password)
        
        sent_count = 0
        failed_count = 0
        failed_emails = []
        
        # Send emails
        for recipient in recipients:
            try:
                tracking_id = str(uuid.uuid4())
                
                email_send = EmailSend(
                    campaign_id=campaign.id,
                    recipient_email=recipient,
                    tracking_id=tracking_id
                )
                db.add(email_send)
                
                msg = MIMEMultipart('alternative')
                msg['Subject'] = subject
                msg['From'] = f"{from_name} <{smtp_config.from_email}>" if from_name else smtp_config.from_email
                msg['To'] = recipient
                
                html_part = MIMEText(tracking_html, 'html')
                msg.attach(html_part)
                
                server.send_message(msg)
                sent_count += 1
                campaign.total_sent += 1
                
            except Exception as e:
                failed_count += 1
                failed_emails.append(recipient)
                logger.error(f"Failed to send email to {recipient}: {str(e)}")
        
        server.quit()
        db.commit()
        
        message = f"Sent {sent_count} emails" if failed_count == 0 else f"Sent {sent_count} emails, {failed_count} failed"
        
        return EmailMarketingResponse(
            success=failed_count == 0,
            message=message,
            data={
                "campaign_id": campaign.id,
                "sent_count": sent_count,
                "failed_count": failed_count,
                "failed_emails": failed_emails
            }
        )
        
    except Exception as e:
        return EmailMarketingResponse(success=False, message=f"Failed to send emails: {str(e)}")

async def handle_get_analytics(campaign_id: int, db: Session) -> EmailMarketingResponse:
    """Handle analytics retrieval"""
    try:
        if campaign_id:
            # Get specific campaign analytics
            campaign = db.query(EmailCampaign).filter(EmailCampaign.id == campaign_id).first()
            if not campaign:
                return EmailMarketingResponse(success=False, message="Campaign not found")
            
            open_rate = (campaign.total_opens / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
            click_rate = (campaign.total_clicks / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
            bounce_rate = (campaign.total_bounces / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
            reply_rate = (campaign.total_replies / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
            
            analytics = {
                "campaign_id": campaign.id,
                "total_recipients": campaign.total_recipients,
                "total_sent": campaign.total_sent,
                "total_opens": campaign.total_opens,
                "total_clicks": campaign.total_clicks,
                "total_bounces": campaign.total_bounces,
                "total_replies": campaign.total_replies,
                "open_rate": round(open_rate, 2),
                "click_rate": round(click_rate, 2),
                "bounce_rate": round(bounce_rate, 2),
                "reply_rate": round(reply_rate, 2)
            }
        else:
            # Get all campaigns analytics
            campaigns = db.query(EmailCampaign).all()
            analytics = []
            
            for campaign in campaigns:
                open_rate = (campaign.total_opens / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
                click_rate = (campaign.total_clicks / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
                bounce_rate = (campaign.total_bounces / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
                reply_rate = (campaign.total_replies / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
                
                analytics.append({
                    "campaign_id": campaign.id,
                    "name": campaign.name,
                    "total_recipients": campaign.total_recipients,
                    "total_sent": campaign.total_sent,
                    "total_opens": campaign.total_opens,
                    "total_clicks": campaign.total_clicks,
                    "total_bounces": campaign.total_bounces,
                    "total_replies": campaign.total_replies,
                    "open_rate": round(open_rate, 2),
                    "click_rate": round(click_rate, 2),
                    "bounce_rate": round(bounce_rate, 2),
                    "reply_rate": round(reply_rate, 2)
                })
        
        return EmailMarketingResponse(
            success=True,
            message="Analytics retrieved successfully",
            data={"analytics": analytics}
        )
        
    except Exception as e:
        return EmailMarketingResponse(success=False, message=f"Failed to get analytics: {str(e)}")

async def handle_get_smtp_status(db: Session) -> EmailMarketingResponse:
    """Handle SMTP status check"""
    try:
        smtp_config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
        
        if not smtp_config:
            return EmailMarketingResponse(
                success=False,
                message="No active SMTP configuration found",
                data={"configured": False}
            )
        
        return EmailMarketingResponse(
            success=True,
            message="SMTP configured",
            data={
                "configured": True,
                "host": smtp_config.host,
                "port": smtp_config.port,
                "from_email": smtp_config.from_email,
                "connection_name": smtp_config.connection_name
            }
        )
        
    except Exception as e:
        return EmailMarketingResponse(success=False, message=f"Failed to check SMTP status: {str(e)}")

async def handle_get_campaigns(db: Session) -> EmailMarketingResponse:
    """Handle campaigns retrieval"""
    try:
        campaigns = db.query(EmailCampaign).all()
        campaign_data = []
        
        for campaign in campaigns:
            campaign_data.append({
                "id": campaign.id,
                "name": campaign.name,
                "subject": campaign.subject,
                "status": campaign.status,
                "created_at": campaign.created_at.isoformat() if campaign.created_at else None,
                "sent_at": campaign.sent_at.isoformat() if campaign.sent_at else None,
                "total_recipients": campaign.total_recipients,
                "total_sent": campaign.total_sent
            })
        
        return EmailMarketingResponse(
            success=True,
            message="Campaigns retrieved successfully",
            data={"campaigns": campaign_data}
        )
        
    except Exception as e:
        return EmailMarketingResponse(success=False, message=f"Failed to get campaigns: {str(e)}")

async def handle_track_open(tracking_id: str, db: Session) -> EmailMarketingResponse:
    """Handle email open tracking"""
    try:
        email_send = db.query(EmailSend).filter(EmailSend.tracking_id == tracking_id).first()
        if not email_send:
            return EmailMarketingResponse(success=False, message="Tracking ID not found")
        
        # Check if already opened
        existing_open = db.query(EmailOpen).filter(EmailOpen.send_id == email_send.id).first()
        
        if not existing_open:
            email_open = EmailOpen(
                campaign_id=email_send.campaign_id,
                send_id=email_send.id
            )
            db.add(email_open)
            
            # Update campaign totals
            campaign = db.query(EmailCampaign).filter(EmailCampaign.id == email_send.campaign_id).first()
            if campaign:
                campaign.total_opens += 1
            
            db.commit()
        
        return EmailMarketingResponse(success=True, message="Open tracked successfully")
        
    except Exception as e:
        return EmailMarketingResponse(success=False, message=f"Failed to track open: {str(e)}")

async def handle_track_click(tracking_id: str, url: str, db: Session) -> EmailMarketingResponse:
    """Handle email click tracking"""
    try:
        email_send = db.query(EmailSend).filter(EmailSend.tracking_id == tracking_id).first()
        if not email_send:
            return EmailMarketingResponse(success=False, message="Tracking ID not found")
        
        email_click = EmailClick(
            campaign_id=email_send.campaign_id,
            send_id=email_send.id,
            original_url=url
        )
        db.add(email_click)
        
        # Update campaign totals
        campaign = db.query(EmailCampaign).filter(EmailCampaign.id == email_send.campaign_id).first()
        if campaign:
            campaign.total_clicks += 1
        
        db.commit()
        
        return EmailMarketingResponse(success=True, message="Click tracked successfully")
        
    except Exception as e:
        return EmailMarketingResponse(success=False, message=f"Failed to track click: {str(e)}")

def add_tracking_to_html(html_content: str, campaign_id: int) -> str:
    """Add tracking pixel to HTML content"""
    tracking_pixel = f'<img src="/api/email_marketing/api?action=track_open&tracking_id={campaign_id}" width="1" height="1" style="display:none;" />'
    
    if '</body>' in html_content:
        html_content = html_content.replace('</body>', f'{tracking_pixel}</body>')
    else:
        html_content += tracking_pixel
    
    return html_content

# router.include_router(campaign_automation_router) 