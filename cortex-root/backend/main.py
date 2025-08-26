import logging
from logging.config import dictConfig
from fastapi import FastAPI, Depends, Request, APIRouter, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from backend.database import engine, Base, get_db
from sqlalchemy.sql import text
from sqlalchemy.orm import Session
from fastapi.exceptions import RequestValidationError
from sqlalchemy import or_
from fastapi.routing import APIRoute

# Import shared models first
from backend.shared_models import Tenant, Module, User
from backend.modules.admin.models import MenuItem
from backend.modules.crm.models import SysPartner  # New partner model

# Import module routers
from backend.modules.admin import admin_router
from backend.modules.crm import crm_router, public_contact_router
from backend.modules.crm.routers.sys_users import router as sys_users_router
from backend.modules.crm.routers.sale_orders import router as sale_orders_router
from backend.modules.masters.routers import router as masters_router

# Import email marketing router with error handling
try:
    from backend.modules.email_marketing import email_marketing_router
    email_marketing_available = True
except ImportError as e:
    print(f"Warning: Email marketing module not available: {e}")
    email_marketing_available = False

# Import emailTemplate router with error handling
try:
    from backend.modules.emailTemplate.main import email_template_router
    email_template_available = True
except ImportError as e:
    print(f"Warning: Email template module not available: {e}")
    email_template_available = False

# Import bounce_webhook router with error handling
try:
    from backend.modules.email_marketing.routers.bounce_webhook import router as bounce_webhook_router
    bounce_webhook_available = True
except ImportError as e:
    print(f"Warning: Bounce webhook module not available: {e}")
    bounce_webhook_available = False

log_config = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "default": {
            "format": "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
        }
    },
    "handlers": {
        "default": {
            "formatter": "default",
            "class": "logging.StreamHandler",
            "stream": "ext://sys.stdout"
        }
    },
    "loggers": {
        "cortex-erp": {
            "handlers": ["default"],
            "level": "DEBUG"
        }
    },
    "root": {
        "handlers": ["default"],
        "level": "DEBUG"
    }
}

dictConfig(log_config)
logger = logging.getLogger("cortex-erp")

app = FastAPI(title="Cortex ERP API", openapi_url="/api/openapi.json", docs_url="/api/docs", redoc_url="/api/redoc")

# Create database tables (only if they don't exist)
@app.on_event("startup")
async def startup_event():
    logger.info("Starting Cortex ERP API")
    try:
        # Create database tables with error handling for existing objects
        try:
            Base.metadata.create_all(bind=engine)
            logger.info("Database tables created successfully")
        except Exception as db_error:
            # If tables already exist, that's fine - just log it
            if "already exists" in str(db_error) or "DuplicateTable" in str(db_error):
                logger.info("Database tables already exist, skipping creation")
            else:
                # Re-raise if it's a different error
                raise db_error
        
        # Log registered routes
        routes = [{"path": route.path, "name": route.name, "methods": route.methods} for route in app.routes]
        logger.debug(f"Registered routes: {routes}")
        
    except Exception as e:
        logger.error(f"Error during startup: {str(e)}", exc_info=True)
        raise e

# Configure CORS and middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://erp.airansuite.com"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register middleware in correct order
# 1. Logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    try:
        path = request.url.path
        method = request.method
        logger.debug(f"Request: {method} {path}")
        logger.debug(f"Headers: {dict(request.headers)}")
        
        response = await call_next(request)
        
        logger.debug(f"Response: {method} {path} - Status: {response.status_code}")
        if response.status_code >= 400:
            logger.error(f"Error response for {method} {path}: {response.status_code}")
        
        return response
    except Exception as e:
        logger.error(f"Request failed: {str(e)}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={"detail": str(e)}
        )

