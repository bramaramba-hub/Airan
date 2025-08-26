from fastapi import APIRouter
from .routers.auth import router as auth_router
from .routers.tenants import router as tenants_router
from .routers.users import router as users_router
from .routers.modules import router as modules_router
from .routers.roles import router as roles_router
from .routers.menu_items import router as menu_items_router
from .routers.user_roles import router as user_roles_router
from .routers.role_permissions import router as role_permissions_router
from .routers.subscriptions import router as subscriptions_router
from .routers.tenant_access import router as tenant_access_router
from .routers.smtp import router as smtp_router
from .routers.linkedin import router as linkedin_router
from .routers.microsoft365 import router as microsoft365_router
from .routers.twilio import router as twilio_router
from .routers.apollo_search import router as apollo_search_router
from .routers.stripe import router as stripe_router
from .routers.google_workspace import router as google_workspace_router


# Create admin router with prefix
admin_router = APIRouter(prefix="/api/admin", tags=["Admin"])

# Include all admin routers (use the imported router objects)
admin_router.include_router(auth_router, prefix="/auth", tags=["Authentication"])
admin_router.include_router(tenants_router, prefix="/tenants", tags=["Tenants"])
admin_router.include_router(users_router, prefix="/users", tags=["Users"])
admin_router.include_router(modules_router, prefix="/modules", tags=["Modules"])
admin_router.include_router(roles_router, prefix="/roles", tags=["Roles"])
admin_router.include_router(menu_items_router, prefix="/menu-items", tags=["Menu Items"])
admin_router.include_router(user_roles_router, prefix="/user-roles", tags=["User Roles"])
admin_router.include_router(role_permissions_router, prefix="/role-permissions", tags=["Role Permissions"])
admin_router.include_router(subscriptions_router, prefix="/subscriptions", tags=["Subscriptions"])
admin_router.include_router(tenant_access_router, prefix="/tenant-access", tags=["Tenant Access"])
admin_router.include_router(smtp_router, prefix="/smtp", tags=["SMTP"])
admin_router.include_router(linkedin_router, prefix="/linkedin", tags=["LinkedIn"])
admin_router.include_router(microsoft365_router, prefix="/microsoft365", tags=["Microsoft 365"]) 
admin_router.include_router(twilio_router, prefix="/twilio", tags=["Twilio"])
admin_router.include_router(apollo_search_router, prefix="/apollo-search", tags=["Apollo Search"])
admin_router.include_router(stripe_router, prefix="/stripe", tags=["Stripe"])
admin_router.include_router(google_workspace_router, prefix="/google-workspace", tags=["Google Workspace"]) 