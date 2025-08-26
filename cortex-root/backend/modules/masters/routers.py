from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from backend.modules.masters.models import ResState, ResCountry
from backend.modules.masters.schemas import StateCreate, StateUpdate, StateResponse, CountryResponse
from backend.auth import get_current_user
from backend.shared_models import User

router = APIRouter(prefix="/api/masters", tags=["masters"])

# Get all states
@router.get("/states", response_model=List[StateResponse])
def get_states(
    skip: int = 0,
    limit: int = 100,
    active_only: bool = False,
    country_id: Optional[int] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get all states with optional filtering"""
    query = db.query(ResState).join(ResCountry)
    
    if active_only:
        query = query.filter(ResState.active == True)
    
    if country_id:
        query = query.filter(ResState.country_id == country_id)
    
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (ResState.name.ilike(search_term)) |
            (ResState.code.ilike(search_term)) |
            (ResCountry.name.ilike(search_term)) |
            (ResCountry.code.ilike(search_term))
        )
    
    states = query.offset(skip).limit(limit).all()
    
    # Build response with country_name and country_code
    result = []
    for state in states:
        country = state.country
        country_name = None
        
        # Handle JSONB name field (assuming English fallback)
        if hasattr(country, "name"):
            if isinstance(country.name, dict):
                country_name = country.name.get("en") or next(iter(country.name.values()), None)
            else:
                country_name = country.name
        
        result.append({
            "id": state.id,
            "name": state.name,
            "code": state.code,
            "country_id": state.country_id,
            "active": state.active,
            "create_uid": state.create_uid,
            "write_uid": state.write_uid,
            "create_date": state.create_date,
            "write_date": state.write_date,
            "country_name": country_name,
            "country_code": country.code if country else None,
        })
    
    return result

# Get state by ID
@router.get("/states/{state_id}", response_model=StateResponse)
def get_state(
    state_id: int,
    db: Session = Depends(get_db)
):
    """Get a specific state by ID"""
    state = db.query(ResState).join(ResCountry).filter(ResState.id == state_id).first()
    if not state:
        raise HTTPException(status_code=404, detail="State not found")
    
    # Build response with country information
    country = state.country
    country_name = None
    
    # Handle JSONB name field (assuming English fallback)
    if hasattr(country, "name"):
        if isinstance(country.name, dict):
            country_name = country.name.get("en") or next(iter(country.name.values()), None)
        else:
            country_name = country.name
    
    return {
        "id": state.id,
        "name": state.name,
        "code": state.code,
        "country_id": state.country_id,
        "active": state.active,
        "create_uid": state.create_uid,
        "write_uid": state.write_uid,
        "create_date": state.create_date,
        "write_date": state.write_date,
        "country_name": country_name,
        "country_code": country.code if country else None,
    }

# Create new state
@router.post("/states", response_model=StateResponse, status_code=status.HTTP_201_CREATED)
def create_state(
    state: StateCreate,
    db: Session = Depends(get_db)
):
    """Create a new state"""
    print(f"Received state creation request: {state}")  # Debug log
    
    # Check if country exists
    country = db.query(ResCountry).filter(ResCountry.id == state.country_id).first()
    if not country:
        print(f"Country not found with ID: {state.country_id}")  # Debug log
        raise HTTPException(status_code=404, detail="Country not found")
    
    # Check if state name already exists for this country
    existing_state = db.query(ResState).filter(
        ResState.name == state.name,
        ResState.country_id == state.country_id
    ).first()
    if existing_state:
        print(f"State name {state.name} already exists for country {state.country_id}")  # Debug log
        raise HTTPException(status_code=400, detail="State name already exists for this country")
    
    # Get country code to use as state code
    country = db.query(ResCountry).filter(ResCountry.id == state.country_id).first()
    if not country:
        print(f"Country not found with ID: {state.country_id}")  # Debug log
        raise HTTPException(status_code=404, detail="Country not found")
    
    country_code = country.code or ''
    if not country_code:
        print(f"Country {country.id} has no code")  # Debug log
        raise HTTPException(status_code=400, detail="Selected country has no code")
    
    # Check if state code already exists for this country
    existing_state_code = db.query(ResState).filter(
        ResState.code == country_code,
        ResState.country_id == state.country_id
    ).first()
    if existing_state_code:
        print(f"State code {country_code} already exists for country {state.country_id}")  # Debug log
        raise HTTPException(status_code=400, detail="State code already exists for this country")
    
    try:
        db_state = ResState(
            name=state.name,
            code=country_code.upper(),
            country_id=state.country_id,
            active=state.active,
            create_uid=None, # Removed current_user.id
            write_uid=None # Removed current_user.id
        )
        
        print(f"Creating state object: {db_state}")  # Debug log
        
        db.add(db_state)
        db.commit()
        db.refresh(db_state)
        
        print(f"State created successfully with ID: {db_state.id}")  # Debug log
        return db_state
    except Exception as e:
        print(f"Error creating state: {str(e)}")  # Debug log
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error creating state: {str(e)}")

# Update state
@router.put("/states/{state_id}", response_model=StateResponse)
def update_state(
    state_id: int,
    state_update: StateUpdate,
    db: Session = Depends(get_db)
):
    """Update an existing state"""
    db_state = db.query(ResState).filter(ResState.id == state_id).first()
    if not db_state:
        raise HTTPException(status_code=404, detail="State not found")
    
    # Check if country exists if country_id is being updated
    if state_update.country_id is not None:
        country = db.query(ResCountry).filter(ResCountry.id == state_update.country_id).first()
        if not country:
            raise HTTPException(status_code=404, detail="Country not found")
    
    # Check if state name already exists for this country
    if state_update.name is not None:
        existing_state = db.query(ResState).filter(
            ResState.name == state_update.name,
            ResState.country_id == state_update.country_id or db_state.country_id,
            ResState.id != state_id
        ).first()
        if existing_state:
            raise HTTPException(status_code=400, detail="State name already exists for this country")
    
    # If country_id is being updated, get the new country code
    if state_update.country_id is not None:
        new_country = db.query(ResCountry).filter(ResCountry.id == state_update.country_id).first()
        if new_country and new_country.code:
            # Check if the new country code already exists as a state code
            existing_state_code = db.query(ResState).filter(
                ResState.code == new_country.code.upper(),
                ResState.country_id == state_update.country_id,
                ResState.id != state_id
            ).first()
            if existing_state_code:
                raise HTTPException(status_code=400, detail="State code already exists for this country")
    
    # Update fields
    update_data = state_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        if field == "country_id" and value:
            # Update country_id and also update the code to match the new country
            setattr(db_state, field, value)
            new_country = db.query(ResCountry).filter(ResCountry.id == value).first()
            if new_country and new_country.code:
                setattr(db_state, "code", new_country.code.upper())
        else:
            setattr(db_state, field, value)
    
    db_state.write_uid = None # Removed current_user.id
    db.commit()
    db.refresh(db_state)
    return db_state

# Delete state
@router.delete("/states/{state_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_state(
    state_id: int,
    db: Session = Depends(get_db)
):
    """Delete a state"""
    db_state = db.query(ResState).filter(ResState.id == state_id).first()
    if not db_state:
        raise HTTPException(status_code=404, detail="State not found")
    
    db.delete(db_state)
    db.commit()
    return None

# Toggle state active status
@router.patch("/states/{state_id}/toggle", response_model=StateResponse)
def toggle_state_status(
    state_id: int,
    db: Session = Depends(get_db)
):
    """Toggle the active status of a state"""
    db_state = db.query(ResState).filter(ResState.id == state_id).first()
    if not db_state:
        raise HTTPException(status_code=404, detail="State not found")
    
    db_state.active = not db_state.active
    db_state.write_uid = None # Removed current_user.id
    db.commit()
    db.refresh(db_state)
    return db_state

# Get all countries (for dropdown)
@router.get("/countries", response_model=List[CountryResponse])
def get_countries(
    active_only: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all countries for dropdown selection"""
    query = db.query(ResCountry)
    
    if active_only:
        query = query.filter(ResCountry.active == True)
    
    countries = query.order_by(ResCountry.name).all()
    return countries

# Test endpoint to verify API is working
@router.get("/test", response_model=dict)
def test_endpoint():
    """Test endpoint to verify the masters API is working"""
    return {"message": "Masters API is working", "timestamp": "2024-01-01T00:00:00Z"} 