import logging
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
import requests
import time
from backend.database import get_db
from ..models import ApolloSearchConfig
from backend.shared_models import User
from ..schemas import (
    ApolloSearchConfigCreate, 
    ApolloSearchConfigUpdate, 
    ApolloSearchConfig as ApolloSearchConfigSchema,
    ApolloSearchRequest,
    ApolloSearchResponse,
    ApolloEnrichRequest,
    ApolloEnrichResponse
)
from backend.auth import get_current_user, get_current_active_user

router = APIRouter(
    tags=["apollo_search"]
)

logger = logging.getLogger(__name__)

@router.get("/config", response_model=List[ApolloSearchConfigSchema])
def get_apollo_search_configs(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Get all Apollo Search configurations"""
    configs = db.query(ApolloSearchConfig).all()
    return configs

@router.get("/config/{config_id}", response_model=ApolloSearchConfigSchema)
def get_apollo_search_config(config_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Get a specific Apollo Search configuration"""
    config = db.query(ApolloSearchConfig).filter(ApolloSearchConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Apollo Search configuration not found")
    return config

@router.post("/config", response_model=ApolloSearchConfigSchema)
def create_apollo_search_config(config: ApolloSearchConfigCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Create a new Apollo Search configuration"""
    db_config = ApolloSearchConfig(
        **config.dict(),
        created_by=current_user.id,
        updated_by=current_user.id
    )
    db.add(db_config)
    db.commit()
    db.refresh(db_config)
    return db_config

@router.put("/config/{config_id}", response_model=ApolloSearchConfigSchema)
def update_apollo_search_config(config_id: int, config: ApolloSearchConfigUpdate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Update an existing Apollo Search configuration"""
    db_config = db.query(ApolloSearchConfig).filter(ApolloSearchConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="Apollo Search configuration not found")
    
    for key, value in config.dict().items():
        setattr(db_config, key, value)
    
    db_config.updated_by = current_user.id
    db.commit()
    db.refresh(db_config)
    return db_config

@router.delete("/config/{config_id}")
def delete_apollo_search_config(config_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Delete an Apollo Search configuration"""
    db_config = db.query(ApolloSearchConfig).filter(ApolloSearchConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="Apollo Search configuration not found")
    
    db.delete(db_config)
    db.commit()
    return {"message": "Apollo Search configuration deleted successfully"}

@router.post("/test-connection/{config_id}")
def test_apollo_search_connection(config_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Test the Apollo Search connection using a specific configuration"""
    config = db.query(ApolloSearchConfig).filter(ApolloSearchConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Apollo Search configuration not found")
    
    try:
        # Test connection by making a simple search request
        headers = {
            'X-API-KEY': config.api_key,
            'Content-Type': 'application/json'
        }
        
        # Simple test query
        test_data = {
            "api_key": config.api_key,
            "page": 1,
            "per_page": 1,
            "q_organization_domains": ["example.com"]  # Use a test domain
        }
        
        response = requests.post(
            f'{config.base_url}/people/search',
            headers=headers,
            json=test_data,
            timeout=30
        )
        
        if response.status_code == 200:
            return {
                "status": "success",
                "message": "Successfully connected to Apollo Search API",
                "rate_limit_remaining": response.headers.get('X-RateLimit-Remaining', 'Unknown')
            }
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Apollo Search API returned status {response.status_code}: {response.text}"
            )
            
    except requests.exceptions.RequestException as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to connect to Apollo Search API: {str(e)}"
        )

@router.post("/search", response_model=ApolloSearchResponse)
def search_people(search_request: ApolloSearchRequest, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Search for people using Apollo Search API"""
    # Get the active configuration
    config = db.query(ApolloSearchConfig).filter(ApolloSearchConfig.is_active == True).first()
    if not config:
        raise HTTPException(status_code=404, detail="No active Apollo Search configuration found")
    
    try:
        headers = {
            'X-API-KEY': config.api_key,
            'Content-Type': 'application/json'
        }
        
        # Prepare search parameters
        search_data = {
            "api_key": config.api_key,
            "page": search_request.page,
            "per_page": search_request.per_page,
            "q_titles": search_request.titles,
            "q_departments": search_request.departments,
            "q_seniority_levels": search_request.seniority_levels,
            "q_locations": search_request.locations,
            "contact_email_status": search_request.contact_email_status
        }
        
        # Handle the main query intelligently
        if search_request.query:
            query = search_request.query.strip()
            
            # Check if query looks like a domain (contains .com, .org, .net, etc.)
            if any(ext in query.lower() for ext in ['.com', '.org', '.net', '.edu', '.gov', '.io', '.co', '.uk', '.de', '.fr']):
                # Treat as domain search
                search_data["q_organization_domains"] = [query]
            elif ' ' in query and len(query.split()) >= 2:
                # Likely a person name (first and last name)
                name_parts = query.split()
                search_data["q_first_name"] = name_parts[0]
                search_data["q_last_name"] = name_parts[-1]
                if len(name_parts) > 2:
                    # Handle middle names
                    search_data["q_first_name"] = ' '.join(name_parts[:-1])
                    search_data["q_last_name"] = name_parts[-1]
            else:
                # Single word - could be first name, last name, or company name
                # Try as first name first, then fallback to company search
                search_data["q_first_name"] = query
                
                # Also try as organization name for broader results
                search_data["q_organization_names"] = [query]
        
        # Add organization domains from filters if provided
        if search_request.organization_domains:
            if "q_organization_domains" in search_data:
                search_data["q_organization_domains"].extend(search_request.organization_domains)
            else:
                search_data["q_organization_domains"] = search_request.organization_domains
        
        # Remove None values and empty lists
        search_data = {k: v for k, v in search_data.items() if v is not None and v != []}
        
        response = requests.post(
            f'{config.base_url}/people/search',
            headers=headers,
            json=search_data,
            timeout=30
        )
        
        if response.status_code == 200:
            data = response.json()
            return ApolloSearchResponse(
                people=data.get('people', []),
                pagination=data.get('pagination', {}),
                total_count=data.get('pagination', {}).get('total_entries', 0)
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Apollo Search API error: {response.text}"
            )
            
    except requests.exceptions.RequestException as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to search Apollo API: {str(e)}"
        )

@router.post("/enrich", response_model=ApolloEnrichResponse)
def enrich_person(enrich_request: ApolloEnrichRequest, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Enrich person data using Apollo Search API"""
    # Get the active configuration
    config = db.query(ApolloSearchConfig).filter(ApolloSearchConfig.is_active == True).first()
    if not config:
        raise HTTPException(status_code=404, detail="No active Apollo Search configuration found")
    
    try:
        headers = {
            'X-API-KEY': config.api_key,
            'Content-Type': 'application/json'
        }
        
        # Prepare enrich parameters
        enrich_data = {
            "api_key": config.api_key
        }
        
        if enrich_request.email:
            enrich_data["email"] = enrich_request.email
        elif enrich_request.domain and enrich_request.first_name and enrich_request.last_name:
            enrich_data.update({
                "domain": enrich_request.domain,
                "first_name": enrich_request.first_name,
                "last_name": enrich_request.last_name
            })
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Either email or domain + first_name + last_name must be provided"
            )
        
        response = requests.post(
            f'{config.base_url}/people/match',
            headers=headers,
            json=enrich_data,
            timeout=30
        )
        
        if response.status_code == 200:
            data = response.json()
            return ApolloEnrichResponse(
                person=data.get('person'),
                organization=data.get('organization')
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Apollo Enrich API error: {response.text}"
            )
            
    except requests.exceptions.RequestException as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to enrich data from Apollo API: {str(e)}"
        )

@router.get("/organizations/search")
def search_organizations(query: str, page: int = 1, per_page: int = 25, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Search for organizations using Apollo Search API"""
    # Get the active configuration
    config = db.query(ApolloSearchConfig).filter(ApolloSearchConfig.is_active == True).first()
    if not config:
        raise HTTPException(status_code=404, detail="No active Apollo Search configuration found")
    
    try:
        headers = {
            'X-API-KEY': config.api_key,
            'Content-Type': 'application/json'
        }
        
        # Handle query intelligently for organization search
        query = query.strip()
        search_data = {
            "api_key": config.api_key,
            "page": page,
            "per_page": per_page
        }
        
        # Check if query looks like a domain
        if any(ext in query.lower() for ext in ['.com', '.org', '.net', '.edu', '.gov', '.io', '.co', '.uk', '.de', '.fr']):
            search_data["q_organization_domains"] = [query]
        else:
            # Treat as organization name search
            search_data["q_organization_names"] = [query]
        
        response = requests.post(
            f'{config.base_url}/organizations/search',
            headers=headers,
            json=search_data,
            timeout=30
        )
        
        if response.status_code == 200:
            return response.json()
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Apollo Organization Search API error: {response.text}"
            )
            
    except requests.exceptions.RequestException as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to search organizations from Apollo API: {str(e)}"
        )

@router.get("/rate-limits")
def get_rate_limits(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Get current rate limit information"""
    config = db.query(ApolloSearchConfig).filter(ApolloSearchConfig.is_active == True).first()
    if not config:
        raise HTTPException(status_code=404, detail="No active Apollo Search configuration found")
    
    try:
        headers = {
            'X-API-KEY': config.api_key,
            'Content-Type': 'application/json'
        }
        
        # Make a simple request to get rate limit headers
        response = requests.get(
            f'{config.base_url}/people/search',
            headers=headers,
            params={"api_key": config.api_key, "page": 1, "per_page": 1},
            timeout=10
        )
        
        return {
            "rate_limit_remaining": response.headers.get('X-RateLimit-Remaining', 'Unknown'),
            "rate_limit_reset": response.headers.get('X-RateLimit-Reset', 'Unknown'),
            "rate_limit_limit": response.headers.get('X-RateLimit-Limit', 'Unknown')
        }
        
    except requests.exceptions.RequestException as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to get rate limits: {str(e)}"
        ) 