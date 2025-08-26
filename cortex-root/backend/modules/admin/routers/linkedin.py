import logging
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
import urllib.parse
import requests
from backend.database import get_db
from backend.config import settings
from ..models import LinkedInConfig
from backend.shared_models import User
from ..schemas import LinkedInConfigCreate, LinkedInConfigUpdate, LinkedInConfig as LinkedInConfigSchema
from backend.auth import get_current_user, get_current_active_user

router = APIRouter(
    tags=["linkedin"]
)

@router.get("/config", response_model=List[LinkedInConfigSchema])
def get_linkedin_configs(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Get all LinkedIn configurations"""
    configs = db.query(LinkedInConfig).all()
    return configs

@router.get("/config/{config_id}", response_model=LinkedInConfigSchema)
def get_linkedin_config(config_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Get a specific LinkedIn configuration"""
    config = db.query(LinkedInConfig).filter(LinkedInConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="LinkedIn configuration not found")
    return config

@router.post("/config", response_model=LinkedInConfigSchema)
def create_linkedin_config(config: LinkedInConfigCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Create a new LinkedIn configuration"""
    # Always use the centralized redirect URI
    config_data = config.dict()
    config_data['redirect_uri'] = settings.LINKEDIN_REDIRECT_URI
    
    db_config = LinkedInConfig(
        **config_data,
        created_by=current_user.id,
        updated_by=current_user.id
    )
    db.add(db_config)
    db.commit()
    db.refresh(db_config)
    return db_config

@router.put("/config/{config_id}", response_model=LinkedInConfigSchema)
def update_linkedin_config(config_id: int, config: LinkedInConfigUpdate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Update an existing LinkedIn configuration"""
    db_config = db.query(LinkedInConfig).filter(LinkedInConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="LinkedIn configuration not found")
    
    # Always use the centralized redirect URI
    config_data = config.dict()
    config_data['redirect_uri'] = settings.LINKEDIN_REDIRECT_URI
    
    for key, value in config_data.items():
        setattr(db_config, key, value)
    
    db_config.updated_by = current_user.id
    db.commit()
    db.refresh(db_config)
    return db_config

@router.delete("/config/{config_id}")
def delete_linkedin_config(config_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Delete a LinkedIn configuration"""
    db_config = db.query(LinkedInConfig).filter(LinkedInConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="LinkedIn configuration not found")
    
    db.delete(db_config)
    db.commit()
    return {"message": "LinkedIn configuration deleted successfully"}

@router.post("/test-connection/{config_id}")
def test_linkedin_connection(config_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Test the LinkedIn connection using a specific configuration"""
    config = db.query(LinkedInConfig).filter(LinkedInConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="LinkedIn configuration not found")
    
    try:
        # Test connection by getting organization details
        headers = {
            'Authorization': f'Bearer {config.access_token}',
            'X-Restli-Protocol-Version': '2.0.0'
        }
        response = requests.get(
            f'https://api.linkedin.com/v2/organizations/{config.organization_id}',
            headers=headers
        )
        response.raise_for_status()
        
        return {
            "status": "success",
            "message": "Successfully connected to LinkedIn",
            "organization": response.json()
        }
    except requests.exceptions.RequestException as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to connect to LinkedIn: {str(e)}"
        )

@router.post("/refresh-token")
def refresh_linkedin_token(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Refresh the LinkedIn access token"""
    config = db.query(LinkedInConfig).filter(LinkedInConfig.is_active == True).first()
    if not config:
        raise HTTPException(status_code=404, detail="LinkedIn configuration not found")
    
    try:
        response = requests.post(
            'https://www.linkedin.com/oauth/v2/accessToken',
            data={
                'grant_type': 'refresh_token',
                'refresh_token': config.refresh_token,
                'client_id': config.client_id,
                'client_secret': config.client_secret
            }
        )
        response.raise_for_status()
        token_data = response.json()
        
        # Update tokens in database
        config.access_token = token_data['access_token']
        config.refresh_token = token_data.get('refresh_token', config.refresh_token)
        config.token_expires_at = datetime.now() + timedelta(seconds=token_data['expires_in'])
        config.updated_by = current_user.id
        
        db.commit()
        
        return {
            "status": "success",
            "message": "Successfully refreshed LinkedIn token"
        }
    except requests.exceptions.RequestException as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to refresh LinkedIn token: {str(e)}"
        )

@router.get("/auth-url/{config_id}")
def get_linkedin_auth_url(config_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    config = db.query(LinkedInConfig).filter(LinkedInConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="LinkedIn configuration not found")
    # Build the LinkedIn OAuth URL using centralized redirect URI and correct scopes
    params = {
        "response_type": "code",
        "client_id": config.client_id,
        "redirect_uri": settings.LINKEDIN_REDIRECT_URI,
        "scope": "w_member_social rw_organization_admin w_organization_social r_organization_social",
        "state": str(config_id)
    }
    auth_url = f"https://www.linkedin.com/oauth/v2/authorization?{urllib.parse.urlencode(params)}"
    return {"auth_url": auth_url}

@router.get("/callback")
def linkedin_callback(code: str, state: str, db: Session = Depends(get_db)):
    config_id = int(state)
    config = db.query(LinkedInConfig).filter(LinkedInConfig.id == config_id).first()
    if not config:
        return {"error": "Invalid state or config not found"}
    # Exchange code for access token using centralized redirect URI
    token_url = "https://www.linkedin.com/oauth/v2/accessToken"
    data = {
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": settings.LINKEDIN_REDIRECT_URI,
        "client_id": config.client_id,
        "client_secret": config.client_secret
    }
    response = requests.post(token_url, data=data)
    if response.status_code != 200:
        return {"error": f"Failed to get access token: {response.text}"}
    token_data = response.json()
    access_token = token_data.get("access_token")
    expires_in = token_data.get("expires_in")
    config.access_token = access_token
    config.token_expires_at = datetime.now() + timedelta(seconds=expires_in)
    # Get organization ID (optional, if needed)
    org_response = requests.get(
        "https://api.linkedin.com/v2/organizations?q=vanityName&vanityName={}".format(config.account_name),
        headers={"Authorization": f"Bearer {access_token}"}
    )
    if org_response.status_code == 200:
        org_data = org_response.json()
        if "elements" in org_data and org_data["elements"]:
            config.organization_id = org_data["elements"][0]["id"]
    db.commit()
    return {"status": "success", "message": "LinkedIn account connected! You may close this window."}

@router.post("", response_model=LinkedInConfigSchema, include_in_schema=False)
async def create_linkedin_config_no_slash(
    linkedin_config: LinkedInConfigCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_linkedin_config(linkedin_config, db, current_user) 