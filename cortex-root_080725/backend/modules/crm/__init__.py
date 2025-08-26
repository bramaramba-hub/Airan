from fastapi import APIRouter
from .routers.operating_units import router as operating_units_router
from .routers.branches import router as branches_router
from .routers.leads import router as leads_router, public_router as public_contact_router
from .routers.sys_users import router as sys_users_router
from .routers.lookups import router as lookups_router
from .routers.sale_orders import router as sale_orders_router

# Create CRM router with prefix
crm_router = APIRouter(prefix="/api/crm", tags=["CRM"])

# Include all CRM routers (use the imported router objects)
crm_router.include_router(operating_units_router, prefix="/operating-units", tags=["Operating Units"])
crm_router.include_router(branches_router, prefix="/branches", tags=["Branches"])
crm_router.include_router(leads_router, prefix="/leads", tags=["Leads"]) 
crm_router.include_router(sys_users_router, prefix="/sys", tags=["Sys Users"])
crm_router.include_router(lookups_router, tags=["Lookups"])
crm_router.include_router(sale_orders_router, tags=["Sale Orders"]) 