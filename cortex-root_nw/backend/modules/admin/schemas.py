from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List, Dict, Any
from datetime import datetime

# Base schemas with common fields
class AuditBase(BaseModel):
    is_active: bool = True
    created_by: Optional[int] = None
    last_updated_by: Optional[int] = None
    create_date: Optional[datetime] = None
    last_update_date: Optional[datetime] = None

    class Config:
        from_attributes = True
        json_encoders = {
            datetime: lambda v: v.isoformat() if v else None
        }

# Tenant schemas
class TenantBase(BaseModel):
    name: str
    code: str
    database_name: str
    subscription_type: Optional[str] = None
    color_dark: str = '#00401F'
    color_light: str = '#F5FAF5'
    login_screen_background_file: Optional[str] = None
    icon_file: Optional[str] = None
    is_active: bool = True

    class Config:
        from_attributes = True

class TenantCreate(TenantBase):
    pass

class TenantUpdate(TenantBase):
    pass

class Tenant(TenantBase, AuditBase):
    id: int

# Module schemas
class ModuleBase(BaseModel):
    name: str
    code: str
    description: Optional[str] = None

class ModuleCreate(ModuleBase):
    pass

class ModuleUpdate(ModuleBase):
    pass

class Module(ModuleBase, AuditBase):
    id: int

# MenuItem schemas
class MenuItemBase(BaseModel):
    code: str
    module_id: int
    parent_id: Optional[int] = None
    title: str
    route: Optional[str] = None
    api_endpoint: Optional[str] = None
    icon: Optional[str] = None
    sort_order: int = 0
    parent_sort_order: int = 0
    file_path: Optional[str] = None
    parent_menu_flag: bool = False
    is_active: bool = True
    sort_level: int = 0
    order_sequence: int = 0
    has_children: bool = False

    @validator('route', 'file_path')
    def validate_route_and_file_path(cls, v, values):
        if values.get('parent_menu_flag', False):
            # For parent menus, route and file_path should be None
            return None
        return v

class MenuItemCreate(MenuItemBase):
    pass

class MenuItemUpdate(MenuItemBase):
    pass

class MenuItem(MenuItemBase, AuditBase):
    id: int
    code: str
    module_id: Optional[int]
    title: str
    route: Optional[str]
    icon: Optional[str]
    sort_order: Optional[int]
    file_path: Optional[str]
    parent_menu_flag: Optional[bool]
    is_active: Optional[bool]
    create_date: Optional[datetime]
    last_update_date: Optional[datetime]
    created_by: Optional[int]
    last_updated_by: Optional[int]
    parent_sort_order: int = 0
    parent_id: Optional[int]
    parent_code: Optional[str]
    api_endpoint: Optional[str]
    sort_level: int = 0
    order_sequence: int = 0
    has_children: bool = False

    class Config:
        orm_mode = True

