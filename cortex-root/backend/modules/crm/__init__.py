from fastapi import APIRouter
from .routers.operating_units import router as operating_units_router
from .routers.branches import router as branches_router
from .routers.leads import router as leads_router, public_router as public_contact_router
from .routers.sys_users import router as sys_users_router
from .routers.lookups import router as lookups_router
from .routers.sale_orders import router as sale_orders_router
from .routers.quotation_emails import router as quotation_emails_router
from .routers.partners import router as partners_router
from .routers.analytics_dashboard import router as analytics_dashboard_router
from .routers.dashboard_optimized import router as dashboard_optimized_router
from .routers.teams import router as teams_router
from .routers.team_members import router as team_members_router
from .routers.taxes import router as taxes_router

# Create CRM router with prefix
crm_router = APIRouter(prefix="/api/crm", tags=["CRM"])

# Include all CRM routers (use the imported router objects)
crm_router.include_router(operating_units_router, prefix="/operating-units", tags=["Operating Units"])
crm_router.include_router(branches_router, prefix="/branches", tags=["Branches"])
crm_router.include_router(leads_router, prefix="/leads", tags=["Leads"]) 
crm_router.include_router(sys_users_router, prefix="/sys", tags=["Sys Users"])
crm_router.include_router(partners_router, tags=["Partners"]) 
crm_router.include_router(lookups_router, tags=["Lookups"])
crm_router.include_router(sale_orders_router, tags=["Sale Orders"])
crm_router.include_router(quotation_emails_router, prefix="/quotation_emails", tags=["Quotation Emails"])
crm_router.include_router(analytics_dashboard_router, tags=["Analytics Dashboard"])
crm_router.include_router(dashboard_optimized_router, tags=["Dashboard Optimized"])
crm_router.include_router(teams_router, prefix="/teams", tags=["CRM Teams"])
crm_router.include_router(team_members_router, tags=["CRM Team Members"]) 
crm_router.include_router(taxes_router, tags=["Taxes"]) 