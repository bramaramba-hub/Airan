from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from backend.modules.email_marketing.models import MarketingEmailTemplate
from backend.modules.email_marketing.schemas import MarketingEmailTemplateCreate, MarketingEmailTemplateRead, MarketingEmailTemplateUpdate
from backend.modules.users.models import User
from backend.modules.users.utils import get_current_active_user

router = APIRouter(tags=["email_templates"])

@router.get("", response_model=List[MarketingEmailTemplateRead])
@router.get("/", response_model=List[MarketingEmailTemplateRead])
def list_email_templates(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """List all email templates"""
    templates = db.query(MarketingEmailTemplate).filter(MarketingEmailTemplate.active == True).offset(skip).limit(limit).all()
    return templates

@router.get("/template/{template_id}", response_model=MarketingEmailTemplateRead)
def get_template(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get a specific email template by ID"""
    template = db.query(MarketingEmailTemplate).filter(MarketingEmailTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Email template not found")
    return template

@router.post("", response_model=MarketingEmailTemplateRead)
@router.post("/", response_model=MarketingEmailTemplateRead)
def create_email_template(template: MarketingEmailTemplateCreate, db: Session = Depends(get_db)):
    """Create a new email template"""
    db_template = MarketingEmailTemplate(**template.dict())
    db.add(db_template)
    db.commit()
    db.refresh(db_template)
    return db_template

@router.put("/{template_id}", response_model=MarketingEmailTemplateRead)
def update_email_template(template_id: int, template: MarketingEmailTemplateUpdate, db: Session = Depends(get_db)):
    """Update an email template"""
    db_template = db.query(MarketingEmailTemplate).filter(MarketingEmailTemplate.id == template_id).first()
    if not db_template:
        raise HTTPException(status_code=404, detail="Email template not found")
    
    update_data = template.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_template, field, value)
    
    db.commit()
    db.refresh(db_template)
    return db_template

@router.delete("/{template_id}")
def delete_email_template(template_id: int, db: Session = Depends(get_db)):
    """Delete an email template (soft delete by setting active=False)"""
    db_template = db.query(MarketingEmailTemplate).filter(MarketingEmailTemplate.id == template_id).first()
    if not db_template:
        raise HTTPException(status_code=404, detail="Email template not found")
    
    db_template.active = False
    db.commit()
    return {"message": "Email template deleted successfully"}

@router.get("/template/{template_id}/content")
def get_template_content(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get template content for copying to email form"""
    template = db.query(MarketingEmailTemplate).filter(MarketingEmailTemplate.id == template_id, MarketingEmailTemplate.active == True).first()
    if not template:
        raise HTTPException(status_code=404, detail="Email template not found")
    
    return {
        "id": template.id,
        "name": template.name,
        "subject": template.subject,
        "body_html": template.body_html
    } 