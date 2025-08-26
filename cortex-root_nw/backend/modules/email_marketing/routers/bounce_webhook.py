from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from typing import Dict, Any
from backend.database import get_db
from backend.modules.email_marketing.models import EmailSend, EmailBounce, EmailCampaign
import logging
from datetime import datetime
import json

router = APIRouter(tags=["bounce_webhook"])

logger = logging.getLogger(__name__)

@router.post("/webhook/bounce")
async def handle_bounce_webhook(request: Request, db: Session = Depends(get_db)):
    """
    Handle bounce webhooks from email service providers
    Supports multiple formats: SendGrid, Mailgun, AWS SES, etc.
    """
    try:
        # Get the raw body
        body = await request.body()
        content_type = request.headers.get("content-type", "")
        
        # Parse based on content type
        if "application/json" in content_type:
            data = await request.json()
        else:
            # Handle form data
            form_data = await request.form()
            data = dict(form_data)
        
        # Extract bounce information
        bounce_info = extract_bounce_info(data, request.headers)
        
        if not bounce_info:
            raise HTTPException(status_code=400, detail="Invalid bounce data")
        
        # Find the email send record
        email_send = db.query(EmailSend).filter(
            EmailSend.recipient_email == bounce_info["email"]
        ).order_by(EmailSend.sent_at.desc()).first()
        
        if not email_send:
            logger.warning(f"Bounce received for unknown email: {bounce_info['email']}")
            return {"status": "ignored", "message": "Email not found in our records"}
        
        # Create bounce record
        email_bounce = EmailBounce(
            send_id=email_send.id,
            bounce_type=bounce_info["bounce_type"],
            bounce_reason=bounce_info["reason"],
            smtp_response=bounce_info.get("smtp_response")
        )
        db.add(email_bounce)
        
        # Update email send status
        email_send.status = "bounced"
        
        # Update campaign totals
        campaign = db.query(EmailCampaign).filter(EmailCampaign.id == email_send.campaign_id).first()
        if campaign:
            campaign.total_bounces += 1
        
        db.commit()
        
        logger.info(f"Bounce recorded for {bounce_info['email']}: {bounce_info['reason']}")
        
        return {"status": "success", "message": "Bounce recorded successfully"}
        
    except Exception as e:
        logger.error(f"Error processing bounce webhook: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process bounce: {str(e)}")

def extract_bounce_info(data: Dict[str, Any], headers: Dict[str, str]) -> Dict[str, Any]:
    """
    Extract bounce information from various webhook formats
    """
    # Try to detect the provider from headers or data structure
    user_agent = headers.get("user-agent", "")
    
    # SendGrid format
    if "sendgrid" in user_agent.lower() or "sg_event_type" in data:
        return extract_sendgrid_bounce(data)
    
    # Mailgun format
    elif "mailgun" in user_agent.lower() or "event-data" in data:
        return extract_mailgun_bounce(data)
    
    # AWS SES format
    elif "aws" in user_agent.lower() or "Message" in data:
        return extract_ses_bounce(data)
    
    # Generic format - try common fields
    else:
        return extract_generic_bounce(data)

def extract_sendgrid_bounce(data: Dict[str, Any]) -> Dict[str, Any]:
    """Extract bounce info from SendGrid webhook"""
    events = data.get("events", [])
    if not events:
        return None
    
    event = events[0]
    if event.get("event") not in ["bounce", "dropped"]:
        return None
    
    return {
        "email": event.get("email"),
        "bounce_type": "hard" if event.get("event") == "dropped" else "soft",
        "reason": event.get("reason", "Unknown"),
        "smtp_response": event.get("response", "")
    }

def extract_mailgun_bounce(data: Dict[str, Any]) -> Dict[str, Any]:
    """Extract bounce info from Mailgun webhook"""
    event_data = data.get("event-data", {})
    if event_data.get("event") not in ["bounced", "rejected"]:
        return None
    
    return {
        "email": event_data.get("recipient"),
        "bounce_type": "hard" if event_data.get("severity") == "permanent" else "soft",
        "reason": event_data.get("reason", "Unknown"),
        "smtp_response": event_data.get("delivery-status", {}).get("message", "")
    }

