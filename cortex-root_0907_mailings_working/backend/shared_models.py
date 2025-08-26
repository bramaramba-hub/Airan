from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Text, TIMESTAMP, JSON, DateTime, Numeric, Float
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import JSONB
from backend.database import Base
from backend.utils.password import get_password_hash, verify_password
from pydantic import BaseModel

class Tenant(Base):
    __tablename__ = "sys_tenants"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    code = Column(String(50), unique=True, nullable=False)
    database_name = Column(String(100), nullable=False)
    subscription_type = Column(String(50))
    is_active = Column(Boolean, default=True)
    color_dark = Column(String(7), default='#00401F')
    color_light = Column(String(7), default='#F5FAF5')
    login_screen_background_file = Column(String(255))
    icon_file = Column(String(255))
    create_date = Column(TIMESTAMP, server_default=func.now())
    last_update_date = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer)
    last_updated_by = Column(Integer)

    users = relationship("User", back_populates="tenant")
    subscriptions = relationship("Subscription", back_populates="tenant")
    tenant_access = relationship("TenantAccess", back_populates="tenant")

class Module(Base):
    __tablename__ = "sys_modules"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    code = Column(String(50), unique=True, nullable=False)
    description = Column(Text)
    is_active = Column(Boolean, default=True)
    create_date = Column(TIMESTAMP, server_default=func.now())
    last_update_date = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer)
    last_updated_by = Column(Integer)

    menu_items = relationship("MenuItem", back_populates="module")
    roles = relationship("Role", back_populates="module")
    user_roles = relationship("UserRole", back_populates="module")
    tenant_access = relationship("TenantAccess", back_populates="module")

class User(Base):
    __tablename__ = "sys_users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    tenant_id = Column(Integer, ForeignKey("sys_tenants.id"))
    preferred_language = Column(String(10), default='en')
    is_active = Column(Boolean, default=True)
    create_date = Column(TIMESTAMP, server_default=func.now())
    last_update_date = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer)
    last_updated_by = Column(Integer)
    force_password_change = Column(Boolean, nullable=False, default=True)
    is_superuser = Column(Boolean, default=False)

    tenant = relationship("Tenant", back_populates="users")
    user_roles = relationship("UserRole", back_populates="user")

    def set_password(self, password: str):
        self.password_hash = get_password_hash(password)

    def verify_password(self, password: str) -> bool:
        return verify_password(password, self.password_hash)

    @property
    def name(self):
        return self.username

class EmailTemplate(Base):
    __tablename__ = "sys_email_templates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    subject = Column(String(500), nullable=False)
    description = Column(Text)
    
    # Template structure
    header_content = Column(Text)
    footer_content = Column(Text)
    body_content = Column(Text)
    
    # Layout settings
    layout_config = Column(JSON, default={
        "show_header": True,
        "show_footer": True,
        "show_logo": True,
        "show_watermark": False,
        "logo_position": "top-left",
        "watermark_position": "center",
        "logo_url": "",
        "watermark_url": ""
    })
    
    # Merge tags configuration
    merge_tags = Column(JSON, default=[])
    
    # Template metadata
    is_active = Column(Boolean, default=True)
    is_default = Column(Boolean, default=False)
    template_type = Column(String(50), default="general")  # general, notification, marketing, etc.
    
    # Audit fields
    create_date = Column(TIMESTAMP, server_default=func.now())
    last_update_date = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer, ForeignKey("sys_users.id"))
    last_updated_by = Column(Integer, ForeignKey("sys_users.id"))
    
    # Relationships
    created_by_user = relationship("User", foreign_keys=[created_by])
    updated_by_user = relationship("User", foreign_keys=[last_updated_by])

    blocks = Column(JSON, default=[])

class EmailMergeTag(Base):
    __tablename__ = "sys_email_merge_tags"

    id = Column(Integer, primary_key=True, index=True)
    tag_name = Column(String(100), unique=True, nullable=False)
    display_name = Column(String(255), nullable=False)
    description = Column(Text)
    data_source = Column(String(100))
    default_value = Column(String(255))
    is_active = Column(Boolean, default=True)
    is_system = Column(Boolean, default=False)
    tenant_id = Column(Integer, ForeignKey("sys_tenants.id"))
    created_by = Column(Integer, ForeignKey("sys_users.id"))
    create_date = Column(TIMESTAMP, server_default=func.now()) 


