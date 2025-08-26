from pydantic import BaseModel, Field, ConfigDict, validator
from typing import Optional, Dict, Any, List, Union
from datetime import datetime, date
from decimal import Decimal

# CrmTeam schemas
class CrmTeamBase(BaseModel):
    name: Dict[str, str]  # JSONB for multi-language support
    team_lead_id: Optional[int] = None
    company_id: Optional[int] = None
    active: Optional[bool] = True
    # Module configuration fields
    handle_quotations: Optional[bool] = True
    handle_pipeline: Optional[bool] = True
    handle_leads: Optional[bool] = True
    # Assignment rules fields
    assignment_domain: Optional[str] = 'Match all records'
    assigned_leads_count: Optional[int] = 0
    total_leads_count: Optional[int] = 0
    skip_auto_assignment: Optional[bool] = False

class CrmTeamCreate(CrmTeamBase):
    pass

class CrmTeamUpdate(BaseModel):
    name: Optional[Dict[str, str]] = None
    team_lead_id: Optional[int] = None
    company_id: Optional[int] = None
    active: Optional[bool] = None
    # Module configuration fields
    handle_quotations: Optional[bool] = None
    handle_pipeline: Optional[bool] = None
    handle_leads: Optional[bool] = None
    # Assignment rules fields
    assignment_domain: Optional[str] = None
    assigned_leads_count: Optional[int] = None
    total_leads_count: Optional[int] = None
    skip_auto_assignment: Optional[bool] = None

