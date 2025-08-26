from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Numeric, DateTime, Text, DECIMAL, JSON, Date, TIMESTAMP
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.database import Base
from backend.shared_models import User, Tenant, ProductTemplate, UomUom, AccountTax
from sqlalchemy.dialects.postgresql import JSONB

# New SysPartner models to replace ResPartner
class SysPartner(Base):
    __tablename__ = "sys_partners"

    id = Column(Integer, primary_key=True, index=True)
    
    # Basic Information
    name = Column(String(255), nullable=False)
    display_name = Column(String(255), nullable=True)
    email = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=True)
    mobile = Column(String(50), nullable=True)
    website = Column(String(255), nullable=True)
    
    # Company Information
    is_company = Column(Boolean, default=False)
    company_name = Column(String(255), nullable=True)
    trade_license_no = Column(String(100), nullable=True)
    tax_identification_no = Column(String(100), nullable=True)
    wht_number = Column(String(100), nullable=True)
    
    # Address Information
    street = Column(String(255), nullable=True)
    street2 = Column(String(255), nullable=True)
    city = Column(String(100), nullable=True)
    state_id = Column(Integer, nullable=True)
    zip = Column(String(20), nullable=True)
    country_id = Column(Integer, nullable=True)
    
    # Status
    active = Column(Boolean, default=True)
    status = Column(String(50), default='active')
    
    # Accounting Integration
    property_account_receivable_id = Column(Integer, nullable=True)
    property_account_payable_id = Column(Integer, nullable=True)
    
    # Contact Information (for backward compatibility)
    contact_type = Column(String(50), default='contact')
    contact_name = Column(String(255), nullable=True)
    title = Column(String(100), nullable=True)
    job_position = Column(String(255), nullable=True)
    internal_notes = Column(Text, nullable=True)
    fax_no = Column(String(50), nullable=True)
    
    # Legacy fields for backward compatibility
    state = Column(String(100), nullable=True)
    country = Column(String(100), nullable=True)
    
    # Tenant Information
    tenant_id = Column(Integer, ForeignKey("sys_tenants.id"), nullable=True)
    
    # Audit Fields
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at = Column(TIMESTAMP(timezone=True), onupdate=func.now())
    
    # Relationships
    tenant = relationship("Tenant", foreign_keys=[tenant_id])
    bank_accounts = relationship("SysPartnerBankAccount", back_populates="partner", cascade="all, delete-orphan")
    contacts = relationship("SysPartnerContact", back_populates="partner", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<SysPartner {self.name}>"

class SysPartnerBankAccount(Base):
    __tablename__ = "sys_partner_bank_accounts"

    id = Column(Integer, primary_key=True, index=True)
    partner_id = Column(Integer, ForeignKey("sys_partners.id"), nullable=False)
    bank_id = Column(Integer, nullable=True)
    sequence = Column(Integer, default=1)
    acc_number = Column(String(100), nullable=False)
    acc_holder_name = Column(String(255), nullable=True)
    active = Column(Boolean, default=True)
    allow_out_payment = Column(Boolean, default=False)
    aba_routing = Column(String(50), nullable=True)
    
    # Audit Fields
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at = Column(TIMESTAMP(timezone=True), onupdate=func.now())
    
    # Relationships
    partner = relationship("SysPartner", back_populates="bank_accounts")

    def __repr__(self):
        return f"<SysPartnerBankAccount {self.acc_number}>"

class SysPartnerContact(Base):
    __tablename__ = "sys_partner_contacts"

    id = Column(Integer, primary_key=True, index=True)
    partner_id = Column(Integer, ForeignKey("sys_partners.id"), nullable=False)
    contact_type = Column(String(50), default='contact')
    contact_name = Column(String(255), nullable=True)
    title = Column(String(100), nullable=True)
    job_position = Column(String(255), nullable=True)
    email = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=True)
    mobile = Column(String(50), nullable=True)
    
    # Address fields for address-type contacts
    street = Column(String(255), nullable=True)
    street2 = Column(String(255), nullable=True)
    city = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    zip = Column(String(20), nullable=True)
    country = Column(String(100), nullable=True)
    
    # Status
    active = Column(Boolean, default=True)
    is_primary = Column(Boolean, default=False)
    
    # Audit Fields
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at = Column(TIMESTAMP(timezone=True), onupdate=func.now())
    
    # Relationships
    partner = relationship("SysPartner", back_populates="contacts")

    def __repr__(self):
        return f"<SysPartnerContact {self.contact_name}>"

