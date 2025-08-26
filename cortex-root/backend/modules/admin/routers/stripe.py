import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from ..models import StripeConfig
from backend.shared_models import User
from ..schemas import StripeConfigCreate, StripeConfigUpdate, StripeConfig as StripeConfigSchema
from backend.auth import get_current_active_user
import stripe

router = APIRouter(tags=["stripe"])

# Get all Stripe configs for current tenant or admin
@router.get("/config", response_model=List[StripeConfigSchema])
def get_stripe_configs(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if current_user.is_superuser:
        return db.query(StripeConfig).order_by(StripeConfig.id.desc()).all()
    return db.query(StripeConfig).filter(StripeConfig.tenant_id == current_user.tenant_id).order_by(StripeConfig.id.desc()).all()

# Get a specific Stripe config
@router.get("/config/{config_id}", response_model=StripeConfigSchema)
def get_stripe_config(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    config = db.query(StripeConfig).filter(StripeConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Stripe configuration not found")
    if not current_user.is_superuser and config.tenant_id != current_user.tenant_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    return config

# Create Stripe config
@router.post("/config", response_model=StripeConfigSchema)
def create_stripe_config(config: StripeConfigCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser and config.tenant_id != current_user.tenant_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_config = StripeConfig(
        **config.dict(),
        created_by=current_user.id,
        updated_by=current_user.id
    )
    db.add(db_config)
    db.commit()
    db.refresh(db_config)
    return db_config

# Update Stripe config
@router.put("/config/{config_id}", response_model=StripeConfigSchema)
def update_stripe_config(config_id: int, config: StripeConfigUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    db_config = db.query(StripeConfig).filter(StripeConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="Stripe configuration not found")
    if not current_user.is_superuser and db_config.tenant_id != current_user.tenant_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    for key, value in config.dict().items():
        setattr(db_config, key, value)
    db_config.updated_by = current_user.id
    db.commit()
    db.refresh(db_config)
    return db_config

# Delete Stripe config
@router.delete("/config/{config_id}")
def delete_stripe_config(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    db_config = db.query(StripeConfig).filter(StripeConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="Stripe configuration not found")
    if not current_user.is_superuser and db_config.tenant_id != current_user.tenant_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    db.delete(db_config)
    db.commit()
    return {"message": "Stripe configuration deleted successfully"}

# Test Stripe connection
@router.post("/test-connection/{config_id}")
def test_stripe_connection(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    config = db.query(StripeConfig).filter(StripeConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Stripe configuration not found")
    if not current_user.is_superuser and config.tenant_id != current_user.tenant_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    try:
        stripe.api_key = config.secret_key
        # Try to fetch account to test credentials
        account = stripe.Account.retrieve()
        return {"status": "success", "message": f"Connected to Stripe account: {account.get('email', 'N/A')}"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to connect to Stripe: {str(e)}") 