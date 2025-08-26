from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class EmailTemplateBase(BaseModel):
    name: str = Field(..., description="Template name")
    subject: str = Field(..., description="Email subject")
    description: Optional[str] = Field(None, description="Template description")
    header_content: Optional[str] = Field(None, description="Header content")
    footer_content: Optional[str] = Field(None, description="Footer content")
    body_content: Optional[str] = Field(None, description="Body content")
    layout_config: Optional[Dict[str, Any]] = Field(default={
        "show_header": True,
        "show_footer": True,
        "show_logo": True,
        "show_watermark": False,
        "logo_position": "top-left",
        "watermark_position": "center",
        "logo_url": "",
        "watermark_url": ""
    }, description="Layout configuration")
    merge_tags: Optional[List[str]] = Field(default=[], description="Available merge tags")
    template_type: Optional[str] = Field(default="general", description="Template type")
    is_active: Optional[bool] = Field(default=True, description="Is template active")
    is_default: Optional[bool] = Field(default=False, description="Is default template")
    blocks: Optional[List[dict]] = Field(default=[], description="Builder blocks JSON")

class EmailTemplateCreate(EmailTemplateBase):
    pass

class EmailTemplateUpdate(BaseModel):
    name: Optional[str] = None
    subject: Optional[str] = None
    description: Optional[str] = None
    header_content: Optional[str] = None
    footer_content: Optional[str] = None
    body_content: Optional[str] = None
    layout_config: Optional[Dict[str, Any]] = None
    merge_tags: Optional[List[str]] = None
    template_type: Optional[str] = None
    is_active: Optional[bool] = None
    is_default: Optional[bool] = None
    blocks: Optional[List[dict]] = None

class EmailTemplateCopy(BaseModel):
    source_template_id: int = Field(..., description="Source template ID to copy from")
    new_name: str = Field(..., description="New template name")

class EmailTemplateResponse(EmailTemplateBase):
    id: int
    create_date: datetime
    last_update_date: datetime
    created_by: Optional[int] = None
    last_updated_by: Optional[int] = None

    class Config:
        from_attributes = True

class EmailTemplateListResponse(BaseModel):
    id: int
    name: str
    subject: str
    description: Optional[str] = None
    template_type: str
    is_active: bool
    is_default: bool
    create_date: datetime
    last_update_date: datetime
    blocks: Optional[List[dict]] = None

    class Config:
        from_attributes = True

class MergeTagInfo(BaseModel):
    tag: str = Field(..., description="Merge tag name")
    description: str = Field(..., description="Tag description")
    example: str = Field(..., description="Example value")
    category: str = Field(..., description="Tag category (user, company, system, datetime, email, custom, conditional)")

class EmailTemplatePreview(BaseModel):
    template_id: int = Field(..., description="Template ID to preview")
    merge_data: Optional[Dict[str, Any]] = Field(default={}, description="Merge data for preview")

class EmailMergeTagBase(BaseModel):
    tag_name: str
    display_name: str
    description: Optional[str] = None
    data_source: Optional[str] = None
    default_value: Optional[str] = None
    is_active: Optional[bool] = True
    is_system: Optional[bool] = False
    tenant_id: Optional[int] = None

class EmailMergeTagCreate(EmailMergeTagBase):
    pass

class EmailMergeTagUpdate(EmailMergeTagBase):
    pass

class EmailMergeTagResponse(EmailMergeTagBase):
    id: int
    created_by: Optional[int]
    create_date: Optional[datetime]

    class Config:
        orm_mode = True 