# 2. Module code middleware (must run before auth checks)
@app.middleware("http")
async def add_module_code(request: Request, call_next):
    # Skip non-protected routes
    path = request.url.path.rstrip("/")
    public_prefixes = ["/api/admin/auth", "/api/debug", "/docs", "/openapi.json", "/redoc"]
    if any(path.startswith(prefix) for prefix in public_prefixes) or path == "/health":
        return await call_next(request)

    db = next(get_db())
    try:
        request.state.module_code = None
        
        # Try to find module via x-menu-id header first
        menu_id = request.headers.get("x-menu-id")
        if menu_id:
            menu_item = db.query(MenuItem).join(Module).filter(
                MenuItem.id == int(menu_id),
                MenuItem.is_active == True,
                Module.is_active == True
            ).first()
            if menu_item and menu_item.module:
                request.state.module_code = menu_item.module.code
                logger.debug(f"Found module '{menu_item.module.code}' via menu_id '{menu_id}' for path '{path}'")

        # If not found, fallback to path-based lookup
        if not getattr(request.state, "module_code", None):
            path_parts = path.split("/")
            logger.debug(f"Path parts: {path_parts}")
            
            if len(path_parts) >= 4:
                module_prefix = path_parts[2]
                base_endpoint = path_parts[3]
                lookup_code = base_endpoint.replace("-", "_")
                
                # Try multiple matching strategies
                # Strategy 1: Match by code or api_endpoint with base_endpoint
                query = db.query(MenuItem).join(Module).filter(
                    or_(MenuItem.code == lookup_code, MenuItem.api_endpoint == lookup_code),
                    Module.code == module_prefix,
                    MenuItem.is_active == True,
                    Module.is_active == True
                )
                menu_item = query.first()
                
                # Strategy 2: If not found, try matching the full path structure
                if not menu_item and len(path_parts) >= 5:
                    full_endpoint = "/".join(path_parts[3:])  # Get everything after /api/module/
                    logger.debug(f"Trying full endpoint match: {full_endpoint}")
                    
                    query = db.query(MenuItem).join(Module).filter(
                        or_(MenuItem.code == full_endpoint, MenuItem.api_endpoint == full_endpoint),
                        Module.code == module_prefix,
                        MenuItem.is_active == True,
                        Module.is_active == True
                    )
                    menu_item = query.first()
                
                # Strategy 3: If still not found, try matching just the module prefix
                if not menu_item:
                    logger.debug(f"Trying module-only match for: {module_prefix}")
                    query = db.query(MenuItem).join(Module).filter(
                        Module.code == module_prefix,
                        MenuItem.is_active == True,
                        Module.is_active == True
                    ).first()
                    if query:
                        menu_item = query

                if menu_item and menu_item.module:
                    request.state.module_code = menu_item.module.code
                    logger.debug(f"Found module '{menu_item.module.code}' via path '{path}'")
                else:
                    logger.warning(f"No menu item found for path: {path}, module_prefix: {module_prefix}, lookup_code: {lookup_code}")

        if not getattr(request.state, "module_code", None):
            # Special handling for CRM module - if path starts with /api/crm, set module to 'crm'
            if path.startswith("/api/crm"):
                request.state.module_code = "crm"
                logger.debug(f"Set module code to 'crm' for path: {path}")
            else:
                logger.warning(f"Could not determine module for path: {path}. Access may be denied.")
            
    except Exception as e:
        logger.error(f"Error in add_module_code middleware: {str(e)}", exc_info=True)
    finally:
        db.close()
    
    return await call_next(request)

# Include module routers
app.include_router(admin_router)
app.include_router(crm_router)
app.include_router(public_contact_router)
if email_marketing_available:
    app.include_router(email_marketing_router)
if email_template_available:
    app.include_router(email_template_router)
app.include_router(sys_users_router, prefix="/api/sys", tags=["Sys Users"])
app.include_router(sale_orders_router, prefix="/api/crm")
if bounce_webhook_available:
    app.include_router(bounce_webhook_router, prefix="/api/email_marketing")
app.include_router(masters_router)

# Debug router
debug_router = APIRouter(prefix="/api/debug", tags=["Debug"])

