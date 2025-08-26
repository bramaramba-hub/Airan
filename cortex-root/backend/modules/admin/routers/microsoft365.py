import logging
import json
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
import requests
import urllib.parse
import msal
from backend.database import get_db
from ..models import Microsoft365Config, Microsoft365CalendarEvent, Microsoft365TeamsMeeting
from backend.shared_models import User
from ..schemas import (
    Microsoft365ConfigCreate, 
    Microsoft365ConfigUpdate, 
    Microsoft365Config as Microsoft365ConfigSchema,
    Microsoft365CalendarEventCreate,
    Microsoft365CalendarEvent as Microsoft365CalendarEventSchema,
    Microsoft365TeamsMeetingCreate,
    Microsoft365TeamsMeeting as Microsoft365TeamsMeetingSchema
)
from backend.auth import get_current_active_user

router = APIRouter(
    tags=["microsoft365"]
)

# Microsoft Graph API scopes for OAuth 2.0 delegated flow
MICROSOFT_DELEGATED_SCOPES = [
    "https://graph.microsoft.com/Calendars.ReadWrite",
    "https://graph.microsoft.com/Calendars.Read",
    "https://graph.microsoft.com/OnlineMeetings.ReadWrite",
    "https://graph.microsoft.com/User.Read"
]

# Microsoft Graph API scopes for app-only flow (commented out for OAuth migration)
# MICROSOFT_SCOPES = [
#     "https://graph.microsoft.com/Calendars.ReadWrite",
#     "https://graph.microsoft.com/Calendars.Read",
#     "https://graph.microsoft.com/OnlineMeetings.ReadWrite",
#     "https://graph.microsoft.com/User.Read"
# ]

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

# ============================================================================
# OAuth 2.0 Delegated Flow Implementation
# ============================================================================

# Get OAuth authorization URL for user consent
@router.get("/oauth/auth-url/{config_id}")
async def get_oauth_auth_url(
    config_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_active_user)
):
    """Get OAuth 2.0 authorization URL for delegated permissions"""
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
        
        # Generate authorization URL for delegated permissions
        auth_url = app.get_authorization_request_url(
            scopes=MICROSOFT_DELEGATED_SCOPES,
            redirect_uri=config.redirect_uri,
            state=json.dumps({
                "config_id": config_id,
                "user_id": current_user.id,
                "timestamp": datetime.now().isoformat()
            })
        )
        
        return {
            "auth_url": auth_url,
            "scopes": MICROSOFT_DELEGATED_SCOPES,
            "config_id": config_id
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to generate OAuth auth URL: {str(e)}"
        )

# OAuth callback endpoint to handle authorization code
@router.get("/oauth/callback")
async def oauth_callback(
    code: str,
    state: str,
    db: Session = Depends(get_db)
):
    """Handle OAuth 2.0 callback and exchange authorization code for tokens"""
    try:
        # Parse state to get config_id and user info
        state_data = json.loads(state)
        config_id = state_data.get("config_id")
        user_id = state_data.get("user_id")
        
        if not config_id:
            raise HTTPException(status_code=400, detail="Invalid state parameter")
        
        config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
        if not config:
            raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
        
        # Initialize MSAL app
        app = msal.ConfidentialClientApplication(
            client_id=config.client_id,
            client_credential=config.client_secret,
            authority=f"https://login.microsoftonline.com/{config.tenant_id}"
        )
        
        # Exchange authorization code for tokens
        result = app.acquire_token_by_authorization_code(
            code=code,
            scopes=MICROSOFT_DELEGATED_SCOPES,
            redirect_uri=config.redirect_uri
        )
        
        if "access_token" not in result:
            error = result.get("error")
            error_description = result.get("error_description")
            raise HTTPException(
                status_code=400,
                detail=f"Failed to acquire tokens: {error}, {error_description}"
            )
        
        # Get user info using the access token
        headers = {
            'Authorization': f'Bearer {result["access_token"]}',
            'Content-Type': 'application/json'
        }
        
        user_response = requests.get(
            'https://graph.microsoft.com/v1.0/me',
            headers=headers
        )
        user_response.raise_for_status()
        user_info = user_response.json()
        
        # Update config with OAuth tokens and user info
        config.access_token = result["access_token"]
        config.refresh_token = result.get("refresh_token")
        config.token_expires_at = datetime.now() + timedelta(seconds=result.get("expires_in", 3600))
        config.user_email = user_info.get('mail') or user_info.get('userPrincipalName')
        config.user_name = user_info.get('displayName')
        
        db.commit()
        
        return {
            "status": "success",
            "message": "OAuth authorization completed successfully",
            "user": {
                "email": config.user_email,
                "name": config.user_name
            },
            "token_expires_at": config.token_expires_at.isoformat()
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"OAuth callback failed: {str(e)}"
        )

