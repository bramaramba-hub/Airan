from fastapi import APIRouter
import logging

logger = logging.getLogger(__name__)

# Create a router instance for each module
logger.debug("Importing routers...")

try:
    from .auth import router as auth_router
    logger.debug("Imported auth router")
    from .tenants import router as tenants_router
    logger.debug("Imported tenants router")
    from .users import router as users_router
    logger.debug("Imported users router")
    from .modules import router as modules_router
    logger.debug("Imported modules router")
    from .roles import router as roles_router
    logger.debug("Imported roles router")
    from .menu_items import router as menu_items_router
    logger.debug("Imported menu_items router")
    from .user_roles import router as user_roles_router
    logger.debug("Imported user_roles router")
    from .role_permissions import router as role_permissions_router
    logger.debug("Imported role_permissions router")
    from .subscriptions import router as subscriptions_router
    logger.debug("Imported subscriptions router")
    from .tenant_access import router as tenant_access_router
    logger.debug("Imported tenant_access router")
    from .smtp import router as smtp_router
    logger.debug("Imported smtp router")
    from .linkedin import router as linkedin_router
    logger.debug("Imported linkedin router")
    from .microsoft365 import router as microsoft365_router
    logger.debug("Imported microsoft365 router")
    from .twilio import router as twilio_router
    logger.debug("Imported twilio router")

    # Export the routers with their proper names
    auth = auth_router
    tenants = tenants_router
    users = users_router
    modules = modules_router
    roles = roles_router
    menu_items = menu_items_router
    user_roles = user_roles_router
    role_permissions = role_permissions_router
    subscriptions = subscriptions_router
    tenant_access = tenant_access_router
    smtp = smtp_router
    linkedin = linkedin_router
    microsoft365 = microsoft365_router
    twilio = twilio_router
    logger.debug("All routers imported and assigned successfully")

except Exception as e:
    logger.error(f"Error importing routers: {str(e)}", exc_info=True)
    raise

__all__ = [
    'auth',
    'tenants',
    'users',
    'modules',
    'roles',
    'menu_items',
    'user_roles',
    'role_permissions',
    'subscriptions',
    'tenant_access',
    'smtp',
    'linkedin',
    'microsoft365'
]

logger.debug(f"Exported router names: {__all__}") 