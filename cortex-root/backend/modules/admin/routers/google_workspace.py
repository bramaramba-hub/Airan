import logging
import json
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
import requests
import urllib.parse
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from google.auth.transport.requests import Request as GoogleRequest
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from backend.database import get_db
from ..models import GoogleWorkspaceConfig, GoogleCalendarEvent, GoogleMeet
from backend.shared_models import User
from ..schemas import (
    GoogleWorkspaceConfigCreate, 
    GoogleWorkspaceConfigUpdate, 
    GoogleWorkspaceConfig as GoogleWorkspaceConfigSchema,
    GoogleCalendarEventCreate,
    GoogleCalendarEvent as GoogleCalendarEventSchema,
    GoogleMeetCreate,
    GoogleMeet as GoogleMeetSchema
)
from backend.auth import get_current_active_user

router = APIRouter(
    tags=["google-workspace"]
)

# Google Workspace OAuth scopes
GOOGLE_SCOPES = [
    'https://www.googleapis.com/auth/calendar',
    'https://www.googleapis.com/auth/calendar.events',
    'https://www.googleapis.com/auth/calendar.readonly',
    'https://www.googleapis.com/auth/calendar.settings.readonly'
]

# Get all Google Workspace configs (admin only)
@router.get("/config", response_model=List[GoogleWorkspaceConfigSchema])
async def get_google_workspace_configs(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    return db.query(GoogleWorkspaceConfig).order_by(GoogleWorkspaceConfig.id.desc()).all()

# Get a specific Google Workspace config (admin only)
@router.get("/config/{config_id}", response_model=GoogleWorkspaceConfigSchema)
async def get_google_workspace_config(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    config = db.query(GoogleWorkspaceConfig).filter(GoogleWorkspaceConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Google Workspace configuration not found")
    return config

# Create Google Workspace config (admin only)
@router.post("/config", response_model=GoogleWorkspaceConfigSchema)
async def create_google_workspace_config(config: GoogleWorkspaceConfigCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_config = GoogleWorkspaceConfig(
        **config.dict(),
        created_by=current_user.id,
        updated_by=current_user.id
    )
    db.add(db_config)
    db.commit()
    db.refresh(db_config)
    return db_config

# Update Google Workspace config (admin only)
@router.put("/config/{config_id}", response_model=GoogleWorkspaceConfigSchema)
async def update_google_workspace_config(config_id: int, config: GoogleWorkspaceConfigUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_config = db.query(GoogleWorkspaceConfig).filter(GoogleWorkspaceConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="Google Workspace configuration not found")
    
    for key, value in config.dict().items():
        setattr(db_config, key, value)
    
    db_config.updated_by = current_user.id
    db.commit()
    db.refresh(db_config)
    return db_config

# Delete Google Workspace config (admin only)
@router.delete("/config/{config_id}")
async def delete_google_workspace_config(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_config = db.query(GoogleWorkspaceConfig).filter(GoogleWorkspaceConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="Google Workspace configuration not found")
    db.delete(db_config)
    db.commit()
    return {"message": "Google Workspace configuration deleted successfully"}

# Test Google Workspace connection
@router.post("/test-connection/{config_id}")
async def test_google_workspace_connection(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    config = db.query(GoogleWorkspaceConfig).filter(GoogleWorkspaceConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Google Workspace configuration not found")
    
    try:
        # Create credentials object
        credentials = Credentials(
            token=config.access_token,
            refresh_token=config.refresh_token,
            token_uri="https://oauth2.googleapis.com/token",
            client_id=config.client_id,
            client_secret=config.client_secret,
            scopes=GOOGLE_SCOPES
        )
        
        # Refresh token if expired
        if credentials.expired and credentials.refresh_token:
            credentials.refresh(GoogleRequest())
            config.access_token = credentials.token
            config.refresh_token = credentials.refresh_token
            config.token_expires_at = credentials.expiry
        
        # Test Calendar API
        calendar_service = build('calendar', 'v3', credentials=credentials)
        calendar_list = calendar_service.calendarList().list().execute()
        
        # Get user info
        user_info = calendar_service.calendarList().get(calendarId='primary').execute()
        
        # Update config with user info
        config.user_email = user_info.get('id')
        config.user_name = user_info.get('summary')
        config.access_token = credentials.token
        config.refresh_token = credentials.refresh_token
        config.token_expires_at = credentials.expiry
        
        db.commit()
        
        return {
            "status": "success",
            "message": "Successfully connected to Google Workspace",
            "user": {
                "email": user_info.get('id'),
                "name": user_info.get('summary')
            },
            "calendars": len(calendar_list.get('items', []))
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to connect to Google Workspace: {str(e)}"
        )

# Get auth URL for user consent
@router.get("/auth-url/{config_id}")
async def get_auth_url(config_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    config = db.query(GoogleWorkspaceConfig).filter(GoogleWorkspaceConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Google Workspace configuration not found")
    
    try:
        # Create OAuth flow
        flow = Flow.from_client_config(
            {
                "web": {
                    "client_id": config.client_id,
                    "client_secret": config.client_secret,
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token",
                    "redirect_uris": [config.redirect_uri]
                }
            },
            scopes=GOOGLE_SCOPES
        )
        
        flow.redirect_uri = config.redirect_uri
        
        # Generate authorization URL
        auth_url, _ = flow.authorization_url(
            access_type='offline',
            include_granted_scopes='true',
            state=json.dumps({"config_id": config_id})
        )
        
        return {"auth_url": auth_url}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to generate auth URL: {str(e)}"
        )

# Handle OAuth callback
@router.get("/auth/callback")
async def handle_oauth_callback(
    code: str,
    state: str,
    db: Session = Depends(get_db)
):
    import traceback
    try:
        state_data = json.loads(state)
        config_id = state_data.get("config_id")
        
        config = db.query(GoogleWorkspaceConfig).filter(GoogleWorkspaceConfig.id == config_id).first()
        if not config:
            raise HTTPException(status_code=404, detail="Google Workspace configuration not found")
        
        # Create OAuth flow
        flow = Flow.from_client_config(
            {
                "web": {
                    "client_id": config.client_id,
                    "client_secret": config.client_secret,
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token",
                    "redirect_uris": [config.redirect_uri]
                }
            },
            scopes=GOOGLE_SCOPES
        )
        
        flow.redirect_uri = config.redirect_uri
        
        # Exchange code for tokens
        flow.fetch_token(code=code)
        credentials = flow.credentials
        
        # Update config with tokens
        config.access_token = credentials.token
        config.refresh_token = credentials.refresh_token
        config.token_expires_at = credentials.expiry
        
        # Get user info
        calendar_service = build('calendar', 'v3', credentials=credentials)
        user_info = calendar_service.calendarList().get(calendarId='primary').execute()
        
        config.user_email = user_info.get('id')
        config.user_name = user_info.get('summary')
        
        db.commit()
        
        return {
            "status": "success",
            "message": "Successfully authenticated with Google Workspace",
            "user": {
                "email": user_info.get('id'),
                "name": user_info.get('summary')
            }
        }
    except Exception as e:
        print("Exception in Google OAuth callback:", flush=True)
        print(traceback.format_exc(), flush=True)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to complete authentication: {str(e)}"
        )

# Create Google Calendar Event
@router.post("/calendar/events", response_model=GoogleCalendarEventSchema)
async def create_calendar_event(
    event: GoogleCalendarEventCreate,
    config_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    config = db.query(GoogleWorkspaceConfig).filter(GoogleWorkspaceConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Google Workspace configuration not found")
    
    try:
        # Create credentials object
        credentials = Credentials(
            token=config.access_token,
            refresh_token=config.refresh_token,
            token_uri="https://oauth2.googleapis.com/token",
            client_id=config.client_id,
            client_secret=config.client_secret,
            scopes=GOOGLE_SCOPES
        )
        
        # Refresh token if expired
        if credentials.expired and credentials.refresh_token:
            credentials.refresh(GoogleRequest())
            config.access_token = credentials.token
            config.refresh_token = credentials.refresh_token
            config.token_expires_at = credentials.expiry
            db.commit()
        
        # Build calendar service
        calendar_service = build('calendar', 'v3', credentials=credentials)
        
        # Prepare event data
        event_data = {
            'summary': event.summary,
            'description': event.description,
            'start': {
                'dateTime': event.start_time.isoformat(),
                'timeZone': 'UTC',
            },
            'end': {
                'dateTime': event.end_time.isoformat(),
                'timeZone': 'UTC',
            },
        }
        
        if event.attendees:
            event_data['attendees'] = [{'email': email} for email in event.attendees]
        
        if event.location:
            event_data['location'] = event.location
        
        # Create event in Google Calendar
        created_event = calendar_service.events().insert(
            calendarId='primary',
            body=event_data,
            conferenceDataVersion=1 if event.meeting_link else 0,
            sendUpdates='all'  # Send email notifications to all attendees
        ).execute()
        
        # Save to database
        db_event = GoogleCalendarEvent(
            summary=event.summary,
            description=event.description,
            start_time=event.start_time,
            end_time=event.end_time,
            attendees=event.attendees,
            location=event.location,
            meeting_link=event.meeting_link,
            google_event_id=created_event.get('id'),
            status='created',
            meeting_url=created_event.get('hangoutLink'),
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

# Create Google Meet
@router.post("/meets", response_model=GoogleMeetSchema)
async def create_google_meet(
    meet: GoogleMeetCreate,
    config_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    config = db.query(GoogleWorkspaceConfig).filter(GoogleWorkspaceConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Google Workspace configuration not found")
    
    try:
        # Create credentials object
        credentials = Credentials(
            token=config.access_token,
            refresh_token=config.refresh_token,
            token_uri="https://oauth2.googleapis.com/token",
            client_id=config.client_id,
            client_secret=config.client_secret,
            scopes=GOOGLE_SCOPES
        )
        
        # Refresh token if expired
        if credentials.expired and credentials.refresh_token:
            credentials.refresh(GoogleRequest())
            config.access_token = credentials.token
            config.refresh_token = credentials.refresh_token
            config.token_expires_at = credentials.expiry
            db.commit()
        
        # Build calendar service
        calendar_service = build('calendar', 'v3', credentials=credentials)
        
        # Calculate end time
        end_time = meet.start_time + timedelta(minutes=meet.duration_minutes)
        
        # Prepare event data with Meet integration
        event_data = {
            'summary': meet.title,
            'description': meet.description,
            'start': {
                'dateTime': meet.start_time.isoformat(),
                'timeZone': 'UTC',
            },
            'end': {
                'dateTime': end_time.isoformat(),
                'timeZone': 'UTC',
            },
            'conferenceData': {
                'createRequest': {
                    'requestId': f"meet_{datetime.now().timestamp()}",
                    'conferenceSolutionKey': {
                        'type': 'hangoutsMeet'
                    }
                }
            }
        }
        
        if meet.attendees:
            event_data['attendees'] = [{'email': email} for email in meet.attendees]
        
        # Create event with Meet in Google Calendar
        created_event = calendar_service.events().insert(
            calendarId='primary',
            body=event_data,
            conferenceDataVersion=1,
            sendUpdates='all'  # Send email notifications to all attendees
        ).execute()
        
        # Save to database
        db_meet = GoogleMeet(
            title=meet.title,
            description=meet.description,
            start_time=meet.start_time,
            duration_minutes=meet.duration_minutes,
            attendees=meet.attendees,
            google_meet_id=created_event.get('conferenceData', {}).get('entryPoints', [{}])[0].get('entryPoint'),
            meet_url=created_event.get('hangoutLink'),
            status='created',
            created_by=current_user.id,
            updated_by=current_user.id
        )
        
        db.add(db_meet)
        db.commit()
        db.refresh(db_meet)
        
        return db_meet
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to create Google Meet: {str(e)}"
        )

# Get calendar events
@router.get("/calendar/events")
async def get_calendar_events(
    config_id: int,
    time_min: Optional[datetime] = None,
    time_max: Optional[datetime] = None,
    max_results: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    config = db.query(GoogleWorkspaceConfig).filter(GoogleWorkspaceConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Google Workspace configuration not found")
    
    try:
        # Create credentials object
        credentials = Credentials(
            token=config.access_token,
            refresh_token=config.refresh_token,
            token_uri="https://oauth2.googleapis.com/token",
            client_id=config.client_id,
            client_secret=config.client_secret,
            scopes=GOOGLE_SCOPES
        )
        
        # Refresh token if expired
        if credentials.expired and credentials.refresh_token:
            credentials.refresh(GoogleRequest())
            config.access_token = credentials.token
            config.refresh_token = credentials.refresh_token
            config.token_expires_at = credentials.expiry
            db.commit()
        
        # Build calendar service
        calendar_service = build('calendar', 'v3', credentials=credentials)
        
        # Set default time range if not provided
        if not time_min:
            time_min = datetime.now()
        if not time_max:
            time_max = time_min + timedelta(days=7)
        
        # Get events from Google Calendar
        events_result = calendar_service.events().list(
            calendarId='primary',
            timeMin=time_min.isoformat() + 'Z',
            timeMax=time_max.isoformat() + 'Z',
            maxResults=max_results,
            singleEvents=True,
            orderBy='startTime'
        ).execute()
        
        events = events_result.get('items', [])
        
        return {
            "events": events,
            "total": len(events)
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to get calendar events: {str(e)}"
        )

@router.post("", response_model=GoogleWorkspaceConfigSchema, include_in_schema=False)
async def create_google_workspace_config_no_slash(
    google_workspace_config: GoogleWorkspaceConfigCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_google_workspace_config(google_workspace_config, db, current_user) 