# Helper function to get OAuth access token with refresh logic
async def get_oauth_access_token(config: Microsoft365Config, db: Session) -> str:
    """Get a valid OAuth access token for Microsoft Graph API with refresh logic"""
    try:
        app = msal.ConfidentialClientApplication(
            client_id=config.client_id,
            client_credential=config.client_secret,
            authority=f"https://login.microsoftonline.com/{config.tenant_id}"
        )

        # Check if we have a valid access token (with 10-minute buffer for safety)
        current_time = datetime.now()
        if (config.access_token and config.token_expires_at and 
            config.token_expires_at > current_time + timedelta(minutes=10)):
            return config.access_token

        # Log token status for debugging
        print(f"Token status - Expires at: {config.token_expires_at}, Current time: {current_time}")
        print(f"Has refresh token: {bool(config.refresh_token)}")

        # If we have a refresh token, try to refresh
        if config.refresh_token:
            print("Attempting to refresh token...")
            result = app.acquire_token_by_refresh_token(
                refresh_token=config.refresh_token,
                scopes=MICROSOFT_DELEGATED_SCOPES
            )
            
            print(f"Refresh result: {result}")
            
            if "access_token" in result:
                # Update tokens in database
                config.access_token = result["access_token"]
                config.refresh_token = result.get("refresh_token", config.refresh_token)
                config.token_expires_at = current_time + timedelta(seconds=result.get("expires_in", 3600))
                db.commit()
                print(f"Token refreshed successfully. New expiry: {config.token_expires_at}")
                return result["access_token"]
            else:
                # Refresh failed - log the error
                error = result.get("error")
                error_description = result.get("error_description")
                print(f"Token refresh failed: {error} - {error_description}")
                
                # Clear invalid tokens
                config.access_token = None
                config.refresh_token = None
                config.token_expires_at = None
                db.commit()
        
        # If we get here, we need to re-authorize
        raise Exception(
            f"Access token expired and refresh failed. "
            f"Current time: {current_time}, "
            f"Token expires at: {config.token_expires_at}, "
            f"Has refresh token: {bool(config.refresh_token)}. "
            f"User needs to re-authorize through OAuth flow."
        )
        
    except Exception as e:
        # Log the full error for debugging
        print(f"Error in get_oauth_access_token: {str(e)}")
        raise Exception(f"Failed to get OAuth access token: {str(e)}")

# Test OAuth connection
@router.post("/oauth/test-connection/{config_id}")
async def test_oauth_connection(
    config_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_active_user)
):
    """Test OAuth connection by getting user profile"""
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    
    try:
        # Get access token
        access_token = await get_oauth_access_token(config, db)
        
        # Test connection by getting user profile
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        response = requests.get(
            'https://graph.microsoft.com/v1.0/me',
            headers=headers
        )
        response.raise_for_status()
        
        user_data = response.json()
        
        return {
            "status": "success",
            "message": "Successfully connected to Microsoft365 (OAuth delegated permissions)",
            "user": {
                "email": user_data.get('mail') or user_data.get('userPrincipalName'),
                "name": user_data.get('displayName'),
                "id": user_data.get('id')
            }
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to test OAuth connection: {str(e)}"
        )

