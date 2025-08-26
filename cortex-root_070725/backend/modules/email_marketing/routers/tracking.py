from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from backend.modules.email_marketing.models import EmailCampaign, EmailSend, EmailOpen, EmailClick, EmailBounce, CampaignAutomationStep, MailingMailing, MailingContact, MailingContactListRel, MarketingCampaign
from backend.modules.email_marketing.schemas import EmailOpenRead, EmailClickRead, CampaignAnalytics
from backend.modules.admin.models import SMTPConfig
import uuid
from datetime import datetime
import traceback
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from backend.modules.email_marketing.utils.tracking_utils import add_tracking_to_html
from backend.modules.email_marketing.email_automation_tasks import send_delayed_email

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
                opened_at=datetime.utcnow(),
                user_agent=user_agent,
                ip_address=client_ip
            )
            db.add(email_open)
            
            # Update campaign totals
            campaign = db.query(EmailCampaign).filter(EmailCampaign.id == email_send.campaign_id).first()
            if campaign:
                campaign.total_opens += 1
            
            db.commit()
        
        # --- Automation: Trigger dependent steps with 'send_if_opened' ---
        # 1. Find the mailing that was opened by looking up the EmailCampaign and finding corresponding MailingMailing
        email_campaign = db.query(EmailCampaign).filter(EmailCampaign.id == email_send.campaign_id).first()
        if email_campaign:
            # Find the MailingMailing that corresponds to this EmailCampaign (by subject)
            opened_mailing = db.query(MailingMailing).filter(
                MailingMailing.subject == email_campaign.subject
            ).first()
        
        if opened_mailing:
            # 2. Find automation steps that depend on this mailing and have 'send_if_opened' trigger
            dependent_steps = db.query(CampaignAutomationStep).filter(
                CampaignAutomationStep.trigger_type.in_(['send_if_opened', 'if_opened']),
                CampaignAutomationStep.depends_on_mailing_id == opened_mailing.id
            ).all()
            for step in dependent_steps:
                # 3. Send the dependent mailing to this recipient
                next_mailing = db.query(MailingMailing).filter(MailingMailing.id == step.mailing_id).first()
                if next_mailing:
                    recipient_email = email_send.recipient_email
                    # Create or get EmailCampaign for the dependent mailing
                    dependent_email_campaign = db.query(EmailCampaign).filter(
                        EmailCampaign.name == next_mailing.subject,
                        EmailCampaign.subject == next_mailing.subject
                    ).first()
                    if not dependent_email_campaign:
                        dependent_email_campaign = EmailCampaign(
                            name=next_mailing.subject,
                            subject=next_mailing.subject,
                            html_content=next_mailing.body_html or '',
                            from_email=next_mailing.email_from,
                            status='sent',
                            sent_at=datetime.utcnow(),
                            total_recipients=1
                        )
                        db.add(dependent_email_campaign)
                        db.flush()
                    dependent_tracking_id = str(uuid.uuid4())
                    dependent_email_send = EmailSend(
                        campaign_id=dependent_email_campaign.id,
                        recipient_email=recipient_email,
                        tracking_id=dependent_tracking_id
                    )
                    db.add(dependent_email_send)
                    db.commit()
                    # Calculate delay in seconds
                    delay_seconds = 0
                    if step.delay and step.delay_unit:
                        if step.delay_unit == 'minutes':
                            delay_seconds = step.delay * 60
                        elif step.delay_unit == 'hours':
                            delay_seconds = step.delay * 3600
                        elif step.delay_unit == 'days':
                            delay_seconds = step.delay * 86400
                    # Schedule Celery task
                    send_delayed_email.apply_async((dependent_email_send.id, next_mailing.id), countdown=delay_seconds)
        
        # Return 1x1 transparent GIF
        from fastapi.responses import Response
        gif_data = b'\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00\x21\xf9\x04\x01\x00\x00\x00\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x44\x01\x00\x3b'
        return Response(content=gif_data, media_type="image/gif")
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to track open: {str(e)}")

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
            clicked_at=datetime.utcnow(),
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

@router.get("/debug/automation/{campaign_id}")
async def debug_automation_flow(campaign_id: int, db: Session = Depends(get_db)):
    """
    Debug automation flow for a specific campaign
    """
    try:
        # Get the marketing campaign
        marketing_campaign = db.query(MarketingCampaign).filter(MarketingCampaign.id == campaign_id).first()
        if not marketing_campaign:
            raise HTTPException(status_code=404, detail="Marketing campaign not found")
        
        # Get automation steps
        automation_steps = db.query(CampaignAutomationStep).filter(
            CampaignAutomationStep.campaign_id == campaign_id
        ).order_by(CampaignAutomationStep.step_order).all()
        
        # Get all mailings for this campaign
        mailings = db.query(MailingMailing).filter(
            MailingMailing.campaign_id == campaign_id
        ).all()
        
        # Get all email campaigns that might be related (by subject matching)
        email_campaigns = []
        for mailing in mailings:
            email_campaign = db.query(EmailCampaign).filter(
                EmailCampaign.subject == mailing.subject
            ).first()
            if email_campaign:
                email_campaigns.append(email_campaign)
        
        # Get all sends and opens
        all_sends = []
        all_opens = []
        
        for email_campaign in email_campaigns:
            sends = db.query(EmailSend).filter(EmailSend.campaign_id == email_campaign.id).all()
            opens = db.query(EmailOpen).filter(EmailOpen.campaign_id == email_campaign.id).all()
            all_sends.extend(sends)
            all_opens.extend(opens)
        
        debug_info = {
            "marketing_campaign": {
                "id": marketing_campaign.id,
                "name": marketing_campaign.name
            },
            "automation_steps": [
                {
                    "step_order": step.step_order,
                    "trigger_type": step.trigger_type,
                    "mailing_id": step.mailing_id,
                    "depends_on_mailing_id": step.depends_on_mailing_id
                }
                for step in automation_steps
            ],
            "mailings": [
                {
                    "id": mailing.id,
                    "subject": mailing.subject,
                    "state": mailing.state,
                    "sent_date": mailing.sent_date.isoformat() if mailing.sent_date else None
                }
                for mailing in mailings
            ],
            "email_campaigns": [
                {
                    "id": ec.id,
                    "name": ec.name,
                    "subject": ec.subject,
                    "total_sent": ec.total_sent,
                    "total_opens": ec.total_opens
                }
                for ec in email_campaigns
            ],
            "sends": [
                {
                    "id": send.id,
                    "campaign_id": send.campaign_id,
                    "recipient_email": send.recipient_email,
                    "tracking_id": send.tracking_id,
                    "sent_at": send.sent_at.isoformat() if send.sent_at else None
                }
                for send in all_sends
            ],
            "opens": [
                {
                    "id": open_record.id,
                    "campaign_id": open_record.campaign_id,
                    "send_id": open_record.send_id,
                    "opened_at": open_record.opened_at.isoformat() if open_record.opened_at else None,
                    "user_agent": open_record.user_agent,
                    "ip_address": open_record.ip_address
                }
                for open_record in all_opens
            ]
        }
        
        return debug_info
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get debug info: {str(e)}") 