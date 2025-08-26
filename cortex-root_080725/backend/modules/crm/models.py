from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Numeric, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.database import Base
from backend.shared_models import User, Tenant, ProductTemplate, UomUom
from sqlalchemy.dialects.postgresql import JSONB

class ResPartner(Base):
    __tablename__ = "res_partner"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=True)
    display_name = Column(String, nullable=True)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    active = Column(Boolean, default=True)
    is_company = Column(Boolean, nullable=True)
    company_name = Column(String, nullable=True)
    street = Column(String, nullable=True)
    city = Column(String, nullable=True)
    zip = Column(String, nullable=True)
    create_date = Column(DateTime, nullable=True)
    write_date = Column(DateTime, nullable=True)

    def __repr__(self):
        return f"<ResPartner {self.name}>"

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
    stage_id = Column(Integer, nullable=True)
    color = Column(Integer, nullable=True)
    recurring_plan = Column(Integer, nullable=True)
    partner_id = Column(Integer, nullable=True)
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

class CrmTeam(Base):
    __tablename__ = 'crm_team'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(JSONB, nullable=False)  # JSONB for multi-language support

class UtmCampaign(Base):
    __tablename__ = 'utm_campaign'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)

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
    partner_id = Column(Integer, ForeignKey("res_partner.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    state = Column(String, nullable=True)
    amount_total = Column(Numeric, nullable=True)
    study_title = Column(String, nullable=True)

    # Relationship to order lines
    order_lines = relationship("SaleOrderLine", back_populates="order", cascade="all, delete-orphan")
    
    # Relationships to related models
    partner = relationship("ResPartner", foreign_keys=[partner_id])
    user = relationship("User", foreign_keys=[user_id])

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

    # Relationships
    order = relationship("SaleOrder", back_populates="order_lines")
    product = relationship("ProductTemplate", foreign_keys=[product_id])
    uom = relationship("UomUom", foreign_keys=[product_uom])

    def __repr__(self):
        return f"<SaleOrderLine {self.name} (Product {self.product_id})>"
