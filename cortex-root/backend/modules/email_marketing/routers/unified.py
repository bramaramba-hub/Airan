from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from backend.database import get_db
from backend.modules.admin.models import SMTPConfig
from backend.modules.email_marketing.models import EmailCampaign, EmailSend, EmailOpen, EmailClick, EmailBounce
from backend.modules.email_marketing.schemas import EmailCampaignRead, EmailSendRead, CampaignAnalytics
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import logging
import uuid
from datetime import datetime
from fastapi.responses import Response

router = APIRouter(tags=["email_marketing"])

logger = logging.getLogger(__name__)

# Unified request model for all operations
class EmailMarketingRequest(BaseModel):
    action: str  # 'send_email', 'get_analytics', 'get_smtp_status', 'get_campaigns', 'save_draft', 'load_draft', 'delete_draft', 'debug_tracking'
    data: Optional[dict] = None
    campaign_id: Optional[int] = None
    tracking_id: Optional[str] = None
    draft_id: Optional[int] = None

# Unified response model
class EmailMarketingResponse(BaseModel):
    success: bool
    message: str
    data: Optional[dict] = None
    error: Optional[str] = None

@router.post("/api", response_model=EmailMarketingResponse)
async def email_marketing_api(request: EmailMarketingRequest, db: Session = Depends(get_db)):
    """
    Unified API endpoint for all email marketing operations
    """
    try:
        action = request.action
        
        if action == "send_email":
            if not request.data:
                return EmailMarketingResponse(success=False, message="No data provided for send_email")
            return await handle_send_email(request.data, db)
        elif action == "get_analytics":
            return await handle_get_analytics(request.campaign_id, db)
        elif action == "get_smtp_status":
            return await handle_get_smtp_status(db)
        elif action == "get_campaigns":
            return await handle_get_campaigns(db)
        elif action == "track_open":
            if not request.tracking_id:
                return EmailMarketingResponse(success=False, message="No tracking_id provided")
            return await handle_track_open(request.tracking_id, db)
        elif action == "track_click":
            if not request.tracking_id:
                return EmailMarketingResponse(success=False, message="No tracking_id provided")
            if not request.data:
                return EmailMarketingResponse(success=False, message="No data provided for track_click")
            url = request.data.get("url", "")
            return await handle_track_click(request.tracking_id, url, db)
        elif action == "save_draft":
            if not request.data:
                return EmailMarketingResponse(success=False, message="No data provided for save_draft")
            return await handle_save_draft(request.data, db)
        elif action == "load_draft":
            if not request.draft_id:
                return EmailMarketingResponse(success=False, message="No draft_id provided")
            return await handle_load_draft(request.draft_id, db)
        elif action == "delete_draft":
            if not request.draft_id:
                return EmailMarketingResponse(success=False, message="No draft_id provided")
            return await handle_delete_draft(request.draft_id, db)
        elif action == "debug_tracking":
            return await handle_debug_tracking(request.campaign_id, db)
        else:
            raise HTTPException(status_code=400, detail=f"Unknown action: {action}")
            
    except Exception as e:
        logger.error(f"Email marketing API error: {str(e)}")
        return EmailMarketingResponse(
            success=False,
            message="Operation failed",
            error=str(e)
        )

@router.get("/api")
async def email_marketing_api_get(action: str, tracking_id: str, db: Session = Depends(get_db)):
    if action == "track_open":
        await handle_track_open(tracking_id, db)
        # Return a 1x1 transparent GIF
        gif_data = b'\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00\x21\xf9\x04\x01\x00\x00\x00\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x44\x01\x00\x3b'
        return Response(content=gif_data, media_type="image/gif")
    return {"detail": "Invalid action"}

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
                
                # Add tracking pixel with unique tracking_id for this recipient
                tracking_html = add_tracking_to_html(html_content, tracking_id, campaign.id)
                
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

async def handle_get_analytics(campaign_id: Optional[int], db: Session) -> EmailMarketingResponse:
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
        # Get both sent campaigns and drafts
        campaigns = db.query(EmailCampaign).order_by(EmailCampaign.created_at.desc()).all()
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

async def handle_save_draft(data: dict, db: Session) -> EmailMarketingResponse:
    """Handle saving draft campaign"""
    try:
        campaign_name = data.get("campaign_name", "Draft Campaign")
        subject = data.get("subject", "")
        html_content = data.get("html_content", "")
        from_name = data.get("from_name", "")
        recipients = data.get("recipients", [])
        
        # Create draft campaign
        campaign = EmailCampaign(
            name=campaign_name,
            subject=subject,
            html_content=html_content,
            from_name=from_name,
            status='draft',
            total_recipients=len(recipients)
        )
        db.add(campaign)
        db.commit()
        
        return EmailMarketingResponse(
            success=True,
            message="Draft saved successfully",
            data={"draft_id": campaign.id}
        )
        
    except Exception as e:
        return EmailMarketingResponse(success=False, message=f"Failed to save draft: {str(e)}")

