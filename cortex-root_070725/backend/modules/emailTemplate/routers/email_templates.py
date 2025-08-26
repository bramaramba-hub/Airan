from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
import re
from datetime import datetime
import logging

# Configure logging
logger = logging.getLogger(__name__)

try:
    from backend.database import get_db
    from backend.shared_models import EmailTemplate, User
    from backend.auth import get_current_user
    from ..schemas.schemas import (
        EmailTemplateCreate, 
        EmailTemplateUpdate, 
        EmailTemplateResponse, 
        EmailTemplateListResponse,
        EmailTemplateCopy,
        EmailTemplatePreview,
        MergeTagInfo
    )
    logger.info("All imports successful for email_templates router")
except ImportError as e:
    logger.error(f"Import error in email_templates router: {e}")
    raise

router = APIRouter()

# Predefined merge tags with categories
DEFAULT_MERGE_TAGS = [
    # User-related tags
    MergeTagInfo(tag="{{user_name}}", description="User's full name", example="John Doe", category="user"),
    MergeTagInfo(tag="{{user_email}}", description="User's email address", example="john@example.com", category="user"),
    MergeTagInfo(tag="{{user_first_name}}", description="User's first name", example="John", category="user"),
    MergeTagInfo(tag="{{user_last_name}}", description="User's last name", example="Doe", category="user"),
    MergeTagInfo(tag="{{user_username}}", description="User's username", example="johndoe", category="user"),
    
    # Company/Tenant tags
    MergeTagInfo(tag="{{company_name}}", description="Company name", example="Airan Corp", category="company"),
    MergeTagInfo(tag="{{company_address}}", description="Company address", example="123 Business St", category="company"),
    MergeTagInfo(tag="{{company_phone}}", description="Company phone", example="+1-555-0123", category="company"),
    MergeTagInfo(tag="{{company_email}}", description="Company email", example="info@airancorp.com", category="company"),
    MergeTagInfo(tag="{{company_website}}", description="Company website", example="https://airancorp.com", category="company"),
    MergeTagInfo(tag="{{tenant_name}}", description="Tenant name", example="Demo Tenant", category="company"),
    
    # System tags
    MergeTagInfo(tag="{{system_name}}", description="System name", example="Airan ERP", category="system"),
    MergeTagInfo(tag="{{system_url}}", description="System URL", example="https://erp.airancorp.com", category="system"),
    MergeTagInfo(tag="{{system_version}}", description="System version", example="1.0.0", category="system"),
    
    # Date and time tags
    MergeTagInfo(tag="{{current_date}}", description="Current date", example="2024-01-15", category="datetime"),
    MergeTagInfo(tag="{{current_time}}", description="Current time", example="14:30", category="datetime"),
    MergeTagInfo(tag="{{current_datetime}}", description="Current date and time", example="2024-01-15 14:30", category="datetime"),
    MergeTagInfo(tag="{{current_year}}", description="Current year", example="2024", category="datetime"),
    MergeTagInfo(tag="{{current_month}}", description="Current month", example="January", category="datetime"),
    MergeTagInfo(tag="{{current_day}}", description="Current day", example="15", category="datetime"),
    
    # Email-specific tags
    MergeTagInfo(tag="{{email_subject}}", description="Email subject", example="Welcome to our system", category="email"),
    MergeTagInfo(tag="{{email_date}}", description="Email sent date", example="2024-01-15", category="email"),
    MergeTagInfo(tag="{{email_id}}", description="Email ID", example="EML-2024-001", category="email"),
    
    # Custom tags (for dynamic content)
    MergeTagInfo(tag="{{custom_field_1}}", description="Custom field 1", example="Value 1", category="custom"),
    MergeTagInfo(tag="{{custom_field_2}}", description="Custom field 2", example="Value 2", category="custom"),
    MergeTagInfo(tag="{{custom_field_3}}", description="Custom field 3", example="Value 3", category="custom"),
    
    # Conditional tags
    MergeTagInfo(tag="{{if_user_name}}Hello {{user_name}}{{else}}Hello there{{/if}}", description="Conditional greeting", example="Hello John Doe", category="conditional"),
    MergeTagInfo(tag="{{if_company_name}}Best regards, {{company_name}}{{else}}Best regards{{/if}}", description="Conditional signature", example="Best regards, Airan Corp", category="conditional"),
]

