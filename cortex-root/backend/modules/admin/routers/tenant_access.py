from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from ..models import TenantAccess, Tenant, Module
from backend.shared_models import User
from ..schemas import TenantAccessCreate, TenantAccessUpdate, TenantAccess as TenantAccessSchema
from backend.auth import get_current_active_user

router = APIRouter()

@router.post("/", response_model=TenantAccessSchema)
async def create_tenant_access(
    tenant_access: TenantAccessCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Check if tenant exists
    tenant = db.query(Tenant).filter(Tenant.id == tenant_access.tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    # Check if module exists
    module = db.query(Module).filter(Module.id == tenant_access.module_id).first()
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    
    # Check if access already exists
    existing = db.query(TenantAccess).filter(
        TenantAccess.tenant_id == tenant_access.tenant_id,
        TenantAccess.module_id == tenant_access.module_id,
        TenantAccess.is_active == True
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="Tenant access already exists")
    
    db_tenant_access = TenantAccess(**tenant_access.dict())
    db_tenant_access.unused_licenses = tenant_access.active_licenses - tenant_access.used_licenses
    db_tenant_access.created_by = current_user.id
    db_tenant_access.last_updated_by = current_user.id
    
    db.add(db_tenant_access)
    db.commit()
    db.refresh(db_tenant_access)
    return db_tenant_access

@router.get("/", response_model=List[TenantAccessSchema])
async def read_tenant_accesses(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    tenant_accesses = db.query(TenantAccess).filter(
        TenantAccess.is_active == True
    ).offset(skip).limit(limit).all()
    return tenant_accesses

@router.get("/tenant/{tenant_id}", response_model=List[TenantAccessSchema])
async def read_tenant_accesses_by_tenant(
    tenant_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    tenant_accesses = db.query(TenantAccess).filter(
        TenantAccess.tenant_id == tenant_id,
        TenantAccess.is_active == True
    ).all()
    return tenant_accesses

@router.get("/module/{module_id}", response_model=List[TenantAccessSchema])
async def read_tenant_accesses_by_module(
    module_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    tenant_accesses = db.query(TenantAccess).filter(
        TenantAccess.module_id == module_id,
        TenantAccess.is_active == True
    ).all()
    return tenant_accesses

@router.get("/{tenant_access_id}", response_model=TenantAccessSchema)
async def read_tenant_access(
    tenant_access_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    tenant_access = db.query(TenantAccess).filter(TenantAccess.id == tenant_access_id).first()
    if tenant_access is None:
        raise HTTPException(status_code=404, detail="Tenant access not found")
    return tenant_access

@router.put("/{tenant_access_id}", response_model=TenantAccessSchema)
async def update_tenant_access(
    tenant_access_id: int,
    tenant_access: TenantAccessUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    db_tenant_access = db.query(TenantAccess).filter(TenantAccess.id == tenant_access_id).first()
    if db_tenant_access is None:
        raise HTTPException(status_code=404, detail="Tenant access not found")
    
    # Check if tenant exists
    tenant = db.query(Tenant).filter(Tenant.id == tenant_access.tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    # Check if module exists
    module = db.query(Module).filter(Module.id == tenant_access.module_id).first()
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    
    # Check if access already exists
    if (tenant_access.tenant_id != db_tenant_access.tenant_id or 
        tenant_access.module_id != db_tenant_access.module_id):
        existing = db.query(TenantAccess).filter(
            TenantAccess.tenant_id == tenant_access.tenant_id,
            TenantAccess.module_id == tenant_access.module_id,
            TenantAccess.is_active == True,
            TenantAccess.id != tenant_access_id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Tenant access already exists")
    
    # Update unused licenses
    tenant_access.unused_licenses = tenant_access.active_licenses - tenant_access.used_licenses
    
    for key, value in tenant_access.dict().items():
        setattr(db_tenant_access, key, value)
    
    db_tenant_access.last_updated_by = current_user.id
    db.commit()
    db.refresh(db_tenant_access)
    return db_tenant_access

@router.delete("/{tenant_access_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_tenant_access(
    tenant_access_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    tenant_access = db.query(TenantAccess).filter(TenantAccess.id == tenant_access_id).first()
    if tenant_access is None:
        raise HTTPException(status_code=404, detail="Tenant access not found")
    
    # Soft delete
    tenant_access.is_active = False
    tenant_access.last_updated_by = current_user.id
    db.commit()
    return None

@router.get("", response_model=List[TenantAccessSchema], include_in_schema=False)
async def read_tenant_accesses_no_slash(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await read_tenant_accesses(skip, limit, db, current_user)

@router.post("", response_model=TenantAccessSchema, include_in_schema=False)
async def create_tenant_access_no_slash(
    tenant_access: TenantAccessCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_tenant_access(tenant_access, db, current_user) 