from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime, date
from decimal import Decimal

# Base OperatingUnit schema
class OperatingUnitBase(BaseModel):
    company_id: int
    partner_id: Optional[int] = None
    name: str
    code: str
    active: bool = True
    parent_unit: Optional[int] = None
    child_unit_count: Optional[int] = 0
    sol_id: Optional[str] = None
    old_code: Optional[str] = None
    district: Optional[str] = None
    branch_grade: Optional[str] = None
    region: Optional[str] = None
    work_unit_type: Optional[str] = None
    hardship_allowance: Optional[float] = None
    report_header: Optional[Dict[str, Any]] = Field(default_factory=dict)
    report_footer: Optional[Dict[str, Any]] = Field(default_factory=dict)
    operating_unit_details: Optional[Dict[str, Any]] = Field(default_factory=dict)

# Schema for creating a new OperatingUnit
class OperatingUnitCreate(OperatingUnitBase):
    pass

# Schema for updating an existing OperatingUnit
class OperatingUnitUpdate(BaseModel):
    company_id: Optional[int] = None
    partner_id: Optional[int] = None
    name: Optional[str] = None
    code: Optional[str] = None
    active: Optional[bool] = None
    parent_unit: Optional[int] = None
    child_unit_count: Optional[int] = None
    sol_id: Optional[str] = None
    old_code: Optional[str] = None
    district: Optional[str] = None
    branch_grade: Optional[str] = None
    region: Optional[str] = None
    work_unit_type: Optional[str] = None
    hardship_allowance: Optional[float] = None
    report_header: Optional[Dict[str, Any]] = None
    report_footer: Optional[Dict[str, Any]] = None
    operating_unit_details: Optional[Dict[str, Any]] = None

# Schema for OperatingUnit response
class OperatingUnit(OperatingUnitBase):
    id: int
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None

    class Config:
        from_attributes = True

# Schema for list response
class OperatingUnitList(BaseModel):
    items: list[OperatingUnit]
    total: int
    page: int
    size: int
    pages: int

class CrmLeadBase(BaseModel):
    campaign_id: Optional[int] = None
    source_id: Optional[int] = None
    medium_id: Optional[int] = None
    message_main_attachment_id: Optional[int] = None
    message_bounce: Optional[int] = None
    user_id: Optional[int] = None
    team_id: Optional[int] = None
    company_id: Optional[int] = None
    stage_id: Optional[int] = None
    color: Optional[int] = None
    recurring_plan: Optional[int] = None
    partner_id: Optional[int] = None
    title: Optional[int] = None
    lang_id: Optional[int] = None
    state_id: Optional[int] = None
    country_id: Optional[int] = None
    lost_reason_id: Optional[int] = None
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None
    phone_sanitized: Optional[str] = None
    email_normalized: Optional[str] = None
    email_cc: Optional[str] = None
    name: str
    referred: Optional[str] = None
    type: str = 'lead'
    priority: Optional[str] = None
    contact_name: Optional[str] = None
    partner_name: Optional[str] = None
    function: Optional[str] = None
    email_from: Optional[str] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    phone_state: Optional[str] = None
    email_state: Optional[str] = None
    website: Optional[str] = None
    street: Optional[str] = None
    street2: Optional[str] = None
    zip: Optional[str] = None
    city: Optional[str] = None
    date_deadline: Optional[datetime] = None
    lead_properties: Optional[Any] = None
    description: Optional[str] = None
    expected_revenue: Optional[float] = None
    prorated_revenue: Optional[float] = None
    recurring_revenue: Optional[float] = None
    recurring_revenue_monthly: Optional[float] = None
    recurring_revenue_monthly_prorated: Optional[float] = None
    active: Optional[bool] = None
    date_closed: Optional[datetime] = None
    date_action_last: Optional[datetime] = None
    date_open: Optional[datetime] = None
    date_last_stage_update: Optional[datetime] = None
    date_conversion: Optional[datetime] = None
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None
    day_open: Optional[float] = None
    day_close: Optional[float] = None
    probability: Optional[float] = None
    automated_probability: Optional[float] = None
    reveal_id: Optional[str] = None
    project_count: Optional[int] = None
    iap_enrich_done: Optional[bool] = None
    industry: Optional[str] = None

class CrmLeadCreate(CrmLeadBase):
    name: str
    type: str = 'lead'

class CrmLeadUpdate(CrmLeadBase):
    pass

class CrmLeadInDBBase(CrmLeadBase):
    id: int
    class Config:
        orm_mode = True

class CrmLead(CrmLeadInDBBase):
    pass

class CrmLeadBulkDelete(BaseModel):
    ids: List[int]

class SaleOrderLineBase(BaseModel):
    product_id: Optional[int] = None
    name: Optional[str] = None
    product_uom_qty: Optional[Decimal] = None
    product_uom: Optional[int] = None
    price_unit: Optional[Decimal] = None
    price_subtotal: Optional[Decimal] = None
    price_total: Optional[Decimal] = None

class SaleOrderLineCreate(SaleOrderLineBase):
    pass

class SaleOrderLineUpdate(SaleOrderLineBase):
    pass

class SaleOrderLine(SaleOrderLineBase):
    id: int
    class Config:
        orm_mode = True

class SaleOrderBase(BaseModel):
    name: Optional[str] = None
    date_order: Optional[datetime] = None
    partner_id: Optional[int] = None
    user_id: Optional[int] = None
    state: Optional[str] = None
    amount_total: Optional[Decimal] = None
    study_title: Optional[str] = None

class SaleOrderCreate(SaleOrderBase):
    order_lines: Optional[List[SaleOrderLineCreate]] = None

class SaleOrderUpdate(SaleOrderBase):
    order_lines: Optional[List[SaleOrderLineUpdate]] = None

class SaleOrder(SaleOrderBase):
    id: int
    order_lines: Optional[List[SaleOrderLine]] = None
    partner_name: Optional[str] = None
    user_name: Optional[str] = None
    class Config:
        orm_mode = True