@router.get("/", response_model=List[EmailTemplateListResponse])
async def get_email_templates(
    skip: int = 0,
    limit: int = 100,
    template_type: Optional[str] = None,
    is_active: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get list of email templates with optional filtering"""
    query = db.query(EmailTemplate)
    
    if template_type:
        query = query.filter(EmailTemplate.template_type == template_type)
    
    if is_active is not None:
        query = query.filter(EmailTemplate.is_active == is_active)
    
    templates = query.offset(skip).limit(limit).all()
    return templates

@router.get("/{template_id}", response_model=EmailTemplateResponse)
async def get_email_template(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get a specific email template by ID"""
    template = db.query(EmailTemplate).filter(EmailTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Email template not found")
    return template

@router.post("/", response_model=EmailTemplateResponse)
async def create_email_template(
    template: EmailTemplateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new email template"""
    # Check if template with same name already exists
    existing_template = db.query(EmailTemplate).filter(
        EmailTemplate.name == template.name
    ).first()
    
    if existing_template:
        raise HTTPException(
            status_code=400, 
            detail="Template with this name already exists"
        )
    
    # If this is set as default, unset other defaults of same type
    if template.is_default:
        db.query(EmailTemplate).filter(
            EmailTemplate.template_type == template.template_type,
            EmailTemplate.is_default == True
        ).update({"is_default": False})
    
    db_template = EmailTemplate(
        **template.dict(),
        created_by=current_user.id,
        last_updated_by=current_user.id
    )
    
    db.add(db_template)
    db.commit()
    db.refresh(db_template)
    return db_template

@router.put("/{template_id}", response_model=EmailTemplateResponse)
async def update_email_template_alt(
    template_id: int,
    template_update: EmailTemplateUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    logger.info(f"[UPDATE] Called update_email_template_alt for template_id={template_id}")
    db_template = db.query(EmailTemplate).filter(EmailTemplate.id == template_id).first()
    if not db_template:
        logger.warning(f"[UPDATE] Template not found for template_id={template_id}")
        raise HTTPException(status_code=404, detail="Email template not found")
    update_data = template_update.dict(exclude_unset=True)
    update_data["last_updated_by"] = current_user.id
    for field, value in update_data.items():
        setattr(db_template, field, value)
    db.commit()
    db.refresh(db_template)
    logger.info(f"[UPDATE] Successfully updated template_id={template_id}")
    return db_template

@router.delete("/{template_id}")
async def delete_email_template(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete an email template"""
    db_template = db.query(EmailTemplate).filter(EmailTemplate.id == template_id).first()
    if not db_template:
        raise HTTPException(status_code=404, detail="Email template not found")
    
    if db_template.is_default:
        raise HTTPException(
            status_code=400, 
            detail="Cannot delete default template"
        )
    
    db.delete(db_template)
    db.commit()
    return {"message": "Email template deleted successfully"}

@router.post("/copy", response_model=EmailTemplateResponse)
async def copy_email_template(
    copy_request: EmailTemplateCopy,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Copy an existing email template with a new name"""
    source_template = db.query(EmailTemplate).filter(
        EmailTemplate.id == copy_request.source_template_id
    ).first()
    
    if not source_template:
        raise HTTPException(status_code=404, detail="Source template not found")
    
    # Check if new name already exists
    existing_template = db.query(EmailTemplate).filter(
        EmailTemplate.name == copy_request.new_name
    ).first()
    
    if existing_template:
        raise HTTPException(
            status_code=400, 
            detail="Template with this name already exists"
        )
    
    # Create new template based on source
    new_template = EmailTemplate(
        name=copy_request.new_name,
        subject=source_template.subject,
        description=source_template.description,
        header_content=source_template.header_content,
        footer_content=source_template.footer_content,
        body_content=source_template.body_content,
        layout_config=source_template.layout_config,
        merge_tags=source_template.merge_tags,
        template_type=source_template.template_type,
        is_active=True,
        is_default=False,  # Copy is never default
        created_by=current_user.id,
        last_updated_by=current_user.id,
        blocks=source_template.blocks  # Copy the blocks field
    )
    
    db.add(new_template)
    db.commit()
    db.refresh(new_template)
    return new_template

@router.post("/preview")
async def preview_email_template(
    preview_request: EmailTemplatePreview,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Preview email template with merge data"""
    template = db.query(EmailTemplate).filter(
        EmailTemplate.id == preview_request.template_id
    ).first()
    
    if not template:
        raise HTTPException(status_code=404, detail="Email template not found")
    
    # Process merge tags
    def replace_merge_tags(content: str, merge_data: dict) -> str:
        if not content:
            return content
        
        # Replace merge tags with actual data
        for tag, value in merge_data.items():
            content = content.replace(f"{{{{{tag}}}}}", str(value))
        
        # Replace default merge tags with system data
        current_time = datetime.now()
        content = content.replace("{{current_date}}", current_time.strftime("%Y-%m-%d"))
        content = content.replace("{{current_time}}", current_time.strftime("%H:%M"))
        content = content.replace("{{current_datetime}}", current_time.strftime("%Y-%m-%d %H:%M"))
        content = content.replace("{{current_year}}", str(current_time.year))
        content = content.replace("{{current_month}}", current_time.strftime("%B"))
        content = content.replace("{{current_day}}", str(current_time.day))
        
        # User-related tags
        content = content.replace("{{user_name}}", current_user.username)
        content = content.replace("{{user_email}}", current_user.email)
        content = content.replace("{{user_username}}", current_user.username)
        
        # Split username into first and last name if possible
        username_parts = current_user.username.split(' ')
        if len(username_parts) >= 2:
            content = content.replace("{{user_first_name}}", username_parts[0])
            content = content.replace("{{user_last_name}}", ' '.join(username_parts[1:]))
        else:
            content = content.replace("{{user_first_name}}", current_user.username)
            content = content.replace("{{user_last_name}}", "")
        
        # System tags
        content = content.replace("{{system_name}}", "Airan ERP")
        content = content.replace("{{system_url}}", "https://erp.airancorp.com")
        content = content.replace("{{system_version}}", "1.0.0")
        
        # Company/Tenant tags (you can customize these based on your tenant data)
        content = content.replace("{{company_name}}", "Airan Corp")
        content = content.replace("{{company_address}}", "123 Business Street")
        content = content.replace("{{company_phone}}", "+1-555-0123")
        content = content.replace("{{company_email}}", "info@airancorp.com")
        content = content.replace("{{company_website}}", "https://airancorp.com")
        content = content.replace("{{tenant_name}}", "Demo Tenant")
        
        # Email-specific tags
        content = content.replace("{{email_subject}}", template.subject)
        content = content.replace("{{email_date}}", current_time.strftime("%Y-%m-%d"))
        content = content.replace("{{email_id}}", f"EML-{current_time.strftime('%Y%m%d')}-{template.id:03d}")
        
        # Custom field tags
        content = content.replace("{{custom_field_1}}", merge_data.get("custom_field_1", "Value 1"))
        content = content.replace("{{custom_field_2}}", merge_data.get("custom_field_2", "Value 2"))
        content = content.replace("{{custom_field_3}}", merge_data.get("custom_field_3", "Value 3"))
        
        # Process conditional tags
        import re
        
        # Handle if-else conditions
        if_pattern = r'\{\{if_(\w+)\}\}(.*?)\{\{else\}\}(.*?)\{\{/if\}\}'
        content = re.sub(if_pattern, lambda m: m.group(2) if merge_data.get(m.group(1)) else m.group(3), content, flags=re.DOTALL)
        
        # Handle simple if conditions
        simple_if_pattern = r'\{\{if_(\w+)\}\}(.*?)\{\{/if\}\}'
        content = re.sub(simple_if_pattern, lambda m: m.group(2) if merge_data.get(m.group(1)) else '', content, flags=re.DOTALL)
        
        return content
    
    # Process each content section
    processed_subject = replace_merge_tags(template.subject, preview_request.merge_data)
    processed_header = replace_merge_tags(template.header_content, preview_request.merge_data)
    processed_body = replace_merge_tags(template.body_content, preview_request.merge_data)
    processed_footer = replace_merge_tags(template.footer_content, preview_request.merge_data)
    
    return {
        "subject": processed_subject,
        "header_content": processed_header,
        "body_content": processed_body,
        "footer_content": processed_footer,
        "layout_config": template.layout_config
    }

@router.get("/merge-tags/list")
async def get_merge_tags(
    current_user: User = Depends(get_current_user)
):
    """Get list of available merge tags"""
    # Return as list of dicts for compatibility
    return [tag.dict() for tag in DEFAULT_MERGE_TAGS]

@router.get("/types/list")
async def get_template_types(
    current_user: User = Depends(get_current_user)
):
    """Get list of available template types"""
    return [
        {"value": "general", "label": "General"},
        {"value": "notification", "label": "Notification"},
        {"value": "marketing", "label": "Marketing"},
        {"value": "welcome", "label": "Welcome"},
        {"value": "password_reset", "label": "Password Reset"},
        {"value": "invoice", "label": "Invoice"},
        {"value": "report", "label": "Report"}
    ]

