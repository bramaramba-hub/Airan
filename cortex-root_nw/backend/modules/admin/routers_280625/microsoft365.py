import logging
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
import requests
import urllib.parse
from backend.database import get_db
from ..models import Microsoft365Config, User
from ..schemas import Microsoft365ConfigCreate, Microsoft365ConfigUpdate, Microsoft365Config as Microsoft365ConfigSchema
from backend.auth import get_current_active_user

router = APIRouter(
    tags=["microsoft365"]
)

# Get all Microsoft365 configs (admin only)
@router.get("/config", response_model=List[Microsoft365ConfigSchema])
async def get_microsoft365_configs(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    return db.query(Microsoft365Config).order_by(Microsoft365Config.id.desc()).all()

# Get a specific Microsoft365 config (admin only)
@router.get("/config/{config_id}", response_model=Microsoft365ConfigSchema)
async def get_microsoft365_config(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    return config

# Create Microsoft365 config (admin only)
@router.post("/config", response_model=Microsoft365ConfigSchema)
async def create_microsoft365_config(config: Microsoft365ConfigCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_config = Microsoft365Config(
        **config.dict(),
        created_by=current_user.id,
        updated_by=current_user.id
    )
    db.add(db_config)
    db.commit()
    db.refresh(db_config)
    return db_config

# Update Microsoft365 config (admin only)
@router.put("/config/{config_id}", response_model=Microsoft365ConfigSchema)
async def update_microsoft365_config(config_id: int, config: Microsoft365ConfigUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    
    for key, value in config.dict().items():
        setattr(db_config, key, value)
    
    db_config.updated_by = current_user.id
    db.commit()
    db.refresh(db_config)
    return db_config

# Delete Microsoft365 config (admin only)
@router.delete("/config/{config_id}")
async def delete_microsoft365_config(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    db.delete(db_config)
    db.commit()
    return {"message": "Microsoft365 configuration deleted successfully"}

# Test Microsoft365 connection
@router.post("/test-connection/{config_id}")
async def test_microsoft365_connection(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    
    try:
        # Initialize MSAL app
        app = msal.ConfidentialClientApplication(
            client_id=config.client_id,
            client_credential=config.client_secret,
            authority=f"https://login.microsoftonline.com/{config.tenant_id}"
        )

        # Get token
        result = app.acquire_token_for_client(scopes=["https://graph.microsoft.com/.default"])
        
        if "access_token" not in result:
            error = result.get("error")
            error_description = result.get("error_description")
            raise Exception(f"Failed to acquire token: {error}, {error_description}")

        # Test connection by getting users list (application permissions)
        headers = {
            'Authorization': f'Bearer {result["access_token"]}',
            'Content-Type': 'application/json'
        }
        
        response = requests.get(
            'https://graph.microsoft.com/v1.0/users',
            headers=headers
        )
        response.raise_for_status()
        
        users_data = response.json()
        
        # Optionally, get the first user for display
        first_user = users_data.get('value', [{}])[0]
        
        # Update config with first user info (optional)
        config.user_email = first_user.get('mail')
        config.user_name = first_user.get('displayName')
        config.access_token = result["access_token"]
        config.refresh_token = result.get("refresh_token")
        config.token_expires_at = datetime.now() + timedelta(seconds=result.get("expires_in", 3600))
        
        db.commit()
        
        return {
            "status": "success",
            "message": "Successfully connected to Microsoft365 (application permissions)",
            "user": {
                "email": first_user.get('mail'),
                "name": first_user.get('displayName')
            }
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to connect to Microsoft365: {str(e)}"
        )

# Get auth URL for user consent
@router.get("/auth-url/{config_id}")
async def get_auth_url(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    
    try:
        app = msal.ConfidentialClientApplication(
            client_id=config.client_id,
            client_credential=config.client_secret,
            authority=f"https://login.microsoftonline.com/{config.tenant_id}"
        )
        
        auth_url = app.get_authorization_request_url(
            scopes=["https://graph.microsoft.com/.default"],
            redirect_uri=config.redirect_uri,
            state=json.dumps({"config_id": config_id})
        )
        
        return {"auth_url": auth_url}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to generate auth URL: {str(e)}"
        )

@router.post("", response_model=Microsoft365ConfigSchema, include_in_schema=False)
async def create_microsoft365_config_no_slash(
    microsoft365_config: Microsoft365ConfigCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_microsoft365_config(microsoft365_config, db, current_user) 