def extract_ses_bounce(data: Dict[str, Any]) -> Dict[str, Any]:
    """Extract bounce info from AWS SES webhook"""
    if "Message" not in data:
        return None
    
    try:
        message = json.loads(data["Message"])
        if message.get("notificationType") != "Bounce":
            return None
        
        bounce = message.get("bounce", {})
        recipients = bounce.get("bouncedRecipients", [])
        if not recipients:
            return None
        
        return {
            "email": recipients[0].get("emailAddress"),
            "bounce_type": "hard" if bounce.get("bounceType") == "Permanent" else "soft",
            "reason": recipients[0].get("diagnosticCode", "Unknown"),
            "smtp_response": bounce.get("reportingMTA", "")
        }
    except (json.JSONDecodeError, KeyError):
        return None

def extract_generic_bounce(data: Dict[str, Any]) -> Dict[str, Any]:
    """Extract bounce info from generic webhook format"""
    # Try common field names
    email = data.get("email") or data.get("recipient") or data.get("to")
    reason = data.get("reason") or data.get("error") or data.get("message", "Unknown")
    bounce_type = data.get("bounce_type") or data.get("type", "soft")
    
    if not email:
        return None
    
    return {
        "email": email,
        "bounce_type": bounce_type,
        "reason": reason,
        "smtp_response": data.get("smtp_response", "")
    }

@router.post("/webhook/reply")
async def handle_reply_webhook(request: Request, db: Session = Depends(get_db)):
    """
    Handle reply webhooks from email service providers
    """
    try:
        # Get the raw body
        body = await request.body()
        content_type = request.headers.get("content-type", "")
        
        # Parse based on content type
        if "application/json" in content_type:
            data = await request.json()
        else:
            # Handle form data
            form_data = await request.form()
            data = dict(form_data)
        
        # Extract reply information
        reply_info = extract_reply_info(data, request.headers)
        
        if not reply_info:
            raise HTTPException(status_code=400, detail="Invalid reply data")
        
        # Find the email send record
        email_send = db.query(EmailSend).filter(
            EmailSend.recipient_email == reply_info["from_email"]
        ).order_by(EmailSend.sent_at.desc()).first()
        
        if not email_send:
            logger.warning(f"Reply received from unknown email: {reply_info['from_email']}")
            return {"status": "ignored", "message": "Email not found in our records"}
        
        # Create reply record
        from backend.modules.email_marketing.models import EmailReply
        
        email_reply = EmailReply(
            campaign_id=email_send.campaign_id,
            send_id=email_send.id,
            reply_from=reply_info["from_email"],
            reply_subject=reply_info.get("subject", ""),
            reply_content=reply_info.get("content", "")
        )
        db.add(email_reply)
        
        # Update campaign totals
        campaign = db.query(EmailCampaign).filter(EmailCampaign.id == email_send.campaign_id).first()
        if campaign:
            campaign.total_replies += 1
        
        db.commit()
        
        logger.info(f"Reply recorded from {reply_info['from_email']}")
        
        return {"status": "success", "message": "Reply recorded successfully"}
        
    except Exception as e:
        logger.error(f"Error processing reply webhook: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process reply: {str(e)}")

def extract_reply_info(data: Dict[str, Any], headers: Dict[str, str]) -> Dict[str, Any]:
    """
    Extract reply information from webhook data
    """
    # Try common field names for reply data
    from_email = data.get("from") or data.get("sender") or data.get("email")
    subject = data.get("subject") or data.get("title", "")
    content = data.get("content") or data.get("body") or data.get("text", "")
    
    if not from_email:
        return None
    
    return {
        "from_email": from_email,
        "subject": subject,
        "content": content
    } 