# Role schemas
class RoleBase(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    module_id: int

class RoleCreate(RoleBase):
    pass

class RoleUpdate(RoleBase):
    pass

class Role(RoleBase, AuditBase):
    id: int

# User schemas
class UserBase(BaseModel):
    username: str
    email: EmailStr
    tenant_id: int
    preferred_language: str = 'en'
    is_active: bool = True
    force_password_change: bool = True

    class Config:
        from_attributes = True

class UserCreate(UserBase):
    password: str

class UserUpdate(UserBase):
    password: Optional[str] = None

class User(UserBase, AuditBase):
    id: int

# UserRole schemas
class UserRoleBase(BaseModel):
    user_id: int
    role_id: int
    module_id: int
    is_active: bool = True

class UserRoleCreate(UserRoleBase):
    pass

class UserRoleUpdate(UserRoleBase):
    pass

class UserRole(UserRoleBase, AuditBase):
    id: int

# RolePermission schemas
class RolePermissionBase(BaseModel):
    role_id: int
    menu_id: int
    can_view: bool = False
    can_create: bool = False
    can_edit: bool = False
    can_delete: bool = False
    permissions: int = 0

class RolePermissionCreate(RolePermissionBase):
    pass

class RolePermissionUpdate(RolePermissionBase):
    pass

class RolePermission(RolePermissionBase, AuditBase):
    id: int

# Subscription schemas
class SubscriptionBase(BaseModel):
    tenant_id: int
    plan_type: str
    features: Optional[Dict[str, Any]] = None
    start_date: Optional[datetime] = None
    expires_at: Optional[datetime] = None

class SubscriptionCreate(SubscriptionBase):
    pass

class SubscriptionUpdate(SubscriptionBase):
    pass

class Subscription(SubscriptionBase, AuditBase):
    id: int

# TenantAccess schemas
class TenantAccessBase(BaseModel):
    tenant_id: int
    module_id: int
    expires_at: Optional[datetime] = None
    active_licenses: int = 0
    used_licenses: int = 0
    unused_licenses: int = 0
    is_active: bool = True

class TenantAccessCreate(TenantAccessBase):
    pass

class TenantAccessUpdate(TenantAccessBase):
    pass

class TenantAccess(TenantAccessBase):
    id: int
    created_at: datetime
    created_by: Optional[int] = None
    last_updated_at: datetime
    last_updated_by: Optional[int] = None

    class Config:
        from_attributes = True

# Authentication schemas
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenData(BaseModel):
    username: Optional[str] = None
    tenant_id: Optional[int] = None
    roles: Optional[List[Dict[str, int]]] = None

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    user: dict
    tenant: dict
    menu_items: List[dict]
    force_password_change: bool

    class Config:
        orm_mode = True

# SMTPConfig schemas
class SMTPConfigBase(BaseModel):
    connection_name: str
    host: str
    port: int
    username: str
    password: str
    use_tls: bool = True
    use_ssl: bool = False
    from_email: str
    is_active: bool = True

class SMTPConfigCreate(SMTPConfigBase):
    pass

class SMTPConfigUpdate(SMTPConfigBase):
    pass

class SMTPConfigOut(SMTPConfigBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        orm_mode = True

# PasswordResetToken schemas
class PasswordResetTokenBase(BaseModel):
    user_id: int
    token: str
    expires_at: datetime
    used: bool = False

class PasswordResetTokenCreate(PasswordResetTokenBase):
    pass

class PasswordResetTokenOut(PasswordResetTokenBase):
    id: int
    created_at: Optional[datetime] = None
    class Config:
        orm_mode = True

# LinkedIn Config schemas
class LinkedInConfigBase(BaseModel):
    account_name: str
    client_id: str
    client_secret: str
    post_visibility: str = 'public'
    is_active: bool = True
    redirect_uri: Optional[str] = None  # Will be set automatically by backend

class LinkedInConfigCreate(LinkedInConfigBase):
    pass

class LinkedInConfigUpdate(LinkedInConfigBase):
    pass

class LinkedInConfig(LinkedInConfigBase, AuditBase):
    id: int
    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    organization_id: Optional[str] = None
    organization_name: Optional[str] = None

    class Config:
        orm_mode = True

# LinkedIn Post schemas (for future CRM integration)
class LinkedInPostBase(BaseModel):
    content: str
    visibility: str = 'public'
    url: Optional[str] = None
    campaign_id: Optional[int] = None

class LinkedInPostCreate(LinkedInPostBase):
    pass

class LinkedInPost(LinkedInPostBase, AuditBase):
    id: int
    linkedin_post_id: Optional[str] = None
    status: str
    metrics: Optional[dict] = None

    class Config:
        orm_mode = True

# Microsoft365 Config schemas
class Microsoft365ConfigBase(BaseModel):
    connection_name: str
    client_id: str
    client_secret: str
    tenant_id: str
    redirect_uri: str
    is_active: bool = True

class Microsoft365ConfigCreate(Microsoft365ConfigBase):
    pass

class Microsoft365ConfigUpdate(Microsoft365ConfigBase):
    pass

class Microsoft365Config(Microsoft365ConfigBase, AuditBase):
    id: int
    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    user_email: Optional[str] = None
    user_name: Optional[str] = None

    class Config:
        orm_mode = True

# Microsoft365 Calendar Event schemas
class Microsoft365CalendarEventBase(BaseModel):
    subject: str
    body: Optional[str] = None
    start_time: datetime
    end_time: datetime
    attendees: Optional[List[str]] = None
    location: Optional[str] = None
    is_all_day: bool = False
    show_as: str = "busy"  # free, tentative, busy, oof, workingElsewhere

class Microsoft365CalendarEventCreate(Microsoft365CalendarEventBase):
    pass

class Microsoft365CalendarEvent(Microsoft365CalendarEventBase, AuditBase):
    id: int
    microsoft365_event_id: Optional[str] = None
    status: str = "pending"
    meeting_url: Optional[str] = None
    config_id: int

    class Config:
        orm_mode = True

# Microsoft365 Teams Meeting schemas
class Microsoft365TeamsMeetingBase(BaseModel):
    subject: str
    body: Optional[str] = None
    start_time: datetime
    duration_minutes: int = 60
    attendees: Optional[List[str]] = None
    location: Optional[str] = None
    allow_meeting_chat: str = "enabled"  # disabled, enabled, enabledExceptPresenters
    allow_attendees_to_start: bool = True
    lobby_bypass_settings: str = "everyone"  # everyone, organization, organizationAndFederated, invited

class Microsoft365TeamsMeetingCreate(Microsoft365TeamsMeetingBase):
    pass

class Microsoft365TeamsMeeting(Microsoft365TeamsMeetingBase, AuditBase):
    id: int
    microsoft365_meeting_id: Optional[str] = None
    teams_meeting_url: Optional[str] = None
    join_url: Optional[str] = None
    status: str = "pending"
    config_id: int

    class Config:
        orm_mode = True

# Google Workspace Config schemas
class GoogleWorkspaceConfigBase(BaseModel):
    connection_name: str
    client_id: str
    client_secret: str
    redirect_uri: str
    calendar_enabled: bool = True
    meets_enabled: bool = True
    is_active: bool = True

class GoogleWorkspaceConfigCreate(GoogleWorkspaceConfigBase):
    pass

class GoogleWorkspaceConfigUpdate(GoogleWorkspaceConfigBase):
    pass

class GoogleWorkspaceConfig(GoogleWorkspaceConfigBase, AuditBase):
    id: int
    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    user_email: Optional[str] = None
    user_name: Optional[str] = None

    class Config:
        orm_mode = True

# Google Calendar Event schemas
class GoogleCalendarEventBase(BaseModel):
    summary: str
    description: Optional[str] = None
    start_time: datetime
    end_time: datetime
    attendees: Optional[List[str]] = None
    location: Optional[str] = None
    meeting_link: Optional[bool] = None

class GoogleCalendarEventCreate(GoogleCalendarEventBase):
    pass

class GoogleCalendarEvent(GoogleCalendarEventBase, AuditBase):
    id: int
    google_event_id: Optional[str] = None
    status: str = "pending"
    meeting_url: Optional[str] = None

    class Config:
        orm_mode = True

# Google Meet schemas
class GoogleMeetBase(BaseModel):
    title: str
    description: Optional[str] = None
    start_time: datetime
    duration_minutes: int = 60
    attendees: Optional[List[str]] = None

class GoogleMeetCreate(GoogleMeetBase):
    pass

class GoogleMeet(GoogleMeetBase, AuditBase):
    id: int
    google_meet_id: Optional[str] = None
    meet_url: Optional[str] = None
    status: str = "pending"

    class Config:
        orm_mode = True

# Apollo Search Config schemas
class ApolloSearchConfigBase(BaseModel):
    connection_name: str
    api_key: str
    base_url: str = "https://api.apollo.io/v1"
    rate_limit_per_minute: int = 60
    is_active: bool = True

class ApolloSearchConfigCreate(ApolloSearchConfigBase):
    pass

class ApolloSearchConfigUpdate(ApolloSearchConfigBase):
    pass

class ApolloSearchConfig(ApolloSearchConfigBase, AuditBase):
    id: int

    class Config:
        orm_mode = True

# Apollo Search schemas
class ApolloSearchRequest(BaseModel):
    query: str
    page: int = 1
    per_page: int = 25
    organization_domains: Optional[List[str]] = None
    titles: Optional[List[str]] = None
    departments: Optional[List[str]] = None
    seniority_levels: Optional[List[str]] = None
    locations: Optional[List[str]] = None
    contact_email_status: Optional[List[str]] = None

class ApolloSearchResponse(BaseModel):
    people: List[dict]
    pagination: dict
    total_count: int

class ApolloEnrichRequest(BaseModel):
    email: Optional[str] = None
    domain: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None

class ApolloEnrichResponse(BaseModel):
    person: Optional[dict] = None
    organization: Optional[dict] = None

class TwilioConfigBase(BaseModel):
    connection_name: str
    account_sid: str
    auth_token: str
    from_number: str
    is_active: bool = True

class TwilioConfigCreate(TwilioConfigBase):
    pass

class TwilioConfigUpdate(TwilioConfigBase):
    pass

class TwilioConfig(TwilioConfigBase, AuditBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        orm_mode = True

# StripeConfig schemas
class StripeConfigBase(BaseModel):
    tenant_id: int
    connection_name: str
    publishable_key: str
    secret_key: str
    webhook_secret: str
    is_active: bool = True

class StripeConfigCreate(StripeConfigBase):
    pass

class StripeConfigUpdate(StripeConfigBase):
    pass

class StripeConfig(StripeConfigBase, AuditBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        orm_mode = True 