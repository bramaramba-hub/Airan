from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from backend.modules.email_marketing.models import EmailCampaign, EmailSend, EmailOpen, EmailClick, EmailBounce, MailingMailing
from backend.modules.email_marketing.schemas import EmailOpenRead, EmailClickRead, CampaignAnalytics
import uuid
from datetime import datetime
import traceback
import logging

logger = logging.getLogger(__name__)

router = APIRouter(tags=["tracking"])

@router.get("/open/{tracking_id}")
async def track_email_open(tracking_id: str, request: Request, db: Session = Depends(get_db)):
    """
    Track email open via tracking pixel
    Returns a 1x1 transparent GIF
    """
    try:
        # Find the email send record
        email_send = db.query(EmailSend).filter(EmailSend.tracking_id == tracking_id).first()
        if not email_send:
            raise HTTPException(status_code=404, detail="Tracking ID not found")
        
        # Record the open
        user_agent = request.headers.get("user-agent", "")
        client_ip = request.client.host if request.client else None
        
        # Check if already opened (avoid duplicates)
        existing_open = db.query(EmailOpen).filter(
            EmailOpen.send_id == email_send.id
        ).first()
        
        if not existing_open:
            email_open = EmailOpen(
                campaign_id=email_send.campaign_id,
                send_id=email_send.id,
                user_agent=user_agent,
                ip_address=client_ip
            )
            db.add(email_open)
            
            # Update campaign totals
            campaign = db.query(EmailCampaign).filter(EmailCampaign.id == email_send.campaign_id).first()
            if campaign:
                campaign.total_opens += 1
            
            db.commit()
            
            # Trigger automation for "if_opened" steps (only on first open)
            try:
                await _trigger_automation_for_open(db, email_send)
            except Exception as e:
                logger.error(f"Failed to trigger automation for open: {str(e)}")
        else:
            logger.info(f"📧 Email already opened before, skipping automation trigger for tracking_id: {tracking_id}")
        
        # Return 1x1 transparent GIF
        from fastapi.responses import Response
        gif_data = b'\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00\x21\xf9\x04\x01\x00\x00\x00\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x44\x01\x00\x3b'
        return Response(content=gif_data, media_type="image/gif")
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to track open: {str(e)}")

async def _trigger_automation_for_open(db: Session, email_send: EmailSend):
    """Trigger automation for email opens"""
    try:
        from .automation_processor import AutomationProcessor
        
        # We need to find which specific mailing was opened
        # Since EmailSend doesn't directly link to MailingMailing, we need to infer it
        # For now, let's find the first mailing in the campaign that matches the subject
        # In a more robust system, we'd store the mailing_id in EmailSend
        
        # Get all mailings for this campaign
        mailings = db.query(MailingMailing).filter(
            MailingMailing.campaign_id == email_send.campaign_id
        ).all()
        
        # For now, assume the first mailing was the one opened
        # This is a limitation - ideally EmailSend should store mailing_id
        opened_mailing = mailings[0] if mailings else None
        
        if opened_mailing:
            logger.info(f"🔧 Triggering automation for email open - Campaign: {email_send.campaign_id}, Mailing: {opened_mailing.id}, Recipient: {email_send.recipient_email}")
            
            processor = AutomationProcessor(db)
            processor.process_automation_triggers(
                campaign_id=email_send.campaign_id,
                trigger_type='if_opened',
                mailing_id=opened_mailing.id,
                recipient_email=email_send.recipient_email
            )
            
            logger.info(f"✅ Automation trigger completed for email open")
        else:
            logger.warning(f"⚠️ No mailing found for campaign {email_send.campaign_id}")
            
    except Exception as e:
        logger.error(f"❌ Error triggering automation for open: {str(e)}")
        import traceback
        logger.error(f"Traceback: {traceback.format_exc()}")

@router.get("/click/{tracking_id}")
async def track_email_click(tracking_id: str, url: str, request: Request, db: Session = Depends(get_db)):
    """
    Track email click and redirect to original URL
    """
    try:
        # Find the email send record
        email_send = db.query(EmailSend).filter(EmailSend.tracking_id == tracking_id).first()
        if not email_send:
            raise HTTPException(status_code=404, detail="Tracking ID not found")
        
        # Record the click
        user_agent = request.headers.get("user-agent", "")
        client_ip = request.client.host if request.client else None
        
        email_click = EmailClick(
            campaign_id=email_send.campaign_id,
            send_id=email_send.id,
            original_url=url,
            user_agent=user_agent,
            ip_address=client_ip
        )
        db.add(email_click)
        
        # Update campaign totals
        campaign = db.query(EmailCampaign).filter(EmailCampaign.id == email_send.campaign_id).first()
        if campaign:
            campaign.total_clicks += 1
        
        db.commit()
        
        # Redirect to original URL
        from fastapi.responses import RedirectResponse
        return RedirectResponse(url=url)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to track click: {str(e)}")

@router.get("/analytics/{campaign_id}", response_model=CampaignAnalytics)
async def get_campaign_analytics(campaign_id: int, db: Session = Depends(get_db)):
    """
    Get analytics for a specific campaign
    """
    try:
        campaign = db.query(EmailCampaign).filter(EmailCampaign.id == campaign_id).first()
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found")
        
        # Calculate rates
        open_rate = (campaign.total_opens / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
        click_rate = (campaign.total_clicks / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
        bounce_rate = (campaign.total_bounces / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
        reply_rate = (campaign.total_replies / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
        
        return CampaignAnalytics(
            campaign_id=campaign.id,
            total_recipients=campaign.total_recipients,
            total_sent=campaign.total_sent,
            total_opens=campaign.total_opens,
            total_clicks=campaign.total_clicks,
            total_bounces=campaign.total_bounces,
            total_replies=campaign.total_replies,
            open_rate=round(open_rate, 2),
            click_rate=round(click_rate, 2),
            bounce_rate=round(bounce_rate, 2),
            reply_rate=round(reply_rate, 2)
        )
        
    except Exception as e:
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Failed to get analytics: {str(e)}")

@router.get("/analytics", response_model=List[CampaignAnalytics])
async def get_all_campaigns_analytics(db: Session = Depends(get_db)):
    """
    Get analytics for all campaigns
    """
    try:
        campaigns = db.query(EmailCampaign).all()
        analytics = []
        
        for campaign in campaigns:
            open_rate = (campaign.total_opens / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
            click_rate = (campaign.total_clicks / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
            bounce_rate = (campaign.total_bounces / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
            reply_rate = (campaign.total_replies / campaign.total_sent * 100) if campaign.total_sent > 0 else 0
            
            analytics.append(CampaignAnalytics(
                campaign_id=campaign.id,
                total_recipients=campaign.total_recipients,
                total_sent=campaign.total_sent,
                total_opens=campaign.total_opens,
                total_clicks=campaign.total_clicks,
                total_bounces=campaign.total_bounces,
                total_replies=campaign.total_replies,
                open_rate=round(open_rate, 2),
                click_rate=round(click_rate, 2),
                bounce_rate=round(bounce_rate, 2),
                reply_rate=round(reply_rate, 2)
            ))
        
        return analytics
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get analytics: {str(e)}") 