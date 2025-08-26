from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Text, TIMESTAMP, JSON, DateTime, Float, Date
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from backend.database import Base
from backend.utils.password import get_password_hash, verify_password
from backend.shared_models import Tenant, Module, User

# Permission constants
PERMISSION_CREATE = 2
PERMISSION_VIEW = 1
PERMISSION_EDIT = 4
PERMISSION_DELETE = 8

class MenuItem(Base):
    __tablename__ = "sys_menu_items"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, nullable=False)
    module_id = Column(Integer, ForeignKey("sys_modules.id"))
    parent_code = Column(String(50))
    parent_id = Column(Integer, ForeignKey("sys_menu_items.id"))
    title = Column(String(255), nullable=False)
    route = Column(String(255))
    api_endpoint = Column(String(255), nullable=True)
    icon = Column(String(100))
    sort_order = Column(Integer, default=0)
    parent_sort_order = Column(Integer, default=0)
    file_path = Column(String(255))
    parent_menu_flag = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    create_date = Column(TIMESTAMP, server_default=func.now())
    last_update_date = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer)
    last_updated_by = Column(Integer)
    sort_level = Column(Integer, default=0)
    order_sequence = Column(Integer, default=0)
    has_children = Column(Boolean, default=False)

    module = relationship("Module", back_populates="menu_items")
    role_permissions = relationship("RolePermission", back_populates="menu_item")
    parent = relationship("MenuItem", remote_side=[id], backref="children")

class Role(Base):
    __tablename__ = "sys_roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    code = Column(String(50), unique=True, nullable=False)
    description = Column(Text)
    is_active = Column(Boolean, default=True)
    module_id = Column(Integer, ForeignKey("sys_modules.id"))
    create_date = Column(TIMESTAMP, server_default=func.now())
    last_update_date = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer)
    last_updated_by = Column(Integer)

    module = relationship("Module", back_populates="roles")
    user_roles = relationship("UserRole", back_populates="role")
    role_permissions = relationship("RolePermission", back_populates="role")

class UserRole(Base):
    __tablename__ = "sys_user_roles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("sys_users.id"))
    role_id = Column(Integer, ForeignKey("sys_roles.id"))
    module_id = Column(Integer, ForeignKey("sys_modules.id"))
    is_active = Column(Boolean, default=True)
    create_date = Column(TIMESTAMP, server_default=func.now())
    last_update_date = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer)
    last_updated_by = Column(Integer)

    user = relationship("User", back_populates="user_roles")
    role = relationship("Role", back_populates="user_roles")
    module = relationship("Module", back_populates="user_roles")

class RolePermission(Base):
    __tablename__ = "sys_role_permissions"

    id = Column(Integer, primary_key=True, index=True)
    role_id = Column(Integer, ForeignKey("sys_roles.id"))
    menu_id = Column(Integer, ForeignKey("sys_menu_items.id"))
    can_view = Column(Boolean, default=False)
    can_create = Column(Boolean, default=False)
    can_edit = Column(Boolean, default=False)
    can_delete = Column(Boolean, default=False)
    permissions = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    create_date = Column(TIMESTAMP, server_default=func.now())
    last_update_date = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer)
    last_updated_by = Column(Integer)

    role = relationship("Role", back_populates="role_permissions")
    menu_item = relationship("MenuItem", back_populates="role_permissions")

    def compute_permissions(self):
        """Compute the permissions value based on the boolean flags."""
        perms = 0
        if self.can_create:
            perms |= PERMISSION_CREATE
        if self.can_view:
            perms |= PERMISSION_VIEW
        if self.can_edit:
            perms |= PERMISSION_EDIT
        if self.can_delete:
            perms |= PERMISSION_DELETE
        self.permissions = perms
        return perms

    @classmethod
    def get_permission_names(cls, permissions_value: int) -> list[str]:
        """Get the list of permission names from a permissions value."""
        names = []
        if permissions_value & PERMISSION_CREATE:
            names.append("create")
        if permissions_value & PERMISSION_VIEW:
            names.append("view")
        if permissions_value & PERMISSION_EDIT:
            names.append("edit")
        if permissions_value & PERMISSION_DELETE:
            names.append("delete")
        return names

class Subscription(Base):
    __tablename__ = "sys_subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("sys_tenants.id"))
    plan_type = Column(String(50), nullable=False)
    features = Column(JSON)
    start_date = Column(TIMESTAMP)
    expires_at = Column(TIMESTAMP)
    is_active = Column(Boolean, default=True)
    create_date = Column(TIMESTAMP, server_default=func.now())
    last_update_date = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer)
    last_updated_by = Column(Integer)

    tenant = relationship("Tenant", back_populates="subscriptions")

class TenantAccess(Base):
    __tablename__ = "sys_tenant_access"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("sys_tenants.id"))
    module_id = Column(Integer, ForeignKey("sys_modules.id"))
    expires_at = Column(TIMESTAMP)
    is_active = Column(Boolean, default=True)
    active_licenses = Column(Integer, default=0)
    used_licenses = Column(Integer, default=0)
    unused_licenses = Column(Integer, default=0)
    created_at = Column(TIMESTAMP, server_default=func.now())
    created_by = Column(Integer)
    last_updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    last_updated_by = Column(Integer)

    tenant = relationship("Tenant", back_populates="tenant_access")
    module = relationship("Module", back_populates="tenant_access")

