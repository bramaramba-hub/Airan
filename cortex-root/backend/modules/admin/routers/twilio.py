import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from ..models import TwilioConfig
from backend.shared_models import User
from ..schemas import TwilioConfigCreate, TwilioConfigUpdate, TwilioConfig as TwilioConfigSchema
from backend.auth import get_current_user
from twilio.rest import Client

router = APIRouter(tags=["twilio"])

@router.get("/config", response_model=List[TwilioConfigSchema])
def get_twilio_configs(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return db.query(TwilioConfig).all()

@router.get("/config/{config_id}", response_model=TwilioConfigSchema)
def get_twilio_config(config_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    config = db.query(TwilioConfig).filter(TwilioConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Twilio configuration not found")
    return config

@router.post("/config", response_model=TwilioConfigSchema)
def create_twilio_config(config: TwilioConfigCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    db_config = TwilioConfig(
        **config.dict(),
        created_by=current_user.id,
        updated_by=current_user.id
    )
    db.add(db_config)
    db.commit()
    db.refresh(db_config)
    return db_config

@router.put("/config/{config_id}", response_model=TwilioConfigSchema)
def update_twilio_config(config_id: int, config: TwilioConfigUpdate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    db_config = db.query(TwilioConfig).filter(TwilioConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="Twilio configuration not found")
    for key, value in config.dict().items():
        setattr(db_config, key, value)
    db_config.updated_by = current_user.id
    db.commit()
    db.refresh(db_config)
    return db_config

@router.delete("/config/{config_id}")
def delete_twilio_config(config_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    db_config = db.query(TwilioConfig).filter(TwilioConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="Twilio configuration not found")
    db.delete(db_config)
    db.commit()
    return {"message": "Twilio configuration deleted successfully"}

@router.post("/test-connection/{config_id}")
def test_twilio_connection(config_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    config = db.query(TwilioConfig).filter(TwilioConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Twilio configuration not found")
    try:
        client = Client(config.account_sid, config.auth_token)
        # Try to fetch the account to test credentials
        account = client.api.accounts(config.account_sid).fetch()
        return {"status": "success", "message": f"Connected to Twilio account: {account.friendly_name}"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to connect to Twilio: {str(e)}") 