# Check OAuth token status
@router.get("/oauth/token-status/{config_id}")
async def check_oauth_token_status(
    config_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_active_user)
):
    """Check the current status of OAuth tokens"""
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    
    current_time = datetime.now()
    
    # Calculate token status
    token_status = {
        "has_access_token": bool(config.access_token),
        "has_refresh_token": bool(config.refresh_token),
        "token_expires_at": config.token_expires_at.isoformat() if config.token_expires_at else None,
        "current_time": current_time.isoformat(),
        "is_expired": False,
        "minutes_until_expiry": None,
        "needs_reauthorization": False
    }
    
    if config.token_expires_at:
        time_until_expiry = config.token_expires_at - current_time
        token_status["minutes_until_expiry"] = time_until_expiry.total_seconds() / 60
        token_status["is_expired"] = time_until_expiry.total_seconds() <= 0
        
        # Check if token will expire within 10 minutes
        if time_until_expiry.total_seconds() <= 600:  # 10 minutes
            token_status["needs_reauthorization"] = True
    
    # If no access token or refresh token, needs re-authorization
    if not config.access_token or not config.refresh_token:
        token_status["needs_reauthorization"] = True
    
    return {
        "config_id": config_id,
        "connection_name": config.connection_name,
        "user_email": config.user_email,
        "user_name": config.user_name,
        "token_status": token_status
    }

# Clear OAuth tokens (force re-authorization)
@router.post("/oauth/clear-tokens/{config_id}")
async def clear_oauth_tokens(
    config_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_active_user)
):
    """Clear OAuth tokens to force re-authorization"""
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    
    # Clear tokens
    config.access_token = None
    config.refresh_token = None
    config.token_expires_at = None
    config.user_email = None
    config.user_name = None
    config.updated_by = current_user.id
    
    db.commit()
    
    return {
        "message": "OAuth tokens cleared successfully. User needs to re-authorize.",
        "config_id": config_id
    }

# ============================================================================
# Legacy App-Only Flow (Commented Out)
# ============================================================================

# Test Microsoft365 connection (APP-ONLY - COMMENTED OUT)
# @router.post("/test-connection/{config_id}")
# async def test_microsoft365_connection(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
#     if not current_user.is_superuser:
#         raise HTTPException(status_code=403, detail="Not authorized")
#     
#     config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
#     if not config:
#         raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
#     
#     try:
#         # Initialize MSAL app
#         app = msal.ConfidentialClientApplication(
#             client_id=config.client_id,
#             client_credential=config.client_secret,
#             authority=f"https://login.microsoftonline.com/{config.tenant_id}"
#         )
# 
#         # Get token
#         result = app.acquire_token_for_client(scopes=["https://graph.microsoft.com/.default"])
#         
#         if "access_token" not in result:
#             error = result.get("error")
#             error_description = result.get("error_description")
#             raise Exception(f"Failed to acquire token: {error}, {error_description}")
# 
#         # Test connection by getting users list (application permissions)
#         headers = {
#             'Authorization': f'Bearer {result["access_token"]}',
#             'Content-Type': 'application/json'
#         }
#         
#         response = requests.get(
#             'https://graph.microsoft.com/v1.0/users',
#             headers=headers
#         )
#         response.raise_for_status()
#         
#         users_data = response.json()
#         
#         # Optionally, get the first user for display
#         first_user = users_data.get('value', [{}])[0]
#         
#         # Update config with first user info (optional)
#         config.user_email = first_user.get('mail')
#         config.user_name = first_user.get('displayName')
#         config.access_token = result["access_token"]
#         config.refresh_token = result.get("refresh_token")
#         config.token_expires_at = datetime.now() + timedelta(seconds=result.get("expires_in", 3600))
#         
#         db.commit()
#         
#         return {
#             "status": "success",
#             "message": "Successfully connected to Microsoft365 (application permissions)",
#             "user": {
#                 "email": first_user.get('mail'),
#                 "name": first_user.get('displayName')
#             }
#         }
#     except Exception as e:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail=f"Failed to connect to Microsoft365: {str(e)}"
#         )