class CrmStage(Base):
    __tablename__ = "crm_stage"

    id = Column(Integer, primary_key=True, index=True)
    sequence = Column(Integer, nullable=True)
    team_id = Column(Integer, ForeignKey("crm_team.id"), nullable=True)
    create_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    write_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    name = Column(JSONB, nullable=False)  # JSONB for multi-language support
    requirements = Column(Text, nullable=True)
    is_won = Column(Boolean, nullable=True)
    fold = Column(Boolean, nullable=True)
    create_date = Column(DateTime, nullable=True)
    write_date = Column(DateTime, nullable=True)

    # Relationships
    team = relationship("CrmTeam", foreign_keys=[team_id])
    create_user = relationship("User", foreign_keys=[create_uid])
    write_user = relationship("User", foreign_keys=[write_uid])

    def __repr__(self):
        return f"<CrmStage {self.name}>"

class OperatingUnit(Base):
    __tablename__ = "operating_unit"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("sys_tenants.id"), nullable=False)
    # partner_id = Column(Integer, ForeignKey("sys_partners.id"))
    create_uid = Column(Integer, ForeignKey("sys_users.id"))
    write_uid = Column(Integer, ForeignKey("sys_users.id"))
    name = Column(String, nullable=False)
    code = Column(String, nullable=False)
    active = Column(Boolean, default=True)
    create_date = Column(DateTime(timezone=True), server_default=func.now())
    write_date = Column(DateTime(timezone=True), onupdate=func.now())
    parent_unit = Column(Integer, ForeignKey("operating_unit.id"))
    child_unit_count = Column(Integer, default=0)
    sol_id = Column(String)
    old_code = Column(String)
    district = Column(String)
    branch_grade = Column(String)
    region = Column(String)
    work_unit_type = Column(String)
    hardship_allowance = Column(Numeric(10, 2))
    report_header = Column(JSONB)
    report_footer = Column(JSONB)
    operating_unit_details = Column(JSONB)

    # Relationships using shared models
    company = relationship(Tenant, foreign_keys=[company_id])
    create_user = relationship(User, foreign_keys=[create_uid])
    write_user = relationship(User, foreign_keys=[write_uid])
    parent = relationship("OperatingUnit", remote_side=[id], backref="children")

    def __repr__(self):
        return f"<OperatingUnit {self.name}>"

