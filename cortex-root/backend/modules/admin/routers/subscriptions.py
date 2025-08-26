from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from ..models import Subscription, Tenant
from backend.shared_models import User
from ..schemas import SubscriptionCreate, SubscriptionUpdate, Subscription as SubscriptionSchema
from backend.auth import get_current_active_user

router = APIRouter()

@router.post("/", response_model=SubscriptionSchema)
async def create_subscription(
    subscription: SubscriptionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Check if tenant exists
    tenant = db.query(Tenant).filter(Tenant.id == subscription.tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    # Check if active subscription exists
    active_subscription = db.query(Subscription).filter(
        Subscription.tenant_id == subscription.tenant_id,
        Subscription.is_active == True,
        Subscription.expires_at > datetime.utcnow()
    ).first()
    
    if active_subscription:
        raise HTTPException(status_code=400, detail="Active subscription already exists")
    
    db_subscription = Subscription(**subscription.dict())
    db_subscription.created_by = current_user.id
    db_subscription.last_updated_by = current_user.id
    
    db.add(db_subscription)
    db.commit()
    db.refresh(db_subscription)
    return db_subscription

@router.get("/", response_model=List[SubscriptionSchema])
async def read_subscriptions(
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
    
    # Return all subscriptions for admin users, otherwise filter by tenant_id
    if has_admin_access:
        subscriptions = db.query(Subscription).filter(
            Subscription.is_active == True
        ).offset(skip).limit(limit).all()
    else:
        subscriptions = db.query(Subscription).filter(
            Subscription.tenant_id == current_user.tenant_id,
            Subscription.is_active == True
        ).offset(skip).limit(limit).all()
    
    return subscriptions

@router.get("/tenant/{tenant_id}", response_model=List[SubscriptionSchema])
async def read_tenant_subscriptions(
    tenant_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    subscriptions = db.query(Subscription).filter(
        Subscription.tenant_id == tenant_id,
        Subscription.is_active == True
    ).all()
    return subscriptions

@router.get("/active/tenant/{tenant_id}", response_model=SubscriptionSchema)
async def read_active_tenant_subscription(
    tenant_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    subscription = db.query(Subscription).filter(
        Subscription.tenant_id == tenant_id,
        Subscription.is_active == True,
        Subscription.expires_at > datetime.utcnow()
    ).first()
    
    if subscription is None:
        raise HTTPException(status_code=404, detail="No active subscription found")
    return subscription

@router.get("/{subscription_id}", response_model=SubscriptionSchema)
async def read_subscription(
    subscription_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    subscription = db.query(Subscription).filter(Subscription.id == subscription_id).first()
    if subscription is None:
        raise HTTPException(status_code=404, detail="Subscription not found")
    return subscription

@router.put("/{subscription_id}", response_model=SubscriptionSchema)
async def update_subscription(
    subscription_id: int,
    subscription: SubscriptionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    db_subscription = db.query(Subscription).filter(Subscription.id == subscription_id).first()
    if db_subscription is None:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    # Check if tenant exists
    tenant = db.query(Tenant).filter(Tenant.id == subscription.tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    for key, value in subscription.dict().items():
        setattr(db_subscription, key, value)
    
    db_subscription.last_updated_by = current_user.id
    db.commit()
    db.refresh(db_subscription)
    return db_subscription

@router.delete("/{subscription_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_subscription(
    subscription_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    subscription = db.query(Subscription).filter(Subscription.id == subscription_id).first()
    if subscription is None:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    # Soft delete
    subscription.is_active = False
    subscription.last_updated_by = current_user.id
    db.commit()
    return None

@router.get("", response_model=List[SubscriptionSchema], include_in_schema=False)
async def read_subscriptions_no_slash(
    request: Request,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await read_subscriptions(request, skip, limit, db, current_user)

@router.post("", response_model=SubscriptionSchema, include_in_schema=False)
async def create_subscription_no_slash(
    subscription: SubscriptionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_subscription(subscription, db, current_user) 