# Get auth URL for user consent (APP-ONLY - COMMENTED OUT)
# @router.get("/auth-url/{config_id}")
# async def get_auth_url(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
#     if not current_user.is_superuser:
#         raise HTTPException(status_code=403, detail="Not authorized")
#     
#     config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
#     if not config:
#         raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
#     
#     try:
#         app = msal.ConfidentialClientApplication(
#             client_id=config.client_id,
#             client_credential=config.client_secret,
#             authority=f"https://login.microsoftonline.com/{config.tenant_id}"
#         )
#         
#         auth_url = app.get_authorization_request_url(
#             scopes=["https://graph.microsoft.com/.default"],
#             redirect_uri=config.redirect_uri,
#             state=json.dumps({"config_id": config_id})
#         )
#         
#         return {"auth_url": auth_url}
#     except Exception as e:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail=f"Failed to generate auth URL: {str(e)}"
#         )

@router.post("", response_model=Microsoft365ConfigSchema, include_in_schema=False)
async def create_microsoft365_config_no_slash(
    microsoft365_config: Microsoft365ConfigCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_microsoft365_config(microsoft365_config, db, current_user)

# ============================================================================
# OAuth Token Helper Function (NEW)
# ============================================================================

# Helper function to get Microsoft Graph access token (OAuth version)
async def get_microsoft_graph_token_oauth(config: Microsoft365Config, db: Session) -> str:
    """Get a valid OAuth access token for Microsoft Graph API"""
    return await get_oauth_access_token(config, db)

# ============================================================================
# Legacy App-Only Token Helper Function (COMMENTED OUT)
# ============================================================================

# Helper function to get Microsoft Graph access token (APP-ONLY - COMMENTED OUT)
# async def get_microsoft_graph_token(config: Microsoft365Config) -> str:
#     """Get a valid access token for Microsoft Graph API."""
#     try:
#         app = msal.ConfidentialClientApplication(
#             client_id=config.client_id,
#             client_credential=config.client_secret,
#             authority=f"https://login.microsoftonline.com/{config.tenant_id}"
#         )
# 
#         # Check if current token is still valid
#         if config.access_token and config.token_expires_at and config.token_expires_at > datetime.now():
#             return config.access_token
# 
#         # Get new token using .default scope for application permissions
#         result = app.acquire_token_for_client(scopes=["https://graph.microsoft.com/.default"])
#         
#         if "access_token" not in result:
#             error = result.get("error")
#             error_description = result.get("error_description")
#             raise Exception(f"Failed to acquire token: {error}, {error_description}")
# 
#         return result["access_token"]
#     except Exception as e:
#         raise Exception(f"Failed to get Microsoft Graph token: {str(e)}")

# ============================================================================
# Calendar Event Creation (OAuth Version)
# ============================================================================

# Create Microsoft365 Calendar Event (OAuth version)
@router.post("/oauth/calendar/events", response_model=Microsoft365CalendarEventSchema)
async def create_calendar_event_oauth(
    event: Microsoft365CalendarEventCreate,
    config_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Create calendar event using OAuth delegated permissions"""
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    
    try:
        # Get OAuth access token
        access_token = await get_oauth_access_token(config, db)
        
        # Prepare event data for Microsoft Graph
        event_data = {
            "subject": event.subject,
            "body": {
                "contentType": "HTML",
                "content": event.body or ""
            },
            "start": {
                "dateTime": event.start_time.isoformat(),
                "timeZone": "UTC"
            },
            "end": {
                "dateTime": event.end_time.isoformat(),
                "timeZone": "UTC"
            }
        }
        
        if event.attendees:
            event_data["attendees"] = [
                {
                    "emailAddress": {"address": email},
                    "type": "required"
                } for email in event.attendees
            ]
        
        if event.location:
            event_data["location"] = {
                "displayName": event.location
            }
        
        # Use /me/events for OAuth delegated permissions (creates event as the authenticated user)
        url = "https://graph.microsoft.com/v1.0/me/events?sendInvitations=true"
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        response = requests.post(
            url,
            headers=headers,
            json=event_data
        )
        
        try:
            response.raise_for_status()
        except requests.exceptions.HTTPError as http_err:
            print("Microsoft Graph error response:", response.text)
            raise
        
        created_event = response.json()
        
        # Only set meeting_url if onlineMeeting exists
        meeting_url = created_event.get('onlineMeeting', {}).get('joinUrl') if created_event.get('onlineMeeting') else None
        
        # Save to database
        db_event = Microsoft365CalendarEvent(
            config_id=config_id,
            subject=event.subject,
            body=event.body,
            start_time=event.start_time,
            end_time=event.end_time,
            attendees=event.attendees,
            location=event.location,
            is_all_day=event.is_all_day,
            show_as=event.show_as,
            microsoft365_event_id=created_event.get('id'),
            status='created',
            meeting_url=meeting_url,
            created_by=current_user.id,
            updated_by=current_user.id
        )
        db.add(db_event)
        db.commit()
        db.refresh(db_event)
        return db_event
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to create calendar event: {str(e)}"
        )

# ============================================================================
# Legacy Calendar Event Creation (APP-ONLY - COMMENTED OUT)
# ============================================================================

# Create Microsoft365 Calendar Event (APP-ONLY - COMMENTED OUT)
# @router.post("/calendar/events", response_model=Microsoft365CalendarEventSchema)
# async def create_calendar_event(
#     event: Microsoft365CalendarEventCreate,
#     config_id: int,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_active_user)
# ):
#     config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
#     if not config:
#         raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
#     try:
#         # Get access token
#         access_token = await get_microsoft_graph_token(config)
#         print("Access token:", access_token)  # Debug: print the access token
#         # Prepare event data for Microsoft Graph
#         event_data = {
#             "subject": event.subject,
#             "body": {
#                 "contentType": "HTML",
#                 "content": event.body or ""
#             },
#             "start": {
#                 "dateTime": event.start_time.isoformat(),
#                 "timeZone": "UTC"
#             },
#             "end": {
#                 "dateTime": event.end_time.isoformat(),
#                 "timeZone": "UTC"
#             }
#         }
#         if event.attendees:
#             event_data["attendees"] = [
#                 {
#                     "emailAddress": {"address": email},
#                     "type": "required"
#                 } for email in event.attendees
#             ]
#         if event.location:
#             event_data["location"] = {
#                 "displayName": event.location
#             }
#         # Use /users/{user_email}/events?sendInvitations=true for application permissions
#         user_email = config.user_email
#         url = f"https://graph.microsoft.com/v1.0/users/{user_email}/events?sendInvitations=true"
#         headers = {
#             'Authorization': f'Bearer {access_token}',
#             'Content-Type': 'application/json'
#         }
#         response = requests.post(
#             url,
#             headers=headers,
#             json=event_data
#         )
#         try:
#             response.raise_for_status()
#         except requests.exceptions.HTTPError as http_err:
#             print("Microsoft Graph error response:", response.text)
#             raise
#         created_event = response.json()
#         # Only set meeting_url if onlineMeeting exists
#         meeting_url = created_event.get('onlineMeeting', {}).get('joinUrl') if created_event.get('onlineMeeting') else None
#         # Save to database
#         db_event = Microsoft365CalendarEvent(
#             config_id=config_id,
#             subject=event.subject,
#             body=event.body,
#             start_time=event.start_time,
#             end_time=event.end_time,
#             attendees=event.attendees,
#             location=event.location,
#             is_all_day=event.is_all_day,
#             show_as=event.show_as,
#             microsoft365_event_id=created_event.get('id'),
#             status='created',
#             meeting_url=meeting_url,
#             created_by=current_user.id,
#             updated_by=current_user.id
#         )
#         db.add(db_event)
#         db.commit()
#         db.refresh(db_event)
#         return db_event
#     except Exception as e:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail=f"Failed to create calendar event: {str(e)}"
#         )

# ============================================================================
# Teams Meeting Creation (OAuth Version)
# ============================================================================

# Create Microsoft365 Teams Meeting (OAuth version)
@router.post("/oauth/teams/meetings", response_model=Microsoft365TeamsMeetingSchema)
async def create_teams_meeting_oauth(
    meeting: Microsoft365TeamsMeetingCreate,
    config_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Create Teams meeting using OAuth delegated permissions"""
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    
    try:
        # Get OAuth access token
        access_token = await get_oauth_access_token(config, db)
        
        # Prepare online meeting data for Microsoft Graph
        online_meeting_data = {
            "startDateTime": meeting.start_time.isoformat(),
            "endDateTime": (meeting.start_time + timedelta(minutes=meeting.duration_minutes)).isoformat(),
            "subject": meeting.subject
        }
        
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        response = requests.post(
            'https://graph.microsoft.com/v1.0/me/onlineMeetings',
            headers=headers,
            json=online_meeting_data
        )
        response.raise_for_status()
        
        created_meeting = response.json()
        join_url = created_meeting.get('joinUrl')
        
        # Save to database
        db_meeting = Microsoft365TeamsMeeting(
            config_id=config_id,
            subject=meeting.subject,
            body=meeting.body,
            start_time=meeting.start_time,
            duration_minutes=meeting.duration_minutes,
            attendees=meeting.attendees,
            location=meeting.location,
            allow_meeting_chat=meeting.allow_meeting_chat,
            allow_attendees_to_start=meeting.allow_attendees_to_start,
            lobby_bypass_settings=meeting.lobby_bypass_settings,
            microsoft365_meeting_id=created_meeting.get('id'),
            teams_meeting_url=join_url,
            join_url=join_url,
            status='created',
            created_by=current_user.id,
            updated_by=current_user.id
        )
        db.add(db_meeting)
        db.commit()
        db.refresh(db_meeting)
        return db_meeting
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to create Teams meeting: {str(e)}"
        )

# ============================================================================
# Legacy Teams Meeting Creation (APP-ONLY - COMMENTED OUT)
# ============================================================================

# Create Microsoft365 Teams Meeting (APP-ONLY - COMMENTED OUT)
# @router.post("/teams/meetings", response_model=Microsoft365TeamsMeetingSchema)
# async def create_teams_meeting(
#     meeting: Microsoft365TeamsMeetingCreate,
#     config_id: int,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_active_user)
# ):
#     config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
#     if not config:
#         raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
#     try:
#         # Get access token
#         access_token = await get_microsoft_graph_token(config)
#         # Prepare online meeting data for Microsoft Graph
#         online_meeting_data = {
#             "startDateTime": meeting.start_time.isoformat(),
#             "endDateTime": (meeting.start_time + timedelta(minutes=meeting.duration_minutes)).isoformat(),
#             "subject": meeting.subject
#         }
#         headers = {
#             'Authorization': f'Bearer {access_token}',
#             'Content-Type': 'application/json'
#         }
#         response = requests.post(
#             'https://graph.microsoft.com/v1.0/me/onlineMeetings',
#             headers=headers,
#             json=online_meeting_data
#         )
#         response.raise_for_status()
#         created_meeting = response.json()
#         join_url = created_meeting.get('joinUrl')
#         # Save to database
#         db_meeting = Microsoft365TeamsMeeting(
#             config_id=config_id,
#             subject=meeting.subject,
#             body=meeting.body,
#             start_time=meeting.start_time,
#             duration_minutes=meeting.duration_minutes,
#             attendees=meeting.attendees,
#             location=meeting.location,
#             allow_meeting_chat=meeting.allow_meeting_chat,
#             allow_attendees_to_start=meeting.allow_attendees_to_start,
#             lobby_bypass_settings=meeting.lobby_bypass_settings,
#             microsoft365_meeting_id=created_meeting.get('id'),
#             teams_meeting_url=join_url,
#             join_url=join_url,
#             status='created',
#             created_by=current_user.id,
#             updated_by=current_user.id
#         )
#         db.add(db_meeting)
#         db.commit()
#         db.refresh(db_meeting)
#         return db_meeting
#     except Exception as e:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail=f"Failed to create Teams meeting: {str(e)}"
#         )

# ============================================================================
# Calendar Events Retrieval (OAuth Version)
# ============================================================================

# Get Microsoft365 Calendar Events (OAuth version)
@router.get("/oauth/calendar/events")
async def get_calendar_events_oauth(
    config_id: int,
    time_min: Optional[datetime] = None,
    time_max: Optional[datetime] = None,
    max_results: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get calendar events using OAuth delegated permissions"""
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    
    try:
        # Get OAuth access token
        access_token = await get_oauth_access_token(config, db)
        
        # Set default time range if not provided
        if not time_min:
            time_min = datetime.now()
        if not time_max:
            time_max = time_min + timedelta(days=7)
        
        # Get events from Microsoft Graph using /me/events
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        params = {
            '$top': max_results,
            '$filter': f"start/dateTime ge '{time_min.isoformat()}' and end/dateTime le '{time_max.isoformat()}'",
            '$orderby': 'start/dateTime'
        }
        
        response = requests.get(
            'https://graph.microsoft.com/v1.0/me/events',
            headers=headers,
            params=params
        )
        response.raise_for_status()
        
        events_data = response.json()
        events = events_data.get('value', [])
        
        return {
            "events": events,
            "total": len(events)
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to get calendar events: {str(e)}"
        )

# ============================================================================
# Legacy Calendar Events Retrieval (APP-ONLY - COMMENTED OUT)
# ============================================================================

# Get Microsoft365 Calendar Events (APP-ONLY - COMMENTED OUT)
# @router.get("/calendar/events")
# async def get_calendar_events(
#     config_id: int,
#     time_min: Optional[datetime] = None,
#     time_max: Optional[datetime] = None,
#     max_results: int = 10,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_active_user)
# ):
#     config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
#     if not config:
#         raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
#     
#     try:
#         # Get access token
#         access_token = await get_microsoft_graph_token(config)
#         
#         # Set default time range if not provided
#         if not time_min:
#             time_min = datetime.now()
#         if not time_max:
#             time_max = time_min + timedelta(days=7)
#         
#         # Get events from Microsoft Graph
#         headers = {
#             'Authorization': f'Bearer {access_token}',
#             'Content-Type': 'application/json'
#         }
#         
#         params = {
#             '$top': max_results,
#             '$filter': f"start/dateTime ge '{time_min.isoformat()}' and end/dateTime le '{time_max.isoformat()}'",
#             '$orderby': 'start/dateTime'
#         }
#         
#         response = requests.get(
#             'https://graph.microsoft.com/v1.0/me/events',
#             headers=headers,
#             params=params
#         )
#         response.raise_for_status()
#         
#         events_data = response.json()
#         events = events_data.get('value', [])
#         
#         return {
#             "events": events,
#             "total": len(events)
#         }
#         
#     except Exception as e:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail=f"Failed to get calendar events: {str(e)}"
#         )

# ============================================================================
# Teams Meetings Retrieval (OAuth Version)
# ============================================================================

# Get Microsoft365 Teams Meetings (OAuth version)
@router.get("/oauth/teams/meetings")
async def get_teams_meetings_oauth(
    config_id: int,
    time_min: Optional[datetime] = None,
    time_max: Optional[datetime] = None,
    max_results: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get Teams meetings using OAuth delegated permissions"""
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    
    try:
        # Get OAuth access token
        access_token = await get_oauth_access_token(config, db)
        
        # Set default time range if not provided
        if not time_min:
            time_min = datetime.now()
        if not time_max:
            time_max = time_min + timedelta(days=7)
        
        # Get Teams meetings from Microsoft Graph using /me/events with online meeting filter
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        params = {
            '$top': max_results,
            '$filter': f"start/dateTime ge '{time_min.isoformat()}' and end/dateTime le '{time_max.isoformat()}' and isOnlineMeeting eq true",
            '$orderby': 'start/dateTime'
        }
        
        response = requests.get(
            'https://graph.microsoft.com/v1.0/me/events',
            headers=headers,
            params=params
        )
        response.raise_for_status()
        
        meetings_data = response.json()
        meetings = meetings_data.get('value', [])
        
        return {
            "meetings": meetings,
            "total": len(meetings)
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to get Teams meetings: {str(e)}"
        )

# ============================================================================
# Legacy Teams Meetings Retrieval (APP-ONLY - COMMENTED OUT)
# ============================================================================

# Get Microsoft365 Teams Meetings (APP-ONLY - COMMENTED OUT)
# @router.get("/teams/meetings")
# async def get_teams_meetings(
#     config_id: int,
#     time_min: Optional[datetime] = None,
#     time_max: Optional[datetime] = None,
#     max_results: int = 10,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_active_user)
# ):
#     config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
#     if not config:
#         raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
#     
#     try:
#         # Get access token
#         access_token = await get_microsoft_graph_token(config)
#         
#         # Set default time range if not provided
#         if not time_min:
#             time_min = datetime.now()
#         if not time_max:
#             time_max = time_min + timedelta(days=7)
#         
#         # Get Teams meetings from Microsoft Graph
#         headers = {
#             'Authorization': f'Bearer {access_token}',
#             'Content-Type': 'application/json'
#         }
#         
#         params = {
#             '$top': max_results,
#             '$filter': f"start/dateTime ge '{time_min.isoformat()}' and end/dateTime le '{time_max.isoformat()}' and isOnlineMeeting eq true",
#             '$orderby': 'start/dateTime'
#         }
#         
#         response = requests.get(
#             'https://graph.microsoft.com/v1.0/me/events',
#             headers=headers,
#             params=params
#         )
#         response.raise_for_status()
#         
#         meetings_data = response.json()
#         meetings = meetings_data.get('value', [])
#         
#         return {
#             "meetings": meetings,
#             "total": len(meetings)
#         }
#         
#     except Exception as e:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail=f"Failed to get Teams meetings: {str(e)}"
#         )

# ============================================================================
# Calendar Event Deletion (OAuth Version)
# ============================================================================

# Delete Microsoft365 Calendar Event (OAuth version)
@router.delete("/oauth/calendar/events/{event_id}")
async def delete_calendar_event_oauth(
    event_id: str,
    config_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Delete calendar event using OAuth delegated permissions"""
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
    
    try:
        # Get OAuth access token
        access_token = await get_oauth_access_token(config, db)
        
        # Delete event from Microsoft Graph using /me/events
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        response = requests.delete(
            f'https://graph.microsoft.com/v1.0/me/events/{event_id}',
            headers=headers
        )
        response.raise_for_status()
        
        # Update database record
        db_event = db.query(Microsoft365CalendarEvent).filter(
            Microsoft365CalendarEvent.microsoft365_event_id == event_id
        ).first()
        
        if db_event:
            db_event.status = 'cancelled'
            db_event.updated_by = current_user.id
            db.commit()
        
        return {"message": "Calendar event deleted successfully"}
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to delete calendar event: {str(e)}"
        )

# ============================================================================
# Legacy Calendar Event Deletion (APP-ONLY - COMMENTED OUT)
# ============================================================================

# Delete Microsoft365 Calendar Event (APP-ONLY - COMMENTED OUT)
# @router.delete("/calendar/events/{event_id}")
# async def delete_calendar_event(
#     event_id: str,
#     config_id: int,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_active_user)
# ):
#     config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
#     if not config:
#         raise HTTPException(status_code=404, detail="Microsoft365 configuration not found")
#     
#     try:
#         # Get access token
#         access_token = await get_microsoft_graph_token(config)
#         
#         # Delete event from Microsoft Graph
#         headers = {
#             'Authorization': f'Bearer {access_token}',
#             'Content-Type': 'application/json'
#         }
#         
#         response = requests.delete(
#             f'https://graph.microsoft.com/v1.0/me/events/{event_id}',
#             headers=headers
#         )
#         response.raise_for_status()
#         
#         # Update database record
#         db_event = db.query(Microsoft365CalendarEvent).filter(
#             Microsoft365CalendarEvent.microsoft365_event_id == event_id
#         ).first()
#         
#         if db_event:
#             db_event.status = 'cancelled'
#             db_event.updated_by = current_user.id
#             db.commit()
#         
#         return {"message": "Calendar event deleted successfully"}
#         
#     except Exception as e:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail=f"Failed to delete calendar event: {str(e)}"
#         ) 