class CrmLead(Base):
    __tablename__ = "crm_lead"

    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, nullable=True)
    source_id = Column(Integer, nullable=True)
    medium_id = Column(Integer, nullable=True)
    message_main_attachment_id = Column(Integer, nullable=True)
    message_bounce = Column(Integer, nullable=True)
    user_id = Column(Integer, nullable=True)
    team_id = Column(Integer, nullable=True)
    company_id = Column(Integer, nullable=True)
    tenant_id = Column(Integer, ForeignKey("sys_tenants.id"), nullable=True)
    stage_id = Column(Integer, ForeignKey("crm_stage.id"), nullable=True)
    color = Column(Integer, nullable=True)
    recurring_plan = Column(Integer, nullable=True)
    partner_id = Column(Integer, ForeignKey("sys_partners.id"), nullable=True)
    title = Column(Integer, nullable=True)
    lang_id = Column(Integer, nullable=True)
    state_id = Column(Integer, nullable=True)
    country_id = Column(Integer, nullable=True)
    lost_reason_id = Column(Integer, nullable=True)
    create_uid = Column(Integer, nullable=True)
    write_uid = Column(Integer, nullable=True)
    phone_sanitized = Column(String, nullable=True)
    email_normalized = Column(String, nullable=True)
    email_cc = Column(String, nullable=True)
    name = Column(String, nullable=False)
    referred = Column(String, nullable=True)
    type = Column(String, nullable=False)
    priority = Column(String, nullable=True)
    contact_name = Column(String, nullable=True)
    partner_name = Column(String, nullable=True)
    function = Column(String, nullable=True)
    email_from = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    mobile = Column(String, nullable=True)
    phone_state = Column(String, nullable=True)
    email_state = Column(String, nullable=True)
    website = Column(String, nullable=True)
    street = Column(String, nullable=True)
    street2 = Column(String, nullable=True)
    zip = Column(String, nullable=True)
    city = Column(String, nullable=True)
    date_deadline = Column(DateTime, nullable=True)
    lead_properties = Column(JSONB, nullable=True)
    description = Column(String, nullable=True)
    expected_revenue = Column(Numeric, nullable=True)
    prorated_revenue = Column(Numeric, nullable=True)
    recurring_revenue = Column(Numeric, nullable=True)
    recurring_revenue_monthly = Column(Numeric, nullable=True)
    recurring_revenue_monthly_prorated = Column(Numeric, nullable=True)
    active = Column(Boolean, nullable=True)
    date_closed = Column(DateTime, nullable=True)
    date_action_last = Column(DateTime, nullable=True)
    date_open = Column(DateTime, nullable=True)
    date_last_stage_update = Column(DateTime, nullable=True)
    date_conversion = Column(DateTime, nullable=True)
    create_date = Column(DateTime, nullable=True)
    write_date = Column(DateTime, nullable=True)
    day_open = Column(Numeric, nullable=True)
    day_close = Column(Numeric, nullable=True)
    probability = Column(Numeric, nullable=True)
    automated_probability = Column(Numeric, nullable=True)
    reveal_id = Column(String, nullable=True)
    project_count = Column(Integer, nullable=True)
    iap_enrich_done = Column(Boolean, nullable=True)
    industry = Column(String, nullable=True)
    source = Column(Text, nullable=True)

    # Relationships
    tenant = relationship("Tenant", foreign_keys=[tenant_id])
    stage = relationship("CrmStage", foreign_keys=[stage_id])
    partner = relationship("SysPartner", foreign_keys=[partner_id])

class CrmTeam(Base):
    __tablename__ = 'crm_team'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(JSONB, nullable=False)  # JSONB for multi-language support
    team_lead_id = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    company_id = Column(Integer, ForeignKey("sys_tenants.id"), nullable=True)
    active = Column(Boolean, default=True)
    create_date = Column(DateTime(timezone=True), server_default=func.now())
    write_date = Column(DateTime(timezone=True), onupdate=func.now())
    create_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    write_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    
    # Module configuration fields
    handle_quotations = Column(Boolean, default=True)
    handle_pipeline = Column(Boolean, default=True)
    handle_leads = Column(Boolean, default=True)
    
    # Assignment rules fields
    assignment_domain = Column(String, default='Match all records')
    assigned_leads_count = Column(Integer, default=0)
    total_leads_count = Column(Integer, default=0)
    skip_auto_assignment = Column(Boolean, default=False)
    
    # Relationships
    team_lead = relationship("User", foreign_keys=[team_lead_id])
    company = relationship("Tenant", foreign_keys=[company_id])
    create_user = relationship("User", foreign_keys=[create_uid])
    write_user = relationship("User", foreign_keys=[write_uid])
    members = relationship("CrmTeamMember", back_populates="team", cascade="all, delete-orphan")

class CrmTeamMember(Base):
    __tablename__ = 'crm_team_members'
    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey("crm_team.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("sys_users.id"), nullable=False)
    company_id = Column(Integer, ForeignKey("sys_tenants.id"), nullable=False)
    active = Column(Boolean, default=True)
    skip_auto_assignment = Column(Boolean, default=False)
    leads_count = Column(Integer, default=0)
    max_leads = Column(Integer, default=30)
    domain_rules = Column(Text, default="[]")  # JSON string for domain filters
    create_date = Column(DateTime(timezone=True), server_default=func.now())
    write_date = Column(DateTime(timezone=True), onupdate=func.now())
    create_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    write_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    
    # Relationships
    team = relationship("CrmTeam", back_populates="members")
    user = relationship("User", foreign_keys=[user_id])
    company = relationship("Tenant", foreign_keys=[company_id])
    create_user = relationship("User", foreign_keys=[create_uid])
    write_user = relationship("User", foreign_keys=[write_uid])

class UtmMedium(Base):
    __tablename__ = 'utm_medium'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)