@debug_router.get("/db")
async def debug_db(db: Session = Depends(get_db)):
    """Debug endpoint to check database connectivity"""
    try:
        # Test basic connectivity
        result = db.execute(text("SELECT 1")).scalar()
        logger.debug(f"Database connection test: {result}")
        
        # Test shared models
        tenant_count = db.query(Tenant).count()
        module_count = db.query(Module).count()
        user_count = db.query(User).count()
        
        return {
            "database_connection": "OK",
            "tenant_count": tenant_count,
            "module_count": module_count,
            "user_count": user_count
        }
    except Exception as e:
        logger.error(f"Database debug error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@debug_router.get("/routes")
async def debug_routes():
    """Debug endpoint to list all registered routes"""
    routes = []
    for route in app.routes:
        if hasattr(route, 'methods'):
            routes.append({
                "path": route.path,
                "name": route.name,
                "methods": list(route.methods)
            })
    return {"routes": routes}

@debug_router.get("/modules")
async def debug_modules(db: Session = Depends(get_db)):
    """Debug endpoint to list all modules and their menu items"""
    try:
        modules = db.query(Module).filter(Module.is_active == True).all()
        result = []
        
        for module in modules:
            menu_items = db.query(MenuItem).filter(
                MenuItem.module_id == module.id,
                MenuItem.is_active == True
            ).all()
            
            module_data = {
                "id": module.id,
                "code": module.code,
                "name": module.name,
                "is_active": module.is_active,
                "menu_items": [
                    {
                        "id": mi.id,
                        "code": mi.code,
                        "title": mi.title,
                        "api_endpoint": mi.api_endpoint,
                        "route": mi.route,
                        "is_active": mi.is_active
                    }
                    for mi in menu_items
                ]
            }
            result.append(module_data)
        
        return {"modules": result}
    except Exception as e:
        logger.error(f"Error in debug_modules: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@debug_router.get("/test-path/{path:path}")
async def test_path_resolution(path: str, db: Session = Depends(get_db)):
    """Debug endpoint to test path resolution for a given path"""
    try:
        full_path = f"/api/{path}"
        path_parts = full_path.split("/")
        logger.debug(f"Testing path resolution for: {full_path}")
        logger.debug(f"Path parts: {path_parts}")
        
        if len(path_parts) >= 4:
            module_prefix = path_parts[2]
            base_endpoint = path_parts[3]
            lookup_code = base_endpoint.replace("-", "_")
            
            # Try Strategy 1
            query1 = db.query(MenuItem).join(Module).filter(
                or_(MenuItem.code == lookup_code, MenuItem.api_endpoint == lookup_code),
                Module.code == module_prefix,
                MenuItem.is_active == True,
                Module.is_active == True
            )
            menu_item1 = query1.first()
            
            # Try Strategy 2
            menu_item2 = None
            if len(path_parts) >= 5:
                full_endpoint = "/".join(path_parts[3:])
                query2 = db.query(MenuItem).join(Module).filter(
                    or_(MenuItem.code == full_endpoint, MenuItem.api_endpoint == full_endpoint),
                    Module.code == module_prefix,
                    MenuItem.is_active == True,
                    Module.is_active == True
                )
                menu_item2 = query2.first()
            
            # Try Strategy 3
            query3 = db.query(MenuItem).join(Module).filter(
                Module.code == module_prefix,
                MenuItem.is_active == True,
                Module.is_active == True
            ).first()
            menu_item3 = query3
            
            return {
                "path": full_path,
                "module_prefix": module_prefix,
                "base_endpoint": base_endpoint,
                "lookup_code": lookup_code,
                "strategy_1_result": {
                    "found": menu_item1 is not None,
                    "menu_item": {
                        "id": menu_item1.id,
                        "code": menu_item1.code,
                        "api_endpoint": menu_item1.api_endpoint,
                        "module_code": menu_item1.module.code
                    } if menu_item1 else None
                },
                "strategy_2_result": {
                    "found": menu_item2 is not None,
                    "full_endpoint": "/".join(path_parts[3:]) if len(path_parts) >= 5 else None,
                    "menu_item": {
                        "id": menu_item2.id,
                        "code": menu_item2.code,
                        "api_endpoint": menu_item2.api_endpoint,
                        "module_code": menu_item2.module.code
                    } if menu_item2 else None
                },
                "strategy_3_result": {
                    "found": menu_item3 is not None,
                    "menu_item": {
                        "id": menu_item3.id,
                        "code": menu_item3.code,
                        "api_endpoint": menu_item3.api_endpoint,
                        "module_code": menu_item3.module.code
                    } if menu_item3 else None
                }
            }
        else:
            return {"error": "Invalid path format"}
            
    except Exception as e:
        logger.error(f"Error in test_path_resolution: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

app.include_router(debug_router)

@app.get("/")
async def root():
    return {"message": "Welcome to Cortex ERP API"}

@app.get("/health")
async def health():
    return {"status": "healthy"}

@app.get("/health/db")
async def db_health_check(db=Depends(get_db)):
    try:
        result = db.execute(text("SELECT 1")).scalar()
        return {"status": "healthy", "database": "connected"}
    except Exception as e:
        logger.error(f"Database health check failed: {str(e)}")
        raise HTTPException(status_code=500, detail="Database connection failed")

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Shutting down Cortex ERP API")

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    logger.error(f"Validation error: {exc.errors()}")
    return JSONResponse(
        status_code=422,
        content={"detail": exc.errors()}
    )

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    logger.error(f"HTTP error: {exc.status_code} - {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    ) 

# Create global partners endpoint
@app.get("/api/partners")
def get_partners(db: Session = Depends(get_db)):
    """Get all partners/customers for dropdown"""
    try:
        from backend.modules.crm.models import SysPartner
        
        # Fetch all active partners from the database
        partners = db.query(SysPartner).filter(SysPartner.active == True).order_by(SysPartner.name).all()
        
        return [
            {
                "id": partner.id,
                "name": partner.company_name or partner.name or partner.display_name or f"Partner {partner.id}",
                "company_name": partner.company_name,
                "display_name": partner.display_name
            }
            for partner in partners
        ]
    except Exception as e:
        logger.error(f"Error fetching partners: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch partners")

@app.get("/api/debug/routes")
def list_routes():
    return [route.path for route in app.routes if isinstance(route, APIRoute)] 