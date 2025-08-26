from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from ..models import Module, UserRole, TenantAccess, Role, RolePermission, MenuItem
from backend.shared_models import User
from ..schemas import ModuleCreate, ModuleUpdate, Module as ModuleSchema
from backend.auth import get_current_active_user
import logging

router = APIRouter()
logger = logging.getLogger(__name__)

async def check_module_access(
    request: Request,
    module_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> bool:
    # Get user roles from token
    roles = request.state.roles
    
    # Check if user has admin module access (module_id = 1 is admin)
    has_admin_access = any(
        role.get("module_id") == 1  # ID 1 is the admin module
        for role in roles
    )
    
    if has_admin_access:
        return True
        
    return any(role.get("module_id") == module_id for role in roles)

@router.post("/", response_model=ModuleSchema)
async def create_module(
    module: ModuleCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Check if module code already exists
    if db.query(Module).filter(Module.code == module.code).first():
        raise HTTPException(status_code=400, detail="Module code already exists")
    
    db_module = Module(**module.dict())
    db_module.created_by = current_user.id
    db_module.last_updated_by = current_user.id
    
    db.add(db_module)
    db.commit()
    db.refresh(db_module)
    return db_module

@router.post("", response_model=ModuleSchema, include_in_schema=False)
async def create_module_no_slash(
    module: ModuleCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_module(module, request, db, current_user)

@router.get("/", response_model=List[ModuleSchema])
@router.get("", response_model=List[ModuleSchema], include_in_schema=False)
async def read_modules(
    request: Request,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Get user roles from token
    roles = request.state.roles
    module_ids = [role.get("module_id") for role in roles]
    
    # Check if user has admin module access
    has_admin_access = any(
        role.get("module_id") == 1  # ID 1 is the admin module
        for role in roles
    )
    
    # Return all modules for admin users, otherwise filter by access
    if has_admin_access:
        modules = db.query(Module).offset(skip).limit(limit).all()
    else:
        modules = db.query(Module).filter(
            Module.id.in_(module_ids)
        ).offset(skip).limit(limit).all()
    
    return modules

@router.get("/{module_id}", response_model=ModuleSchema)
async def read_module(
    module_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    module = db.query(Module).filter(Module.id == module_id).first()
    if module is None:
        raise HTTPException(status_code=404, detail="Module not found")
    
    # Check if user has access to this module
    if not await check_module_access(request, module_id, db, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access to this module is not allowed"
        )
    
    return module

@router.put("/{module_id}", response_model=ModuleSchema)
async def update_module(
    module_id: int,
    module: ModuleUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    db_module = db.query(Module).filter(Module.id == module_id).first()
    if db_module is None:
        raise HTTPException(status_code=404, detail="Module not found")
    
    # Check if user has access to this module
    if not await check_module_access(request, module_id, db, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access to this module is not allowed"
        )
    
    # Check if module code is being changed and if it already exists
    if module.code != db_module.code and db.query(Module).filter(Module.code == module.code).first():
        raise HTTPException(status_code=400, detail="Module code already exists")
    
    for key, value in module.dict().items():
        setattr(db_module, key, value)
    
    db_module.last_updated_by = current_user.id
    db.commit()
    db.refresh(db_module)
    return db_module

@router.delete("/{module_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_module(
    module_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    logger.info(f"Attempting to inactivate module with ID: {module_id}")
    
    module = db.query(Module).filter(Module.id == module_id).first()
    if module is None:
        logger.error(f"Module not found: {module_id}")
        raise HTTPException(status_code=404, detail="Module not found")
    
    # Special handling for admin module
    if module_id == 1:  # Admin module
        logger.error("Attempt to inactivate admin module")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The admin module cannot be inactivated"
        )
    
    # Check if user has admin access
    roles = request.state.roles
    has_admin_access = any(
        role.get("module_id") == 1  # ID 1 is the admin module
        for role in roles
    )
    
    if not has_admin_access:
        logger.error(f"Access denied for user {current_user.id} to modify module {module_id} - requires admin access")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only users with admin access can modify modules"
        )
    
    try:
        # Log the current state
        logger.info(f"Current module state: {module.__dict__}")
        
        # Make the module inactive
        module.is_active = False
        module.last_updated_by = current_user.id
        db.commit()
        logger.info(f"Successfully inactivated module {module_id}")
    except Exception as e:
        db.rollback()
        logger.error(f"Error inactivating module {module_id}: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error inactivating module: {str(e)}"
        )
    
    return None

@router.get("/debug", response_model=List[ModuleSchema], dependencies=[])
async def debug_modules(
    db: Session = Depends(get_db)
):
    """Debug endpoint to check all modules regardless of access control"""
    logger.debug("Checking all modules in database")
    try:
        # Get all modules regardless of is_active status
        modules = db.query(Module).all()
        logger.debug(f"Found modules: {[(m.id, m.code, m.name, m.is_active) for m in modules]}")
        return modules
    except Exception as e:
        logger.error(f"Error querying modules: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

# Add a debug endpoint for auth info
@router.get("/debug/auth", dependencies=[])
async def debug_auth(request: Request):
    """Debug endpoint to check auth headers"""
    logger.debug("Debug auth headers")
    try:
        headers = dict(request.headers)
        logger.debug(f"Request headers: {headers}")
        return {
            "headers": headers,
            "url": str(request.url),
            "method": request.method
        }
    except Exception as e:
        logger.error(f"Error in debug auth: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        ) 