class UtmSource(Base):
    __tablename__ = 'utm_source'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)

class SaleOrder(Base):
    __tablename__ = "sale_order"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=True)
    date_order = Column(DateTime, nullable=True)
    partner_id = Column(Integer, ForeignKey("sys_partners.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    team_id = Column(Integer, ForeignKey("crm_team.id"), nullable=True)  # Add team_id field
    company_id = Column(Integer, nullable=False)
    tenant_id = Column(Integer, ForeignKey("sys_tenants.id"), nullable=True)
    opportunity_id = Column(Integer, nullable=True)
    state = Column(String, nullable=True)
    amount_total = Column(Numeric, nullable=True)
    study_title = Column(String, nullable=True)

    # Relationship to order lines
    order_lines = relationship("SaleOrderLine", back_populates="order", cascade="all, delete-orphan")
    
    # Relationships to related models
    partner = relationship("SysPartner", foreign_keys=[partner_id])
    user = relationship("User", foreign_keys=[user_id])
    team = relationship("CrmTeam", foreign_keys=[team_id])  # Add team relationship
    tenant = relationship("Tenant", foreign_keys=[tenant_id])

    def __repr__(self):
        return f"<SaleOrder {self.name}>"

class SaleOrderLine(Base):
    __tablename__ = "sale_order_line"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("sale_order.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("product_template.id"), nullable=True)
    name = Column(String, nullable=True)  # Description
    product_uom_qty = Column(Numeric, nullable=True)
    product_uom = Column(Integer, ForeignKey("uom_uom.id"), nullable=True)
    price_unit = Column(Numeric, nullable=True)
    price_subtotal = Column(Numeric, nullable=True)
    price_total = Column(Numeric, nullable=True)
    
    # Tax fields
    tax_id = Column(Integer, nullable=True)  # Reference to tax table
    tax_amount = Column(Numeric, nullable=True)  # Tax amount
    tax_percentage = Column(Numeric, nullable=True)  # Tax percentage

    # Relationships
    order = relationship("SaleOrder", back_populates="order_lines")
    product = relationship("ProductTemplate", foreign_keys=[product_id])
    uom = relationship("UomUom", foreign_keys=[product_uom])

    def __repr__(self):
        return f"<SaleOrderLine {self.name} (Product {self.product_id})>"

class CRMAnalytics(Base):
    __tablename__ = "crm_analytics_dashboard"

    id = Column(Integer, primary_key=True, index=True)
    
    # Executive Dashboard Metrics
    total_revenue = Column(DECIMAL(15, 2), default=0)
    total_pipeline = Column(DECIMAL(15, 2), default=0)  # Total pipeline value for Executive Dashboard
    total_pipeline_value = Column(DECIMAL(15, 2), default=0)
    win_rate = Column(DECIMAL(5, 2), default=0)
    avg_deal_size = Column(DECIMAL(10, 2), default=0)
    sales_cycle_days = Column(Integer, default=0)
    lead_conversion_rate = Column(DECIMAL(5, 2), default=0)
    quota_attainment = Column(DECIMAL(5, 2), default=0)
    
    # Lead Metrics
    total_leads = Column(Integer, default=0)
    qualified_leads = Column(Integer, default=0)
    new_leads = Column(Integer, default=0)
    
    # Deal Metrics
    total_deals = Column(Integer, default=0)
    active_deals = Column(Integer, default=0)
    closed_deals = Column(Integer, default=0)
    deals_won = Column(Integer, default=0)
    deals_lost = Column(Integer, default=0)
    
    # Pipeline Stage Metrics (JSONB for flexible stage data)
    pipeline_by_stage = Column(JSON, default={})  # {stage_name: {count, value, conversion_rate}}
    
    # Frontend Chart Data Fields
    revenue_trend = Column(JSON, default=[])  # Monthly revenue trend for charts
    monthly_revenue_vs_previous_year = Column(JSON, default=[])  # Current vs previous year comparison
    pipeline_distribution = Column(JSON, default=[])  # Pipeline distribution for pie charts
    revenue_by_lead_source = Column(JSON, default=[])  # Revenue by lead source for bar charts
    revenue_by_industry = Column(JSON, default=[])  # Revenue by industry for bar charts
    average_deal_size_trend = Column(JSON, default=[])  # Average deal size trend
    team_performance_summary = Column(JSON, default=[])  # Team performance summary for cards
    
    # Sales Dashboard Specific Data
    kpi_data = Column(JSON, default={})  # KPI metrics object
    time_series_data = Column(JSON, default=[])  # Time series data with sales cycle
    pipeline_data = Column(JSON, default=[])  # Pipeline data with colors and metrics
    sales_team_data = Column(JSON, default=[])  # Sales team data with activities
    
    # Marketing Dashboard Specific Data
    leads_by_source = Column(JSON, default=[])  # Leads by source for pie charts
    leads_by_industry = Column(JSON, default=[])  # Leads by industry for bar charts
    
    # Sales Team Performance
    total_sales_reps = Column(Integer, default=0)
    active_sales_reps = Column(Integer, default=0)
    sales_team_performance = Column(JSON, default={})  # {rep_id: {name, quota, achieved, attainment, deals, win_rate}}
    
    # Lead Source Performance
    lead_source_data = Column(JSON, default={})  # {source: {leads, opportunities, revenue, conversion_rate, cost_per_lead}}
    
    # Industry Performance
    industry_data = Column(JSON, default={})  # {industry: {deals, revenue, avg_deal_size, win_rate}}
    
    # Geographic Performance
    geographic_data = Column(JSON, default={})  # {region: {revenue, deals}}
    
    # Activity Metrics
    total_activities = Column(Integer, default=0)
    activities_by_type = Column(JSON, default={})  # {calls, emails, meetings, tasks}
    sales_activity_data = Column(JSON, default={})  # Daily activity breakdown
    
    # Top Deals
    top_deals = Column(JSON, default=[])  # Array of top deals with details
    
    # Recent Activities
    recent_activities = Column(JSON, default=[])  # Array of recent activities
    
    # Time Series Data
    revenue_trend_12_months = Column(JSON, default=[])  # Monthly revenue for last 12 months
    pipeline_trend_12_months = Column(JSON, default=[])  # Monthly pipeline for last 12 months
    lead_generation_trend_12_months = Column(JSON, default=[])  # Monthly leads for last 12 months
    lead_generation_trend = Column(JSON, default=[])  # Lead generation trend with cost data
    monthly_revenue_comparison = Column(JSON, default=[])  # Current vs previous year monthly
    
    # Marketing Metrics
    marketing_roi = Column(DECIMAL(5, 2), default=0)
    cost_per_lead = Column(DECIMAL(8, 2), default=0)
    email_open_rate = Column(DECIMAL(5, 2), default=0)
    click_through_rate = Column(DECIMAL(5, 2), default=0)
    website_traffic = Column(Integer, default=0)
    
    # Campaign Performance
    campaign_performance = Column(JSON, default=[])  # Array of campaign data
    
    # Website Analytics
    website_analytics = Column(JSON, default={})  # Traffic sources and conversion rates
    
    # Customer Satisfaction
    customer_satisfaction = Column(JSON, default={})  # Rating distribution
    
    # Forecast and Predictions
    forecasted_revenue_next_month = Column(DECIMAL(15, 2), default=0)
    forecast_accuracy = Column(DECIMAL(5, 2), default=0)
    pipeline_velocity = Column(DECIMAL(8, 2), default=0)
    
    # Previous Month Data for Trend Calculations
    previous_month_pipeline = Column(DECIMAL(15, 2), default=0)  # Previous month pipeline for trend calculation
    previous_month_revenue = Column(DECIMAL(15, 2), default=0)  # Previous month revenue for trend calculation
    
    # Data Period
    data_period_start = Column(Date)
    data_period_end = Column(Date)
    calculation_date = Column(TIMESTAMP, server_default=func.now())
    
    # Status and Metadata
    is_current = Column(Boolean, default=True)  # Latest analytics data
    calculation_status = Column(String(20), default='completed')  # processing, completed, error
    last_updated = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    
    # Tenant and Module Info
    tenant_id = Column(Integer, ForeignKey("sys_tenants.id"))
    module_id = Column(Integer, ForeignKey("sys_modules.id"))
    created_by = Column(Integer)
    last_updated_by = Column(Integer)

class ResBank(Base):
    __tablename__ = "res_bank"

    id = Column(Integer, primary_key=True, index=True)
    state = Column(Integer, ForeignKey("res_states.id"), nullable=True)
    country = Column(Integer, ForeignKey("res_country.id"), nullable=True)
    create_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    write_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    name = Column(String, nullable=False)
    street = Column(String, nullable=True)
    street2 = Column(String, nullable=True)
    zip = Column(String, nullable=True)
    city = Column(String, nullable=True)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    bic = Column(String, nullable=True)
    active = Column(Boolean, nullable=True)
    create_date = Column(DateTime, nullable=True)
    write_date = Column(DateTime, nullable=True)

    # Relationships
    bank_state = relationship("ResState", foreign_keys=[state])
    bank_country = relationship("ResCountry", foreign_keys=[country])
    create_user = relationship("User", foreign_keys=[create_uid])
    write_user = relationship("User", foreign_keys=[write_uid])

    def __repr__(self):
        return f"<ResBank {self.name}>"

class AccountAccount(Base):
    __tablename__ = "account_account"

    id = Column(Integer, primary_key=True, index=True)
    message_main_attachment_id = Column(Integer, nullable=True)
    currency_id = Column(Integer, nullable=True)
    company_id = Column(Integer, ForeignKey("sys_tenants.id"), nullable=False)
    group_id = Column(Integer, nullable=True)
    root_id = Column(Integer, nullable=True)
    create_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    write_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    name = Column(String, nullable=False)
    code = Column(String(64), nullable=False)
    account_type = Column(String, nullable=False)
    internal_group = Column(String, nullable=True)
    note = Column(Text, nullable=True)
    deprecated = Column(Boolean, nullable=True)
    include_initial_balance = Column(Boolean, nullable=True)
    reconcile = Column(Boolean, nullable=True)
    is_off_balance = Column(Boolean, nullable=True)
    non_trade = Column(Boolean, nullable=True)
    create_date = Column(DateTime, nullable=True)
    write_date = Column(DateTime, nullable=True)
    asset_profile_id = Column(Integer, nullable=True)
    cash_flow_type = Column(Integer, nullable=True)
    initiated_by = Column(Integer, nullable=True)
    approval_status = Column(String, nullable=True)
    apprvd_by = Column(String, nullable=True)

    # Relationships
    company = relationship("Tenant", foreign_keys=[company_id])
    create_user = relationship("User", foreign_keys=[create_uid])
    write_user = relationship("User", foreign_keys=[write_uid])

    def __repr__(self):
        return f"<AccountAccount {self.name}>"



# Legacy ResPartnerBank model - commented out, using SysPartnerBankAccount instead
# class ResPartnerBank(Base):
#     __tablename__ = "res_partner_bank"
# 
#     id = Column(Integer, primary_key=True, index=True)
#     partner_id = Column(Integer, ForeignKey("res_partner.id"), nullable=False)
#     bank_id = Column(Integer, ForeignKey("res_bank.id"), nullable=True)
#     sequence = Column(Integer, nullable=True)
#     currency_id = Column(Integer, nullable=True)
#     company_id = Column(Integer, ForeignKey("sys_tenants.id"), nullable=True)
#     create_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
#     write_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
#     acc_number = Column(String, nullable=False)
#     sanitized_acc_number = Column(String, nullable=True)
#     acc_holder_name = Column(String, nullable=True)
#     active = Column(Boolean, nullable=True)
#     allow_out_payment = Column(Boolean, nullable=True)
#     create_date = Column(DateTime, nullable=True)
#     write_date = Column(DateTime, nullable=True)
#     message_main_attachment_id = Column(Integer, nullable=True)
#     aba_routing = Column(String, nullable=True)
# 
#     # Relationships
#     partner = relationship("ResPartner", back_populates="bank_accounts")
#     bank = relationship("ResBank", foreign_keys=[bank_id])
#     company = relationship("Tenant", foreign_keys=[company_id])
#     create_user = relationship("User", foreign_keys=[create_uid])
#     write_user = relationship("User", foreign_keys=[write_uid])
# 
#     def __repr__(self):
#         return f"<ResPartnerBank {self.acc_number}>"