class SMTPConfig(Base):
    __tablename__ = "sys_smtp"

    id = Column(Integer, primary_key=True, index=True)
    connection_name = Column(String(255), nullable=False)
    host = Column(String(255), nullable=False)
    port = Column(Integer, nullable=False)
    username = Column(String(255), nullable=False)
    password = Column(String(255), nullable=False)
    use_tls = Column(Boolean, default=True)
    use_ssl = Column(Boolean, default=False)
    from_email = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

class PasswordResetToken(Base):
    __tablename__ = "sys_password_reset_tokens"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("sys_users.id"), nullable=False)
    token = Column(String(128), unique=True, nullable=False)
    expires_at = Column(TIMESTAMP, nullable=False)
    used = Column(Boolean, default=False)
    created_at = Column(TIMESTAMP, server_default=func.now())

    user = relationship("User")

class LinkedInConfig(Base):
    __tablename__ = "sys_linkedin_config"

    id = Column(Integer, primary_key=True, index=True)
    account_name = Column(String(255), nullable=False)
    client_id = Column(String(255), nullable=False)
    client_secret = Column(String(255), nullable=False)
    access_token = Column(String(1000))
    refresh_token = Column(String(1000))
    token_expires_at = Column(TIMESTAMP)
    organization_id = Column(String(255))  # LinkedIn Organization ID
    organization_name = Column(String(255))
    post_visibility = Column(String(50), default='public')  # public, connections
    is_active = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer, ForeignKey('sys_users.id'))
    updated_by = Column(Integer, ForeignKey('sys_users.id'))
    redirect_uri = Column(String(255))

    created_by_user = relationship("User", foreign_keys=[created_by])
    updated_by_user = relationship("User", foreign_keys=[updated_by])

class Microsoft365Config(Base):
    __tablename__ = "sys_microsoft365_config"

    id = Column(Integer, primary_key=True, index=True)
    connection_name = Column(String(255), nullable=False)
    client_id = Column(String(255), nullable=False)
    client_secret = Column(String(255), nullable=False)
    tenant_id = Column(String(255), nullable=False)
    redirect_uri = Column(String(255), nullable=False)
    access_token = Column(String(1000))
    refresh_token = Column(String(1000))
    token_expires_at = Column(TIMESTAMP)
    user_email = Column(String(255))
    user_name = Column(String(255))
    is_active = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer, ForeignKey('sys_users.id'))
    updated_by = Column(Integer, ForeignKey('sys_users.id'))

    created_by_user = relationship("User", foreign_keys=[created_by])
    updated_by_user = relationship("User", foreign_keys=[updated_by])

class Microsoft365CalendarEvent(Base):
    __tablename__ = "sys_microsoft365_calendar_events"

    id = Column(Integer, primary_key=True, index=True)
    config_id = Column(Integer, ForeignKey('sys_microsoft365_config.id'), nullable=False)
    subject = Column(String(255), nullable=False)
    body = Column(Text)
    start_time = Column(TIMESTAMP, nullable=False)
    end_time = Column(TIMESTAMP, nullable=False)
    attendees = Column(JSON)  # List of email addresses
    location = Column(String(500))
    is_all_day = Column(Boolean, default=False)
    show_as = Column(String(50), default="busy")  # free, tentative, busy, oof, workingElsewhere
    microsoft365_event_id = Column(String(255))  # Microsoft Graph event ID
    status = Column(String(50), default="pending")  # pending, created, failed, cancelled
    meeting_url = Column(String(500))  # Meeting join URL if applicable
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer, ForeignKey('sys_users.id'))
    updated_by = Column(Integer, ForeignKey('sys_users.id'))

    config = relationship("Microsoft365Config")
    created_by_user = relationship("User", foreign_keys=[created_by])
    updated_by_user = relationship("User", foreign_keys=[updated_by])

class Microsoft365TeamsMeeting(Base):
    __tablename__ = "sys_microsoft365_teams_meetings"

    id = Column(Integer, primary_key=True, index=True)
    config_id = Column(Integer, ForeignKey('sys_microsoft365_config.id'), nullable=False)
    subject = Column(String(255), nullable=False)
    body = Column(Text)
    start_time = Column(TIMESTAMP, nullable=False)
    duration_minutes = Column(Integer, default=60)
    attendees = Column(JSON)  # List of email addresses
    location = Column(String(500))
    allow_meeting_chat = Column(String(50), default="enabled")  # disabled, enabled, enabledExceptPresenters
    allow_attendees_to_start = Column(Boolean, default=True)
    lobby_bypass_settings = Column(String(50), default="everyone")  # everyone, organization, organizationAndFederated, invited
    microsoft365_meeting_id = Column(String(255))  # Microsoft Graph meeting ID
    teams_meeting_url = Column(String(500))  # Teams meeting URL
    join_url = Column(String(500))  # Join URL for attendees
    status = Column(String(50), default="pending")  # pending, created, failed, cancelled
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer, ForeignKey('sys_users.id'))
    updated_by = Column(Integer, ForeignKey('sys_users.id'))

    config = relationship("Microsoft365Config")
    created_by_user = relationship("User", foreign_keys=[created_by])
    updated_by_user = relationship("User", foreign_keys=[updated_by])