class CrmTeam(CrmTeamBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None
    team_lead_name: Optional[str] = None
    company_name: Optional[str] = None

    class Config:
        from_attributes = True

# SysPartner schemas (replacing ResPartner)
class SysPartnerBase(BaseModel):
    name: str
    display_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    website: Optional[str] = None
    active: Optional[bool] = True
    is_company: Optional[bool] = False
    company_name: Optional[str] = None
    street: Optional[str] = None
    street2: Optional[str] = None
    city: Optional[str] = None
    state_id: Optional[int] = None
    zip: Optional[str] = None
    country_id: Optional[int] = None
    trade_license_no: Optional[str] = None
    tax_identification_no: Optional[str] = None
    wht_number: Optional[str] = None
    status: Optional[str] = 'active'
    property_account_receivable_id: Optional[int] = None
    property_account_payable_id: Optional[int] = None
    # Contact Information (for backward compatibility)
    contact_type: Optional[str] = 'contact'
    contact_name: Optional[str] = None
    title: Optional[str] = None
    job_position: Optional[str] = None
    internal_notes: Optional[str] = None
    fax_no: Optional[str] = None
    # Legacy fields for backward compatibility
    state: Optional[str] = None
    country: Optional[str] = None
    # Tenant Information
    tenant_id: Optional[int] = None

    # Custom validators to handle empty strings for integer fields
    @validator('state_id', 'country_id', 'property_account_receivable_id', 'property_account_payable_id', 'tenant_id', pre=True)
    def validate_integer_fields(cls, v):
        if v == '' or v is None:
            return None
        if isinstance(v, str):
            try:
                return int(v)
            except ValueError:
                return None
        return v

class SysPartnerCreate(SysPartnerBase):
    pass

class SysPartnerUpdate(BaseModel):
    name: Optional[str] = None
    display_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    website: Optional[str] = None
    active: Optional[bool] = None
    is_company: Optional[bool] = None
    company_name: Optional[str] = None
    street: Optional[str] = None
    street2: Optional[str] = None
    city: Optional[str] = None
    state_id: Optional[int] = None
    zip: Optional[str] = None
    country_id: Optional[int] = None
    trade_license_no: Optional[str] = None
    tax_identification_no: Optional[str] = None
    wht_number: Optional[str] = None
    status: Optional[str] = None
    property_account_receivable_id: Optional[int] = None
    property_account_payable_id: Optional[int] = None
    contact_type: Optional[str] = None
    contact_name: Optional[str] = None
    title: Optional[str] = None
    job_position: Optional[str] = None
    internal_notes: Optional[str] = None
    fax_no: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    tenant_id: Optional[int] = None

class SysPartner(SysPartnerBase):
    id: int
    created_by: Optional[int] = None
    updated_by: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(
        from_attributes=True,
        exclude_unset=False,
        exclude_none=False
    )

# SysPartnerBankAccount schemas
class SysPartnerBankAccountBase(BaseModel):
    partner_id: int
    bank_id: Optional[int] = None
    sequence: Optional[int] = 1
    acc_number: str
    acc_holder_name: Optional[str] = None
    active: Optional[bool] = True
    allow_out_payment: Optional[bool] = False
    aba_routing: Optional[str] = None

    # Custom validators to handle empty strings for integer fields
    @validator('partner_id', 'bank_id', 'sequence', pre=True)
    def validate_integer_fields(cls, v):
        if v == '' or v is None:
            return None
        if isinstance(v, str):
            try:
                return int(v)
            except ValueError:
                return None
        return v

class SysPartnerBankAccountCreate(SysPartnerBankAccountBase):
    pass

class SysPartnerBankAccountUpdate(BaseModel):
    bank_id: Optional[int] = None
    sequence: Optional[int] = None
    acc_number: Optional[str] = None
    acc_holder_name: Optional[str] = None
    active: Optional[bool] = None
    allow_out_payment: Optional[bool] = None
    aba_routing: Optional[str] = None

class SysPartnerBankAccount(SysPartnerBankAccountBase):
    id: int
    created_by: Optional[int] = None
    updated_by: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# SysPartnerContact schemas
class SysPartnerContactBase(BaseModel):
    partner_id: Optional[int] = None  # Made optional since it's set by backend
    contact_type: Optional[str] = 'contact'
    contact_name: Optional[str] = None
    title: Optional[str] = None
    job_position: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    street: Optional[str] = None
    street2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip: Optional[str] = None
    country: Optional[str] = None
    active: Optional[bool] = True
    is_primary: Optional[bool] = False

class SysPartnerContactCreate(SysPartnerContactBase):
    pass

class SysPartnerContactUpdate(BaseModel):
    contact_type: Optional[str] = None
    contact_name: Optional[str] = None
    title: Optional[str] = None
    job_position: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    street: Optional[str] = None
    street2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip: Optional[str] = None
    country: Optional[str] = None
    active: Optional[bool] = None
    is_primary: Optional[bool] = None

class SysPartnerContact(SysPartnerContactBase):
    id: int
    created_by: Optional[int] = None
    updated_by: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# Legacy ResPartner schemas (commented out)
# class ResPartnerBase(BaseModel):
#     name: Optional[str] = None
#     display_name: Optional[str] = None
#     email: Optional[str] = None
#     phone: Optional[str] = None
#     active: Optional[bool] = True
#     is_company: Optional[bool] = None
#     company_name: Optional[str] = None
#     street: Optional[str] = None
#     city: Optional[str] = None
#     zip: Optional[str] = None
#     # New fields for enhanced PartnerForm
#     mobile: Optional[str] = None
#     website: Optional[str] = None
#     street2: Optional[str] = None
#     country_id: Optional[int] = None
#     state_id: Optional[int] = None
#     trade_license_no: Optional[str] = None
#     tax_identification_no: Optional[str] = None
#     wht_number: Optional[str] = None
#     use_only_supplied_product: Optional[bool] = False
#     status: Optional[str] = None
#     approval_status: Optional[str] = None
#     property_account_receivable_id: Optional[int] = None
#     property_account_payable_id: Optional[int] = None

# class ResPartnerCreate(ResPartnerBase):
#     name: str

# class ResPartnerUpdate(ResPartnerBase):
#     pass

# class ResPartner(ResPartnerBase):
#     id: int
#     create_date: Optional[datetime] = None
#     write_date: Optional[datetime] = None

#     class Config:
#         from_attributes = True

# ResBank schemas
class ResBankBase(BaseModel):
    name: str
    street: Optional[str] = None
    street2: Optional[str] = None
    zip: Optional[str] = None
    city: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    bic: Optional[str] = None
    active: Optional[bool] = True
    state: Optional[int] = None
    country: Optional[int] = None

class ResBankCreate(ResBankBase):
    pass

class ResBankUpdate(ResBankBase):
    pass

class ResBank(ResBankBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None

    class Config:
        from_attributes = True

# AccountAccount schemas
class AccountAccountBase(BaseModel):
    name: str
    code: str
    account_type: str
    internal_group: Optional[str] = None
    note: Optional[str] = None
    deprecated: Optional[bool] = None
    include_initial_balance: Optional[bool] = None
    reconcile: Optional[bool] = None
    is_off_balance: Optional[bool] = None
    non_trade: Optional[bool] = None
    company_id: int

class AccountAccountCreate(AccountAccountBase):
    pass

class AccountAccountUpdate(AccountAccountBase):
    pass

class AccountAccount(AccountAccountBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None

    class Config:
        from_attributes = True

# Legacy ResPartnerBank schemas - commented out, using SysPartnerBankAccount instead
# class ResPartnerBankBase(BaseModel):
#     partner_id: int
#     bank_id: Optional[int] = None
#     sequence: Optional[int] = None
#     acc_number: str
#     acc_holder_name: Optional[str] = None
#     active: Optional[bool] = True
#     allow_out_payment: Optional[bool] = None
#     aba_routing: Optional[str] = None
# 
# class ResPartnerBankCreate(ResPartnerBankBase):
#     pass
# 
# class ResPartnerBankUpdate(ResPartnerBankBase):
#     pass
# 
# class ResPartnerBank(ResPartnerBankBase):
#     id: int
#     create_date: Optional[datetime] = None
#     write_date: Optional[datetime] = None
# 
#     class Config:
#         from_attributes = True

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
    tenant_id: Optional[int] = None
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
    # Tax fields
    tax_id: Optional[int] = None
    tax_amount: Optional[Decimal] = None
    tax_percentage: Optional[Decimal] = None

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
    team_id: Optional[int] = None  # Add team_id field
    state: Optional[str] = None
    amount_total: Optional[Decimal] = None
    study_title: Optional[str] = None
    company_id: int
    tenant_id: Optional[int] = None
    opportunity_id: Optional[int] = None

class SaleOrderCreate(SaleOrderBase):
    order_lines: Optional[List[SaleOrderLineCreate]] = None

class SaleOrderUpdate(SaleOrderBase):
    order_lines: Optional[List[SaleOrderLineUpdate]] = None

class SaleOrder(SaleOrderBase):
    id: int
    order_lines: Optional[List[SaleOrderLine]] = None
    partner_name: Optional[str] = None
    user_name: Optional[str] = None
    team_name: Optional[str] = None  # Add team name for display
    class Config:
        orm_mode = True

# CRM Analytics Dashboard Schemas
class CRMAnalyticsDashboardBase(BaseModel):
    # Executive Dashboard Metrics
    total_revenue: Optional[Decimal] = Decimal('0')
    total_pipeline: Optional[Decimal] = Decimal('0')  # Total pipeline for Executive Dashboard
    total_pipeline_value: Optional[Decimal] = Decimal('0')
    win_rate: Optional[Decimal] = Decimal('0')
    avg_deal_size: Optional[Decimal] = Decimal('0')
    sales_cycle_days: Optional[int] = 0
    lead_conversion_rate: Optional[Decimal] = Decimal('0')
    quota_attainment: Optional[Decimal] = Decimal('0')
    
    # Lead Metrics
    total_leads: Optional[int] = 0
    qualified_leads: Optional[int] = 0
    new_leads: Optional[int] = 0
    
    # Deal Metrics
    total_deals: Optional[int] = 0
    active_deals: Optional[int] = 0
    closed_deals: Optional[int] = 0
    deals_won: Optional[int] = 0
    deals_lost: Optional[int] = 0
    
    # Complex Data Structures
    pipeline_by_stage: Optional[Dict] = {}
    
    # Frontend Chart Data Fields
    revenue_trend: Optional[List] = []
    monthly_revenue_vs_previous_year: Optional[List] = []
    pipeline_distribution: Optional[List] = []
    revenue_by_lead_source: Optional[List] = []
    revenue_by_industry: Optional[List] = []
    average_deal_size_trend: Optional[List] = []
    team_performance_summary: Optional[List] = []
    
    # Sales Dashboard Specific Data
    kpi_data: Optional[Dict] = {}
    time_series_data: Optional[List] = []
    pipeline_data: Optional[List] = []
    sales_team_data: Optional[List] = []
    
    # Marketing Dashboard Specific Data
    leads_by_source: Optional[List] = []
    leads_by_industry: Optional[List] = []
    
    sales_team_performance: Optional[Dict] = {}
    lead_source_data: Optional[List] = []
    industry_data: Optional[Dict] = {}
    geographic_data: Optional[Dict] = {}
    activities_by_type: Optional[Dict] = {}
    sales_activity_data: Optional[List] = []
    top_deals: Optional[List] = []
    recent_activities: Optional[List] = []
    
    # Time Series Data
    revenue_trend_12_months: Optional[List] = []
    pipeline_trend_12_months: Optional[List] = []
    lead_generation_trend_12_months: Optional[List] = []
    lead_generation_trend: Optional[List] = []  # Lead generation trend with cost data
    monthly_revenue_comparison: Optional[List] = []
    

    
    # Marketing Metrics
    marketing_roi: Optional[Decimal] = Decimal('0')
    cost_per_lead: Optional[Decimal] = Decimal('0')
    email_open_rate: Optional[Decimal] = Decimal('0')
    click_through_rate: Optional[Decimal] = Decimal('0')
    website_traffic: Optional[int] = 0
    campaign_performance: Optional[List] = []
    website_analytics: Optional[List] = []
    customer_satisfaction: Optional[Dict] = {}
    
    # Forecast and Predictions
    forecasted_revenue_next_month: Optional[Decimal] = Decimal('0')
    forecast_accuracy: Optional[Decimal] = Decimal('0')
    pipeline_velocity: Optional[Decimal] = Decimal('0')
    
    # Previous Month Data for Trend Calculations
    previous_month_pipeline: Optional[Decimal] = Decimal('0')  # Previous month pipeline for trend calculation
    previous_month_revenue: Optional[Decimal] = Decimal('0')  # Previous month revenue for trend calculation
    
    # Data Period
    data_period_start: Optional[date] = None
    data_period_end: Optional[date] = None
    
    # Status and Metadata
    is_current: Optional[bool] = True
    calculation_status: Optional[str] = 'completed'
    
    # Tenant and Module Info
    tenant_id: Optional[int] = None
    module_id: Optional[int] = None
    created_by: Optional[int] = None
    last_updated_by: Optional[int] = None

    class Config:
        from_attributes = True
        json_encoders = {
            Decimal: lambda v: float(v),
            date: lambda v: v.isoformat() if v else None
        }

class CRMAnalyticsDashboardCreate(CRMAnalyticsDashboardBase):
    pass

class CRMAnalyticsDashboardUpdate(CRMAnalyticsDashboardBase):
    pass

class CRMAnalyticsDashboardRead(CRMAnalyticsDashboardBase):
    id: int
    calculation_date: datetime
    last_updated: datetime

    class Config:
        from_attributes = True
        json_encoders = {
            Decimal: lambda v: float(v),
            date: lambda v: v.isoformat() if v else None,
            datetime: lambda v: v.isoformat() if v else None
        }

# Dashboard Data Response Schemas
class DashboardKPIData(BaseModel):
    total_revenue: float
    total_pipeline: float
    win_rate: float
    avg_deal_size: float
    sales_cycle: int
    lead_conversion: float
    quota_attainment: float
    new_leads: int
    qualified_leads: int
    closed_deals: int
    active_deals: int

class DashboardTimeSeriesData(BaseModel):
    month: str
    leads: int
    opportunities: int
    revenue: float
    closed_deals: int
    avg_deal_size: float
    conversion_rate: float
    sales_cycle: int

class DashboardSalesTeamData(BaseModel):
    id: int
    name: str
    email: str
    avatar: str
    quota: float
    achieved: float
    deals: int
    win_rate: float
    avg_deal_size: float
    sales_cycle: int
    activities: Dict[str, int]

class DashboardPipelineData(BaseModel):
    stage: str
    count: int
    value: float
    color: str
    conversion_rate: float
    avg_deal_size: float

class DashboardLeadSourceData(BaseModel):
    source: str
    leads: int
    opportunities: int
    revenue: float
    conversion_rate: float
    cost_per_lead: float
    color: str

class DashboardIndustryData(BaseModel):
    industry: str
    deals: int
    revenue: float
    avg_deal_size: float
    win_rate: float
    color: str

class DashboardTopDealData(BaseModel):
    id: int
    title: str
    value: float
    stage: str
    probability: int
    expected_close: str
    owner: str
    company: str

class DashboardRecentActivityData(BaseModel):
    id: int
    type: str
    title: str
    description: str
    user: str
    date: str
    status: str

class DashboardSalesActivityData(BaseModel):
    day: str
    calls: int
    emails: int
    meetings: int

class DashboardGeographicData(BaseModel):
    region: str
    revenue: float
    deals: int
    color: str

class DashboardCustomerSatisfactionData(BaseModel):
    rating: int
    count: int
    percentage: float

class DashboardMonthlyRevenueData(BaseModel):
    month: str
    current: float
    previous: float

class DashboardCampaignData(BaseModel):
    name: str
    leads: int
    qualified: int
    revenue: float
    cost: float
    roi: float
    status: str

class DashboardWebsiteAnalyticsData(BaseModel):
    source: str
    visitors: int
    leads: int
    conversion: float

class DashboardResponse(BaseModel):
    kpi_data: DashboardKPIData
    time_series_data: List[DashboardTimeSeriesData]
    sales_team_data: List[DashboardSalesTeamData]
    pipeline_data: List[DashboardPipelineData]
    lead_source_data: List[DashboardLeadSourceData]
    industry_data: List[DashboardIndustryData]
    top_deals: List[DashboardTopDealData]
    recent_activities: List[DashboardRecentActivityData]
    sales_activity_data: List[DashboardSalesActivityData]
    geographic_data: List[DashboardGeographicData]
    customer_satisfaction: List[DashboardCustomerSatisfactionData]
    monthly_revenue: List[DashboardMonthlyRevenueData]
    campaign_performance: List[DashboardCampaignData]
    website_analytics: List[DashboardWebsiteAnalyticsData]

# CrmTeamMember schemas
class CrmTeamMemberBase(BaseModel):
    team_id: int
    user_id: int
    company_id: Optional[int] = None
    active: Optional[bool] = True
    skip_auto_assignment: Optional[bool] = False
    leads_count: Optional[int] = 0
    max_leads: Optional[int] = 30
    domain_rules: Optional[str] = "[]"  # JSON string for domain filters

class CrmTeamMemberCreate(CrmTeamMemberBase):
    pass

class CrmTeamMemberUpdate(BaseModel):
    user_id: Optional[int] = None
    company_id: Optional[int] = None
    active: Optional[bool] = None
    skip_auto_assignment: Optional[bool] = None
    leads_count: Optional[int] = None
    max_leads: Optional[int] = None
    domain_rules: Optional[str] = None

class CrmTeamMember(CrmTeamMemberBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    team_name: Optional[str] = None
    company_name: Optional[str] = None

    class Config:
        from_attributes = True

class AccountTaxBase(BaseModel):
    # company_id: int  # Not available in actual model
    sequence: int
    # tax_group_id: int  # Not available in actual model
    # country_id: int  # Not available in actual model
    name: str
    type_tax_use: str
    tax_scope: Optional[str] = None
    amount_type: str
    description: Optional[str] = None
    tax_exigibility: Optional[str] = None
    amount: Decimal
    active: Optional[bool] = True
    price_include: Optional[bool] = None
    include_base_amount: Optional[bool] = None
    is_base_affected: Optional[bool] = None
    analytic: Optional[bool] = None
    real_amount: Optional[float] = None

class AccountTaxCreate(AccountTaxBase):
    pass

class AccountTaxUpdate(BaseModel):
    # company_id: Optional[int] = None  # Not available in actual model
    sequence: Optional[int] = None
    # tax_group_id: Optional[int] = None  # Not available in actual model
    # country_id: Optional[int] = None  # Not available in actual model
    name: Optional[str] = None
    type_tax_use: Optional[str] = None
    tax_scope: Optional[str] = None
    amount_type: Optional[str] = None
    description: Optional[str] = None
    tax_exigibility: Optional[str] = None
    amount: Optional[Decimal] = None
    active: Optional[bool] = None
    price_include: Optional[bool] = None
    include_base_amount: Optional[bool] = None
    is_base_affected: Optional[bool] = None
    analytic: Optional[bool] = None
    real_amount: Optional[float] = None

class AccountTax(AccountTaxBase):
    id: int
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None
    cash_basis_transition_account_id: Optional[int] = None
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
