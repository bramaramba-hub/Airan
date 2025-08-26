from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from backend.modules.email_marketing.models import MarketingCampaign, MailingMailing, EmailCampaign, CampaignAutomationStep, MailingContact, MailingContactListRel, MailingList, EmailSend
from backend.modules.email_marketing.schemas import (
    MarketingCampaignCreate, MarketingCampaignRead, MarketingCampaignUpdate,
    MailingMailingCreate, MailingMailingRead, MailingMailingUpdate
)
from backend.auth import get_current_active_user
from backend.modules.admin.models import User, SMTPConfig
import logging
from datetime import datetime
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import uuid
from backend.modules.email_marketing.utils.tracking_utils import add_tracking_to_html
from backend.modules.email_marketing.email_automation_tasks import process_conditional_trigger

router = APIRouter(tags=["marketing_campaigns"])
logger = logging.getLogger(__name__)

# Marketing Campaigns CRUD Operations

@router.get("", response_model=List[MarketingCampaignRead])
@router.get("/", response_model=List[MarketingCampaignRead])
def list_marketing_campaigns(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """List all marketing campaigns"""
    try:
        campaigns = db.query(MarketingCampaign).offset(skip).limit(limit).all()
        return campaigns
    except Exception as e:
        logger.error(f"Error listing marketing campaigns: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to list campaigns: {str(e)}")

@router.get("/marketing_campaigns", response_model=List[MarketingCampaignRead])
def list_marketing_campaigns_explicit(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """List all marketing campaigns (explicit route for frontend compatibility)"""
    try:
        campaigns = db.query(MarketingCampaign).offset(skip).limit(limit).all()
        return campaigns
    except Exception as e:
        logger.error(f"Error listing marketing campaigns: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to list campaigns: {str(e)}")

@router.post("", response_model=MarketingCampaignRead)
@router.post("/", response_model=MarketingCampaignRead)
def create_marketing_campaign(
    campaign: MarketingCampaignCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Create a new marketing campaign"""
    try:
        db_campaign = MarketingCampaign(**campaign.dict())
        db_campaign.create_uid = current_user.id
        db_campaign.write_uid = current_user.id
        
        db.add(db_campaign)
        db.commit()
        db.refresh(db_campaign)
        return db_campaign
    except Exception as e:
        db.rollback()
        logger.error(f"Error creating marketing campaign: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to create campaign: {str(e)}")

@router.get("/campaign/{campaign_id}", response_model=MarketingCampaignRead)
def get_marketing_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get a specific marketing campaign by ID"""
    try:
        campaign = db.query(MarketingCampaign).filter(MarketingCampaign.id == campaign_id).first()
        if not campaign:
            raise HTTPException(status_code=404, detail="Marketing campaign not found")
        return campaign
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting marketing campaign {campaign_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get campaign: {str(e)}")

@router.put("/campaign/{campaign_id}", response_model=MarketingCampaignRead)
def update_marketing_campaign(
    campaign_id: int,
    campaign_update: MarketingCampaignUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Update a marketing campaign"""
    try:
        db_campaign = db.query(MarketingCampaign).filter(MarketingCampaign.id == campaign_id).first()
        if not db_campaign:
            raise HTTPException(status_code=404, detail="Marketing campaign not found")
        
        update_data = campaign_update.dict(exclude_unset=True)
        update_data["write_uid"] = current_user.id
        
        for field, value in update_data.items():
            setattr(db_campaign, field, value)
        
        db.commit()
        db.refresh(db_campaign)
        return db_campaign
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error updating marketing campaign {campaign_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update campaign: {str(e)}")

@router.delete("/campaign/{campaign_id}")
def delete_marketing_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Delete a marketing campaign"""
    try:
        db_campaign = db.query(MarketingCampaign).filter(MarketingCampaign.id == campaign_id).first()
        if not db_campaign:
            raise HTTPException(status_code=404, detail="Marketing campaign not found")
        
        db.delete(db_campaign)
        db.commit()
        return {"message": "Marketing campaign deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error deleting marketing campaign {campaign_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to delete campaign: {str(e)}")

# Campaign Mailings CRUD Operations

@router.get("/campaign/{campaign_id}/mailings", response_model=List[MailingMailingRead])
def list_campaign_mailings(
    campaign_id: int,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """List all mailings for a specific campaign"""
    try:
        # Verify campaign exists
        campaign = db.query(MarketingCampaign).filter(MarketingCampaign.id == campaign_id).first()
        if not campaign:
            raise HTTPException(status_code=404, detail="Marketing campaign not found")
        
        mailings = db.query(MailingMailing).filter(
            MailingMailing.campaign_id == campaign_id
        ).offset(skip).limit(limit).all()
        return mailings
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error listing campaign mailings for campaign {campaign_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to list mailings: {str(e)}")

@router.post("/campaign/{campaign_id}/mailings", response_model=MailingMailingRead)
def create_campaign_mailing(
    campaign_id: int,
    mailing: MailingMailingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Create a new mailing for a campaign"""
    try:
        # Verify campaign exists
        campaign = db.query(MarketingCampaign).filter(MarketingCampaign.id == campaign_id).first()
        if not campaign:
            raise HTTPException(status_code=404, detail="Marketing campaign not found")
        
        mailing_data = mailing.dict()
        mailing_data["campaign_id"] = campaign_id  # Ensure campaign_id is set correctly
        mailing_data["create_uid"] = current_user.id
        mailing_data["write_uid"] = current_user.id
        
        db_mailing = MailingMailing(**mailing_data)
        db.add(db_mailing)
        db.commit()
        db.refresh(db_mailing)
        return db_mailing
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error creating campaign mailing for campaign {campaign_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to create mailing: {str(e)}")

@router.get("/mailings/{mailing_id}", response_model=MailingMailingRead)
def get_campaign_mailing(
    mailing_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get a specific campaign mailing by ID"""
    try:
        mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
        if not mailing:
            raise HTTPException(status_code=404, detail="Campaign mailing not found")
        return mailing
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting campaign mailing {mailing_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get mailing: {str(e)}")

@router.put("/mailings/{mailing_id}", response_model=MailingMailingRead)
def update_campaign_mailing(
    mailing_id: int,
    mailing_update: MailingMailingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Update a campaign mailing"""
    try:
        db_mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
        if not db_mailing:
            raise HTTPException(status_code=404, detail="Campaign mailing not found")
        
        update_data = mailing_update.dict(exclude_unset=True)
        update_data["write_uid"] = current_user.id
        
        for field, value in update_data.items():
            setattr(db_mailing, field, value)
        
        db.commit()
        db.refresh(db_mailing)
        return db_mailing
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error updating campaign mailing {mailing_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update mailing: {str(e)}")

@router.delete("/mailings/{mailing_id}")
def delete_campaign_mailing(
    mailing_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Delete a campaign mailing"""
    try:
        db_mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
        if not db_mailing:
            raise HTTPException(status_code=404, detail="Campaign mailing not found")
        
        db.delete(db_mailing)
        db.commit()
        return {"message": "Campaign mailing deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error deleting campaign mailing {mailing_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to delete mailing: {str(e)}")

@router.get("/campaign/{campaign_id}/mailings/{mailing_id}/metrics")
def get_mailing_metrics(
    campaign_id: int,
    mailing_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get metrics for a specific mailing"""
    try:
        # Verify campaign exists
        campaign = db.query(MarketingCampaign).filter(MarketingCampaign.id == campaign_id).first()
        if not campaign:
            raise HTTPException(status_code=404, detail="Marketing campaign not found")
        
        # Get mailing
        mailing = db.query(MailingMailing).filter(
            MailingMailing.id == mailing_id,
            MailingMailing.campaign_id == campaign_id
        ).first()
        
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

@router.post("/campaign/{campaign_id}/start")
def start_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Start a campaign and trigger 'on_campaign_start' automation steps"""
    try:
        # Get the campaign
        campaign = db.query(MarketingCampaign).filter(MarketingCampaign.id == campaign_id).first()
        if not campaign:
            raise HTTPException(status_code=404, detail="Marketing campaign not found")
        
        # Get automation steps for this campaign from the database
        campaign_steps = db.query(CampaignAutomationStep).filter(CampaignAutomationStep.campaign_id == campaign_id).order_by(CampaignAutomationStep.step_order).all()
        
        # Find steps with 'on_campaign_start' trigger
        start_steps = [step for step in campaign_steps if step.trigger_type == 'on_campaign_start']
        
        sent_mailings = []
        for step in start_steps:
            mailing_id = step.mailing_id
            if mailing_id:
                # Get the mailing
                mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
                if mailing:
                    # Fetch all recipient emails from selected_mailing_lists
                    recipient_emails = set()
                    if mailing.selected_mailing_lists:
                        for list_id in mailing.selected_mailing_lists:
                            contacts = db.query(MailingContact).join(MailingContactListRel, MailingContact.id == MailingContactListRel.contact_id)
                            contacts = contacts.filter(MailingContactListRel.list_id == list_id, MailingContact.email.isnot(None), MailingContact.email != '').all()
                            for contact in contacts:
                                recipient_emails.add(contact.email)
                    recipient_emails = list(recipient_emails)
                    if not recipient_emails:
                        logger.warning(f"No recipients found for mailing {mailing_id} in automation step {step.step_order}")
                        continue
                    
                    # Get SMTP config
                    smtp_config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
                    if not smtp_config:
                        logger.error("No active SMTP configuration found")
                        continue
                    
                    # Create or get EmailCampaign for tracking
                    email_campaign = db.query(EmailCampaign).filter(
                        EmailCampaign.name == mailing.subject,
                        EmailCampaign.subject == mailing.subject
                    ).first()
                    
                    if not email_campaign:
                        email_campaign = EmailCampaign(
                            name=mailing.subject,
                            subject=mailing.subject,
                            html_content=mailing.body_html or '',
                            from_email=mailing.email_from,
                            status='sent',
                            sent_at=datetime.utcnow(),
                            total_recipients=len(recipient_emails)
                        )
                        db.add(email_campaign)
                        db.flush()  # Get the ID
                    
                    # Prepare email sending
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
                    for recipient in recipient_emails:
                        try:
                            tracking_id = str(uuid.uuid4())
                            
                            # Create EmailSend record for tracking
                            email_send = EmailSend(
                                campaign_id=email_campaign.id,
                                recipient_email=recipient,
                                tracking_id=tracking_id
                            )
                            db.add(email_send)
                            
                            msg = MIMEMultipart('alternative')
                            msg['Subject'] = mailing.subject
                            msg['From'] = mailing.email_from
                            msg['To'] = recipient
                            html_content = add_tracking_to_html(mailing.body_html or '', tracking_id)
                            # Add tracking pixel if needed (reuse add_tracking_to_html if available)
                            html_part = MIMEText(html_content, 'html')
                            msg.attach(html_part)
                            server.send_message(msg)
                            sent_count += 1
                            email_campaign.total_sent += 1
                        except Exception as e:
                            failed_count += 1
                            failed_emails.append(recipient)
                            logger.error(f"Failed to send email to {recipient}: {str(e)}")
                    server.quit()
                    mailing.state = 'done'
                    mailing.sent_date = datetime.utcnow()
                    db.commit()
                    sent_mailings.append({
                        'step_id': step.step_order,
                        'mailing_id': mailing_id,
                        'subject': mailing.subject,
                        'status': 'sent',
                        'sent_count': sent_count,
                        'failed_count': failed_count,
                        'failed_emails': failed_emails
                    })
        
        # After sending initial mailings, schedule conditional triggers (not opened, ignored)
        for step in campaign_steps:
            if step.trigger_type in ['send_if_not_opened', 'if_not_opened', 'send_if_ignored', 'if_ignored']:
                delay_seconds = 0
                if step.delay and step.delay_unit:
                    if step.delay_unit == 'minutes':
                        delay_seconds = step.delay * 60
                    elif step.delay_unit == 'hours':
                        delay_seconds = step.delay * 3600
                    elif step.delay_unit == 'days':
                        delay_seconds = step.delay * 86400
                process_conditional_trigger.apply_async((step.id, step.trigger_type), countdown=delay_seconds)
        
        logger.info(f"Campaign {campaign_id} started. Sent {len(sent_mailings)} mailings.")
        return {
            "message": f"Campaign started successfully",
            "campaign_id": campaign_id,
            "sent_mailings": sent_mailings,
            "total_steps_triggered": len(start_steps)
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error starting campaign {campaign_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to start campaign: {str(e)}")

@router.post("/campaign/{campaign_id}/stop")
def stop_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Stop a campaign"""
    try:
        # Get the campaign
        campaign = db.query(MarketingCampaign).filter(MarketingCampaign.id == campaign_id).first()
        if not campaign:
            raise HTTPException(status_code=404, detail="Marketing campaign not found")
        
        # Get all mailings for this campaign that are currently sending
        mailings = db.query(MailingMailing).filter(
            MailingMailing.campaign_id == campaign_id,
            MailingMailing.state.in_(['sending', 'in_queue'])
        ).all()
        
        # Stop all sending mailings
        stopped_mailings = []
        for mailing in mailings:
            mailing.state = 'cancelled'
            stopped_mailings.append({
                'mailing_id': mailing.id,
                'subject': mailing.subject,
                'status': 'cancelled'
            })
        
        db.commit()
        
        logger.info(f"Campaign {campaign_id} stopped. Cancelled {len(stopped_mailings)} mailings.")
        
        return {
            "message": f"Campaign stopped successfully",
            "campaign_id": campaign_id,
            "stopped_mailings": stopped_mailings,
            "total_mailings_stopped": len(stopped_mailings)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error stopping campaign {campaign_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to stop campaign: {str(e)}")

@router.get("/test", response_model=dict)
def test_marketing_campaigns_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Test endpoint to verify API is working"""
    try:
        campaign_count = db.query(MarketingCampaign).count()
        return {
            "message": "Marketing campaigns API is working",
            "campaign_count": campaign_count,
            "user_id": current_user.id,
            "status": "success"
        }
    except Exception as e:
        logger.error(f"Error in test endpoint: {str(e)}")
        return {
            "message": "Error in test endpoint",
            "error": str(e),
            "status": "error"
        } 