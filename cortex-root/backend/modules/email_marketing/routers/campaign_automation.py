from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from backend.database import get_db
from backend.auth import get_current_active_user
from backend.modules.admin.models import User
from backend.modules.email_marketing.models import CampaignAutomationStep
from sqlalchemy import asc
import logging

router = APIRouter(tags=["campaign_automation"])
logger = logging.getLogger(__name__)

@router.get("/step/{step_id}")
def get_automation_step(
    step_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get a specific automation step by ID"""
    try:
        step = db.query(CampaignAutomationStep).filter(CampaignAutomationStep.id == step_id).first()
        if not step:
            raise HTTPException(status_code=404, detail="Automation step not found")
        return {
            "id": step.id,
            "campaign_id": step.campaign_id,
            "stepOrder": step.step_order,
            "mailingId": step.mailing_id,
            "triggerType": step.trigger_type,
            "delay": step.delay,
            "delayUnit": step.delay_unit,
            "dependsOnMailingId": step.depends_on_mailing_id,
            "configJson": step.config_json,
        }
    except Exception as e:
        logger.error(f"Error getting automation step {step_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get automation step: {str(e)}")

@router.put("/step/{step_id}")
def update_automation_step(
    step_id: int,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Update an automation step"""
    try:
        step = db.query(CampaignAutomationStep).filter(CampaignAutomationStep.id == step_id).first()
        if not step:
            raise HTTPException(status_code=404, detail="Automation step not found")
        for field in ["stepOrder", "mailingId", "triggerType", "delay", "delayUnit", "dependsOnMailingId", "configJson"]:
            if field in data:
                setattr(step, field.lower() if field != "configJson" else "config_json", data[field])
        db.commit()
        return {"message": f"Automation step {step_id} updated"}
    except Exception as e:
        logger.error(f"Error updating automation step {step_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update automation step: {str(e)}")

@router.delete("/step/{step_id}")
def delete_automation_step(
    step_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Delete an automation step"""
    try:
        step = db.query(CampaignAutomationStep).filter(CampaignAutomationStep.id == step_id).first()
        if not step:
            raise HTTPException(status_code=404, detail="Automation step not found")
        db.delete(step)
        db.commit()
        return {"message": f"Automation step {step_id} deleted"}
    except Exception as e:
        logger.error(f"Error deleting automation step {step_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to delete automation step: {str(e)}")

@router.post("/automation_steps")
def save_automation_steps(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    campaign_id = data.get("campaign_id")
    steps = data.get("steps", [])
    if not campaign_id:
        raise HTTPException(status_code=400, detail="campaign_id is required")
    # Remove existing steps for this campaign
    db.query(CampaignAutomationStep).filter(CampaignAutomationStep.campaign_id == campaign_id).delete()
    db.commit()
    # Add new steps
    for idx, step in enumerate(steps):
        db_step = CampaignAutomationStep(
            campaign_id=campaign_id,
            step_order=step.get("stepOrder", idx+1),
            mailing_id=step.get("mailingId"),
            trigger_type=step.get("triggerType"),
            delay=step.get("delay"),
            delay_unit=step.get("delayUnit"),
            depends_on_mailing_id=step.get("dependsOnMailingId"),
            config_json=step.get("configJson")
        )
        db.add(db_step)
    db.commit()
    return {"message": "Automation steps saved", "steps": steps}

@router.get("/automation_steps/{campaign_id}")
def get_automation_steps(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    steps = db.query(CampaignAutomationStep).filter(CampaignAutomationStep.campaign_id == campaign_id).order_by(asc(CampaignAutomationStep.step_order)).all()
    result = []
    for step in steps:
        result.append({
            "id": step.id,
            "campaign_id": step.campaign_id,
            "stepOrder": step.step_order,
            "mailingId": step.mailing_id,
            "triggerType": step.trigger_type,
            "delay": step.delay,
            "delayUnit": step.delay_unit,
            "dependsOnMailingId": step.depends_on_mailing_id,
            "configJson": step.config_json,
        })
    return {"steps": result}

@router.post("/test-trigger/{campaign_id}")
def test_automation_trigger(
    campaign_id: int,
    trigger_type: str,
    mailing_id: int = None,
    recipient_email: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Test automation trigger manually"""
    try:
        from .automation_processor import AutomationProcessor
        
        processor = AutomationProcessor(db)
        processor.process_automation_triggers(
            campaign_id=campaign_id,
            trigger_type=trigger_type,
            mailing_id=mailing_id,
            recipient_email=recipient_email
        )
        
        return {"message": f"Automation trigger '{trigger_type}' processed successfully"}
        
    except Exception as e:
        logger.error(f"Error testing automation trigger: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to test automation trigger: {str(e)}")

@router.get("/automation_steps/{campaign_id}/statistics")
def get_automation_statistics(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    total_steps = db.query(CampaignAutomationStep).filter(CampaignAutomationStep.campaign_id == campaign_id).count()
    return {
        "total_steps": total_steps,
        "active_subscribers": 0,
        "emails_sent": 0,
        "conversion_rate": 0
    } 