class GoogleWorkspaceConfig(Base):
    __tablename__ = "sys_google_workspace_config"

    id = Column(Integer, primary_key=True, index=True)
    connection_name = Column(String(255), nullable=False)
    client_id = Column(String(255), nullable=False)
    client_secret = Column(String(255), nullable=False)
    redirect_uri = Column(String(255), nullable=False)
    access_token = Column(String(1000))
    refresh_token = Column(String(1000))
    token_expires_at = Column(TIMESTAMP)
    user_email = Column(String(255))
    user_name = Column(String(255))
    calendar_enabled = Column(Boolean, default=True)
    meets_enabled = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer, ForeignKey('sys_users.id'))
    updated_by = Column(Integer, ForeignKey('sys_users.id'))

    created_by_user = relationship("User", foreign_keys=[created_by])
    updated_by_user = relationship("User", foreign_keys=[updated_by])


class ApolloSearchConfig(Base):
    __tablename__ = "sys_apollo_search_config"

    id = Column(Integer, primary_key=True, index=True)
    connection_name = Column(String(255), nullable=False)
    api_key = Column(String(255), nullable=False)
    base_url = Column(String(255), default="https://api.apollo.io/v1")
    rate_limit_per_minute = Column(Integer, default=60)
    is_active = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer, ForeignKey('sys_users.id'))
    updated_by = Column(Integer, ForeignKey('sys_users.id'))

    created_by_user = relationship("User", foreign_keys=[created_by])
    updated_by_user = relationship("User", foreign_keys=[updated_by])

class TwilioConfig(Base):
    __tablename__ = "sys_twilio_config"

    id = Column(Integer, primary_key=True, index=True)
    connection_name = Column(String(255), nullable=False)
    account_sid = Column(String(64), nullable=False)
    auth_token = Column(String(64), nullable=False)
    from_number = Column(String(32), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer, ForeignKey('sys_users.id'))
    updated_by = Column(Integer, ForeignKey('sys_users.id'))

    created_by_user = relationship("User", foreign_keys=[created_by])
    updated_by_user = relationship("User", foreign_keys=[updated_by])

class StripeConfig(Base):
    __tablename__ = "sys_stripe_config"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("sys_tenants.id"), nullable=False)
    connection_name = Column(String(255), nullable=False)
    publishable_key = Column(String(255), nullable=False)
    secret_key = Column(String(255), nullable=False)
    webhook_secret = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer, ForeignKey('sys_users.id'))
    updated_by = Column(Integer, ForeignKey('sys_users.id'))

    tenant = relationship("Tenant")
    created_by_user = relationship("User", foreign_keys=[created_by])
    updated_by_user = relationship("User", foreign_keys=[updated_by])

class GoogleCalendarEvent(Base):
    __tablename__ = "sys_google_calendar_events"

    id = Column(Integer, primary_key=True, index=True)
    config_id = Column(Integer, ForeignKey('sys_google_workspace_config.id'), nullable=False)
    summary = Column(String(255), nullable=False)
    description = Column(Text)
    start_time = Column(TIMESTAMP, nullable=False)
    end_time = Column(TIMESTAMP, nullable=False)
    attendees = Column(JSON)  # List of email addresses
    location = Column(String(500))
    meeting_link = Column(Boolean, default=False)
    google_event_id = Column(String(255))  # Google Calendar event ID
    status = Column(String(50), default="pending")  # pending, created, failed, cancelled
    meeting_url = Column(String(500))  # Meeting join URL if applicable
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer, ForeignKey('sys_users.id'))
    updated_by = Column(Integer, ForeignKey('sys_users.id'))

    config = relationship("GoogleWorkspaceConfig")
    created_by_user = relationship("User", foreign_keys=[created_by])
    updated_by_user = relationship("User", foreign_keys=[updated_by])

class GoogleMeet(Base):
    __tablename__ = "sys_google_meets"

    id = Column(Integer, primary_key=True, index=True)
    config_id = Column(Integer, ForeignKey('sys_google_workspace_config.id'), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    start_time = Column(TIMESTAMP, nullable=False)
    duration_minutes = Column(Integer, default=60)
    attendees = Column(JSON)  # List of email addresses
    google_meet_id = Column(String(255))  # Google Meet ID
    meet_url = Column(String(500))  # Meet URL
    status = Column(String(50), default="pending")  # pending, created, failed, cancelled
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    created_by = Column(Integer, ForeignKey('sys_users.id'))
    updated_by = Column(Integer, ForeignKey('sys_users.id'))

    config = relationship("GoogleWorkspaceConfig")
    created_by_user = relationship("User", foreign_keys=[created_by])
    updated_by_user = relationship("User", foreign_keys=[updated_by]) 