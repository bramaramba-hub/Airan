from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from ..models import Tenant, Subscription, TenantAccess
from backend.shared_models import User
from ..schemas import TenantCreate, TenantUpdate, Tenant as TenantSchema
from backend.auth import get_current_active_user

router = APIRouter()

@router.post("/", response_model=TenantSchema)
async def create_tenant(
    tenant: TenantCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    db_tenant = Tenant(**tenant.dict())
    db_tenant.created_by = current_user.id
    db_tenant.last_updated_by = current_user.id
    
    db.add(db_tenant)
    db.commit()
    db.refresh(db_tenant)
    return db_tenant

@router.post("", response_model=TenantSchema, include_in_schema=False)
async def create_tenant_no_slash(
    tenant: TenantCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_tenant(tenant, db, current_user)

@router.get("/", response_model=List[TenantSchema])
async def read_tenants(
    request: Request,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Check if user has admin module access
    roles = request.state.roles
    has_admin_access = any(
        role.get("module_id") == 1  # ID 1 is the admin module
        for role in roles
    )
    
    # Return all tenants for admin users, otherwise filter by tenant_id
    if has_admin_access:
        tenants = db.query(Tenant).offset(skip).limit(limit).all()
    else:
        tenants = db.query(Tenant).filter(
            Tenant.id == current_user.tenant_id
        ).offset(skip).limit(limit).all()
    
    return tenants

@router.get("", response_model=List[TenantSchema], include_in_schema=False)
async def read_tenants_no_slash(
    request: Request,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await read_tenants(request, skip, limit, db, current_user)

@router.get("/{tenant_id}", response_model=TenantSchema)
async def read_tenant(
    tenant_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
    if tenant is None:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant

@router.put("/{tenant_id}", response_model=TenantSchema)
async def update_tenant(
    tenant_id: int,
    tenant: TenantUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    db_tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
    if db_tenant is None:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    for key, value in tenant.dict().items():
        setattr(db_tenant, key, value)
    
    db_tenant.last_updated_by = current_user.id
    db.commit()
    db.refresh(db_tenant)
    return db_tenant

@router.delete("/{tenant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_tenant(
    tenant_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Start a transaction
    try:
        # Get the tenant and all related records
        tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
        if tenant is None:
            raise HTTPException(status_code=404, detail="Tenant not found")

        # Soft delete related records first
        # 1. Deactivate users
        users = db.query(User).filter(User.tenant_id == tenant_id).all()
        for user in users:
            user.is_active = False
            user.last_updated_by = current_user.id

        # 2. Deactivate subscriptions
        subscriptions = db.query(Subscription).filter(Subscription.tenant_id == tenant_id).all()
        for subscription in subscriptions:
            subscription.is_active = False
            subscription.last_updated_by = current_user.id

        # 3. Deactivate tenant access records
        tenant_access_records = db.query(TenantAccess).filter(TenantAccess.tenant_id == tenant_id).all()
        for access in tenant_access_records:
            access.is_active = False
            access.last_updated_by = current_user.id

        # Finally, soft delete the tenant
        tenant.is_active = False
        tenant.last_updated_by = current_user.id

        # Commit all changes
        db.commit()
        return None
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting tenant: {str(e)}"
        ) 