class ProductCategory(Base):
    __tablename__ = "product_category"

    id = Column(Integer, primary_key=True)
    parent_id = Column(Integer, ForeignKey("product_category.id"), nullable=True)
    create_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    write_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    name = Column(String, nullable=False)
    complete_name = Column(String, nullable=True)
    parent_path = Column(String, nullable=True)
    create_date = Column(DateTime, nullable=True)
    write_date = Column(DateTime, nullable=True)
    packaging_reserve_method = Column(String, nullable=True)
    security_items = Column(Boolean, nullable=True)

    # Relationships
    parent = relationship("ProductCategory", remote_side=[id], backref="children")
    create_user = relationship("User", foreign_keys=[create_uid])
    write_user = relationship("User", foreign_keys=[write_uid])

    def __repr__(self):
        return f"<ProductCategory(id={self.id}, name={self.name})>"

class ProductTemplate(Base):
    __tablename__ = "product_template"

    id = Column(Integer, primary_key=True, index=True)
    message_main_attachment_id = Column(Integer, nullable=True)
    sequence = Column(Integer, nullable=True)
    categ_id = Column(Integer, ForeignKey("product_category.id"), nullable=False)
    uom_id = Column(Integer, ForeignKey("uom_uom.id"), nullable=False)
    uom_po_id = Column(Integer, ForeignKey("uom_uom.id"), nullable=False)
    color = Column(Integer, nullable=True)
    create_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    write_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    detailed_type = Column(String, nullable=False)
    type = Column(String, nullable=True)
    default_code = Column(String, nullable=True)
    priority = Column(String, nullable=True)
    name = Column(JSONB, nullable=False)
    description = Column(JSONB, nullable=True)
    description_purchase = Column(JSONB, nullable=True)
    description_sale = Column(JSONB, nullable=True)
    list_price = Column(Numeric, nullable=True)
    volume = Column(Numeric, nullable=True)
    weight = Column(Numeric, nullable=True)
    sale_ok = Column(Boolean, nullable=True)
    purchase_ok = Column(Boolean, nullable=True)
    active = Column(Boolean, nullable=True)
    can_image_1024_be_zoomed = Column(Boolean, nullable=True)
    has_configurable_attributes = Column(Boolean, nullable=True)
    create_date = Column(DateTime, nullable=True)
    write_date = Column(DateTime, nullable=True)
    can_be_expensed = Column(Boolean, default=False, nullable=True)
    tracking = Column(String, nullable=False)
    description_picking = Column(JSONB, nullable=True)
    description_pickingout = Column(JSONB, nullable=True)
    description_pickingin = Column(JSONB, nullable=True)
    sale_delay = Column(Float, nullable=True)
    purchase_method = Column(String, nullable=True)
    purchase_line_warn = Column(String, nullable=False)
    purchase_line_warn_msg = Column(Text, nullable=True)
    service_type = Column(String, nullable=True)
    sale_line_warn = Column(String, nullable=False)
    expense_policy = Column(String, nullable=True)
    invoice_policy = Column(String, nullable=True)
    sale_line_warn_msg = Column(Text, nullable=True)
    expiration_time = Column(Integer, nullable=True)
    use_time = Column(Integer, nullable=True)
    removal_time = Column(Integer, nullable=True)
    alert_time = Column(Integer, nullable=True)
    use_expiration_date = Column(Boolean, nullable=True)
    withholding_tax_id = Column(Integer, ForeignKey("account_tax.id"), nullable=True)
    apply_withholding = Column(Boolean, nullable=True)
    generate_consumption_journals = Column(Boolean, nullable=True)
    initiated_by = Column(Integer, nullable=True)
    approval_status = Column(String, nullable=True)
    apprvd_by = Column(String, nullable=True)
    service_tracking = Column(String, nullable=True)
    service_upsell_threshold = Column(Float, nullable=True)
    invoicing_finished_task = Column(Boolean, nullable=True)

    # Relationships
    category = relationship("ProductCategory", foreign_keys=[categ_id])
    uom = relationship("UomUom", foreign_keys=[uom_id])
    uom_po = relationship("UomUom", foreign_keys=[uom_po_id])
    create_user = relationship("User", foreign_keys=[create_uid])
    write_user = relationship("User", foreign_keys=[write_uid])
    withholding_tax = relationship("AccountTax", foreign_keys=[withholding_tax_id])

    def __repr__(self):
        return f"<ProductTemplate {self.name}>"