async def handle_load_draft(draft_id: int, db: Session) -> EmailMarketingResponse:
    """Handle loading draft campaign"""
    try:
        campaign = db.query(EmailCampaign).filter(EmailCampaign.id == draft_id, EmailCampaign.status == 'draft').first()
        if not campaign:
            return EmailMarketingResponse(success=False, message="Draft not found")
        
        return EmailMarketingResponse(
            success=True,
            message="Draft loaded successfully",
            data={
                "draft_id": campaign.id,
                "campaign_name": campaign.name,
                "subject": campaign.subject,
                "html_content": campaign.html_content,
                "from_name": campaign.from_name,
                "recipients": []  # We'll need to store recipients separately if needed
            }
        )
        
    except Exception as e:
        return EmailMarketingResponse(success=False, message=f"Failed to load draft: {str(e)}")

async def handle_delete_draft(draft_id: int, db: Session) -> EmailMarketingResponse:
    """Handle deleting draft campaign"""
    try:
        campaign = db.query(EmailCampaign).filter(EmailCampaign.id == draft_id, EmailCampaign.status == 'draft').first()
        if not campaign:
            return EmailMarketingResponse(success=False, message="Draft not found")
        
        db.delete(campaign)
        db.commit()
        
        return EmailMarketingResponse(
            success=True,
            message="Draft deleted successfully"
        )
        
    except Exception as e:
        return EmailMarketingResponse(success=False, message=f"Failed to delete draft: {str(e)}")

async def handle_debug_tracking(campaign_id: Optional[int], db: Session) -> EmailMarketingResponse:
    """Handle tracking debug information"""
    try:
        if campaign_id:
            # Get specific campaign debug info
            campaign = db.query(EmailCampaign).filter(EmailCampaign.id == campaign_id).first()
            if not campaign:
                return EmailMarketingResponse(success=False, message="Campaign not found")
            
            # Get all sends for this campaign
            sends = db.query(EmailSend).filter(EmailSend.campaign_id == campaign_id).all()
            send_data = []
            
            for send in sends:
                # Check if this send has been opened
                opens = db.query(EmailOpen).filter(EmailOpen.send_id == send.id).all()
                clicks = db.query(EmailClick).filter(EmailClick.send_id == send.id).all()
                
                send_data.append({
                    "recipient_email": send.recipient_email,
                    "tracking_id": send.tracking_id,
                    "sent_at": send.sent_at.isoformat() if send.sent_at else None,
                    "opened": len(opens) > 0,
                    "opened_at": opens[0].opened_at.isoformat() if opens else None,
                    "clicked": len(clicks) > 0,
                    "clicked_at": clicks[0].created_at.isoformat() if clicks else None,
                    "user_agent": opens[0].user_agent if opens else None,
                    "ip_address": opens[0].ip_address if opens else None
                })
            
            return EmailMarketingResponse(
                success=True,
                message="Debug info retrieved successfully",
                data={
                    "campaign": {
                        "id": campaign.id,
                        "name": campaign.name,
                        "subject": campaign.subject,
                        "total_recipients": campaign.total_recipients,
                        "total_sent": campaign.total_sent,
                        "total_opens": campaign.total_opens,
                        "total_clicks": campaign.total_clicks
                    },
                    "sends": send_data
                }
            )
        else:
            # Get all campaigns debug info
            campaigns = db.query(EmailCampaign).all()
            campaign_data = []
            
            for campaign in campaigns:
                sends = db.query(EmailSend).filter(EmailSend.campaign_id == campaign.id).all()
                opens = db.query(EmailOpen).filter(EmailOpen.campaign_id == campaign.id).all()
                clicks = db.query(EmailClick).filter(EmailClick.campaign_id == campaign.id).all()
                
                campaign_data.append({
                    "id": campaign.id,
                    "name": campaign.name,
                    "subject": campaign.subject,
                    "status": campaign.status,
                    "total_recipients": campaign.total_recipients,
                    "total_sent": campaign.total_sent,
                    "total_opens": campaign.total_opens,
                    "total_clicks": campaign.total_clicks,
                    "sends_count": len(sends),
                    "opens_count": len(opens),
                    "clicks_count": len(clicks)
                })
            
            return EmailMarketingResponse(
                success=True,
                message="Debug info retrieved successfully",
                data={"campaigns": campaign_data}
            )
        
    except Exception as e:
        return EmailMarketingResponse(success=False, message=f"Failed to get debug info: {str(e)}") 