class UomCategory(Base):
    __tablename__ = "uom_category"

    id = Column(Integer, primary_key=True)
    create_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    write_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    name = Column(JSONB, nullable=False)
    create_date = Column(DateTime, nullable=True)
    write_date = Column(DateTime, nullable=True)

    create_user = relationship("User", foreign_keys=[create_uid])
    write_user = relationship("User", foreign_keys=[write_uid])

    def __repr__(self):
        return f"<UomCategory(id={self.id}, name={self.name})>"

class UomUom(Base):
    __tablename__ = "uom_uom"

    id = Column(Integer, primary_key=True)
    category_id = Column(Integer, ForeignKey("uom_category.id"), nullable=False)
    create_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    write_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    uom_type = Column(String, nullable=False)
    name = Column(JSONB, nullable=False)
    factor = Column(Numeric, nullable=False)
    rounding = Column(Numeric, nullable=False)
    active = Column(Boolean, nullable=True)
    create_date = Column(DateTime, nullable=True)
    write_date = Column(DateTime, nullable=True)
    timesheet_widget = Column(String, nullable=True)

    # Relationships
    category = relationship("UomCategory", foreign_keys=[category_id])
    create_user = relationship("User", foreign_keys=[create_uid])
    write_user = relationship("User", foreign_keys=[write_uid])

    def __repr__(self):
        return f"<UomUom(id={self.id}, name={self.name})>"

class AccountTax(Base):
    __tablename__ = "account_tax"

    id = Column(Integer, primary_key=True, index=True)
    # company_id = Column(Integer, ForeignKey("res_company.id"), nullable=False)
    sequence = Column(Integer, nullable=False)
    # tax_group_id = Column(Integer, ForeignKey("account_tax_group.id"), nullable=False)
    # cash_basis_transition_account_id = Column(Integer, ForeignKey("account_account.id"), nullable=True)
    # country_id = Column(Integer, ForeignKey("res_country.id"), nullable=False)
    # create_uid = Column(Integer, ForeignKey("res_users.id"), nullable=True)
    # write_uid = Column(Integer, ForeignKey("res_users.id"), nullable=True)
    name = Column(String, nullable=False)
    type_tax_use = Column(String, nullable=False)
    tax_scope = Column(String, nullable=True)
    amount_type = Column(String, nullable=False)
    description = Column(String, nullable=True)
    tax_exigibility = Column(String, nullable=True)
    amount = Column(Numeric, nullable=False)
    active = Column(Boolean, nullable=True)
    price_include = Column(Boolean, nullable=True)
    include_base_amount = Column(Boolean, nullable=True)
    is_base_affected = Column(Boolean, nullable=True)
    analytic = Column(Boolean, nullable=True)
    create_date = Column(DateTime, nullable=True)
    write_date = Column(DateTime, nullable=True)
    real_amount = Column(Float, nullable=True)

    # Relationships
    # company = relationship("Tenant", foreign_keys=[company_id])
    # tax_group = relationship("AccountTaxGroup", foreign_keys=[tax_group_id])
    # cash_basis_transition_account = relationship("AccountAccount", foreign_keys=[cash_basis_transition_account_id])
    # country = relationship("ResCountry", foreign_keys=[country_id])
    # create_user = relationship("User", foreign_keys=[create_uid])
    # write_user = relationship("User", foreign_keys=[write_uid])

    def __repr__(self):
        return f"<AccountTax {self.name}>" 