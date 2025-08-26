from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from backend.modules.crm.models import CrmTeam, CrmLead
from backend.modules.crm.schemas import CrmTeamCreate, CrmTeamUpdate
from backend.shared_models import User, Tenant
from backend.auth import get_current_user
from sqlalchemy import func, distinct
import jwt

router = APIRouter()

def get_tenant_id_from_token(request: Request) -> Optional[int]:
    """Extract tenant_id from JWT token in Authorization header"""
    try:
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return None
        
        token = auth_header.split(' ')[1]
        # Decode token without verification for now (you may want to add proper secret)
        payload = jwt.decode(token, options={"verify_signature": False})
        return payload.get('tenant_id')
    except Exception:
        return None

@router.get("/domain-options", tags=["CRM Teams"])
def get_domain_options(db: Session = Depends(get_db), request: Request = None):
    """Get available domain options for lead assignment rules"""
    try:
        # Try to get tenant_id from token for filtering
        tenant_id = get_tenant_id_from_token(request) if request else None
        
        query = db.query(CrmLead)
        if tenant_id:
            query = query.filter(CrmLead.company_id == tenant_id)
        
        # Import the state and country models
        from backend.modules.masters.models import ResState, ResCountry
        
        # Get unique states with names
        try:
            # First, let's see what state_ids exist in CrmLead
            lead_states = db.query(distinct(CrmLead.state_id)).filter(CrmLead.state_id.isnot(None)).all()
            print(f"DEBUG: Found state_ids in CrmLead: {lead_states}")
            
            # Let's also check what states exist in ResState
            all_states = db.query(ResState.id, ResState.name).all()
            print(f"DEBUG: All states in ResState: {all_states}")
            
            states_query = db.query(CrmLead.state_id, ResState.name).join(
                ResState, CrmLead.state_id == ResState.id, isouter=True
            ).filter(CrmLead.state_id.isnot(None)).distinct()
            
            print(f"DEBUG: States query result: {states_query.all()}")
            
            state_values = []
            for state_id, state_name in states_query.all():
                if state_id and state_name:
                    state_values.append({
                        "id": state_id,
                        "name": state_name
                    })
            
            print(f"DEBUG: Final state_values: {state_values}")
            
            # If no states found from leads, show all available states
            if not state_values:
                print("DEBUG: No states found from leads, showing all available states")
                all_states = db.query(ResState.id, ResState.name).all()
                for state_id, state_name in all_states:
                    if state_id and state_name:
                        state_values.append({
                            "id": state_id,
                            "name": state_name
                        })
                print(f"DEBUG: All available states: {state_values}")
        except Exception as e:
            print(f"Error getting states: {e}")
            state_values = []
        
        # Get unique industries
        try:
            industries = db.query(distinct(CrmLead.industry)).filter(CrmLead.industry.isnot(None)).all()
            industry_values = [industry[0] for industry in industries if industry[0]]
        except Exception as e:
            print(f"Error getting industries: {e}")
            industry_values = []
        
        # Get unique cities
        try:
            cities = db.query(distinct(CrmLead.city)).filter(CrmLead.city.isnot(None)).all()
            city_values = [city[0] for city in cities if city[0]]
        except Exception as e:
            print(f"Error getting cities: {e}")
            city_values = []
        
        # Get unique countries with names
        try:
            countries_query = db.query(CrmLead.country_id, ResCountry.name).join(
                ResCountry, CrmLead.country_id == ResCountry.id, isouter=True
            ).filter(CrmLead.country_id.isnot(None)).distinct()
            
            country_values = []
            for country_id, country_name in countries_query.all():
                if country_id and country_name:
                    country_values.append({
                        "id": country_id,
                        "name": country_name
                    })
            
            # If no countries found from leads, show all available countries
            if not country_values:
                print("DEBUG: No countries found from leads, showing all available countries")
                all_countries = db.query(ResCountry.id, ResCountry.name).all()
                for country_id, country_name in all_countries:
                    if country_id and country_name:
                        country_values.append({
                            "id": country_id,
                            "name": country_name
                        })
                print(f"DEBUG: All available countries: {country_values}")
        except Exception as e:
            print(f"Error getting countries: {e}")
            country_values = []
        
        return {
            "domain_options": [
                {
                    "field": "state_id",
                    "label": "State",
                    "type": "foreign_key",
                    "values": state_values
                },
                {
                    "field": "industry",
                    "label": "Industry", 
                    "type": "string",
                    "values": industry_values
                },
                {
                    "field": "city",
                    "label": "City",
                    "type": "string", 
                    "values": city_values
                },
                {
                    "field": "country_id",
                    "label": "Country",
                    "type": "foreign_key",
                    "values": country_values
                }
            ]
        }
    except Exception as e:
        print(f"Error in get_domain_options: {e}")
        # Return empty options if there's an error
        return {
            "domain_options": [
                {
                    "field": "state_id",
                    "label": "State",
                    "type": "foreign_key",
                    "values": []
                },
                {
                    "field": "industry",
                    "label": "Industry", 
                    "type": "string",
                    "values": []
                },
                {
                    "field": "city",
                    "label": "City",
                    "type": "string", 
                    "values": []
                },
                {
                    "field": "country_id",
                    "label": "Country",
                    "type": "foreign_key",
                    "values": []
                }
            ]
        }

@router.get("/", tags=["CRM Teams"])
def get_teams(
    skip: int = 0,
    limit: int = 100,
    active_only: bool = True,
    db: Session = Depends(get_db),
    request: Request = None
):
    """Get all CRM teams with optional filtering"""
    query = db.query(CrmTeam)
    
    # Try to get tenant_id from token for filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(CrmTeam.company_id == tenant_id)
    
    if active_only:
        query = query.filter(CrmTeam.active == True)
    
    teams = query.offset(skip).limit(limit).all()
    
    result = []
    for team in teams:
        # Handle team.name which could be a string or JSONB object
        team_name = team.name
        if isinstance(team_name, dict) and 'en_US' in team_name:
            team_name = team_name['en_US']
        elif not isinstance(team_name, str):
            team_name = str(team_name) if team_name else ''
        
        team_data = {
            "id": team.id,
            "name": team_name,
            "team_lead_id": team.team_lead_id,
            "company_id": team.company_id,
            "active": team.active,
            "create_date": team.create_date,
            "write_date": team.write_date,
            "create_uid": team.create_uid,
            "write_uid": team.write_uid,
            "team_lead_name": team.team_lead.username if team.team_lead else None,
            "company_name": team.company.name if team.company else None,
            # Module configuration fields
            "handle_quotations": team.handle_quotations,
            "handle_pipeline": team.handle_pipeline,
            "handle_leads": team.handle_leads,
            # Assignment rules fields
            "assignment_domain": team.assignment_domain,
            "assigned_leads_count": team.assigned_leads_count,
            "total_leads_count": team.total_leads_count,
            "skip_auto_assignment": team.skip_auto_assignment
        }
        result.append(team_data)
    
    return result

@router.get("/{team_id}", tags=["CRM Teams"])
def get_team(team_id: int, db: Session = Depends(get_db)):
    """Get a specific CRM team by ID"""
    team = db.query(CrmTeam).filter(CrmTeam.id == team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found"
        )
    
    return {
        "id": team.id,
        "name": team.name,
        "team_lead_id": team.team_lead_id,
        "company_id": team.company_id,
        "active": team.active,
        "create_date": team.create_date,
        "write_date": team.write_date,
        "create_uid": team.create_uid,
        "write_uid": team.write_uid,
        "team_lead_name": team.team_lead.username if team.team_lead else None,
        "company_name": team.company.name if team.company else None,
        # Module configuration fields
        "handle_quotations": team.handle_quotations,
        "handle_pipeline": team.handle_pipeline,
        "handle_leads": team.handle_leads,
        # Assignment rules fields
        "assignment_domain": team.assignment_domain,
        "assigned_leads_count": team.assigned_leads_count,
        "total_leads_count": team.total_leads_count,
        "skip_auto_assignment": team.skip_auto_assignment
    }

@router.post("/", status_code=status.HTTP_201_CREATED, tags=["CRM Teams"])
def create_team(team: CrmTeamCreate, db: Session = Depends(get_db), request: Request = None):
    """Create a new CRM team"""
    # Validate team lead exists if provided
    if team.team_lead_id:
        user = db.query(User).filter(User.id == team.team_lead_id).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Team lead user not found"
            )
    
    # Try to get tenant_id from token
    tenant_id = get_tenant_id_from_token(request) if request else 1  # Default to tenant 1
    
    # Validate company exists (tenant validation)
    company = db.query(Tenant).filter(Tenant.id == tenant_id).first()
    if not company:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tenant not found"
        )
    
    db_team = CrmTeam(
        name=team.name,
        team_lead_id=team.team_lead_id,
        company_id=tenant_id,  # Use tenant from token
        active=team.active,
        create_uid=1,  # Default admin user
        write_uid=1    # Default admin user
    )
    
    db.add(db_team)
    db.commit()
    db.refresh(db_team)
    
    return {
        "id": db_team.id,
        "name": db_team.name,
        "team_lead_id": db_team.team_lead_id,
        "company_id": db_team.company_id,
        "active": db_team.active,
        "create_date": db_team.create_date,
        "write_date": db_team.write_date,
        "create_uid": db_team.create_uid,
        "write_uid": db_team.write_uid,
        "team_lead_name": db_team.team_lead.username if db_team.team_lead else None,
        "company_name": db_team.company.name if db_team.company else None
    }

@router.put("/{team_id}", tags=["CRM Teams"])
def update_team(team_id: int, team: CrmTeamUpdate, db: Session = Depends(get_db), request: Request = None):
    """Update an existing CRM team"""
    # Try to get tenant_id from token for filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    
    query = db.query(CrmTeam).filter(CrmTeam.id == team_id)
    if tenant_id:
        query = query.filter(CrmTeam.company_id == tenant_id)
    
    db_team = query.first()
    if not db_team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found"
        )
    
    # Validate team lead exists if provided
    if team.team_lead_id is not None:
        if team.team_lead_id:
            user = db.query(User).filter(User.id == team.team_lead_id).first()
            if not user:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Team lead user not found"
                )
    
    # Update fields (exclude company_id to prevent tenant switching)
    update_data = team.dict(exclude_unset=True, exclude={'company_id'})
    for field, value in update_data.items():
        setattr(db_team, field, value)
    
    # Update write_uid and write_date (use default admin user for now)
    db_team.write_uid = 1  # Default admin user
    
    db.commit()
    db.refresh(db_team)
    
    return {
        "id": db_team.id,
        "name": db_team.name,
        "team_lead_id": db_team.team_lead_id,
        "company_id": db_team.company_id,
        "active": db_team.active,
        "create_date": db_team.create_date,
        "write_date": db_team.write_date,
        "create_uid": db_team.create_uid,
        "write_uid": db_team.write_uid,
        "team_lead_name": db_team.team_lead.username if db_team.team_lead else None,
        "company_name": db_team.company.name if db_team.company else None
    }

@router.delete("/{team_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["CRM Teams"])
def delete_team(team_id: int, db: Session = Depends(get_db), request: Request = None):
    """Delete a CRM team (soft delete by setting active=False)"""
    # Try to get tenant_id from token for filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    
    query = db.query(CrmTeam).filter(CrmTeam.id == team_id)
    if tenant_id:
        query = query.filter(CrmTeam.company_id == tenant_id)
    
    db_team = query.first()
    if not db_team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found"
        )
    
    # Soft delete by setting active=False
    db_team.active = False
    db_team.write_uid = 1  # Default admin user
    db.commit()
    
    return None

@router.get("/dropdown/list", tags=["CRM Teams"])
def get_teams_dropdown(db: Session = Depends(get_db), request: Request = None):
    """Get teams for dropdown (simplified format)"""
    query = db.query(CrmTeam)
    
    # Try to get tenant_id from token for filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(CrmTeam.company_id == tenant_id)
    
    teams = query.filter(CrmTeam.active == True).all()
    
    result = []
    for team in teams:
        # Extract team name from JSONB
        if isinstance(team.name, dict):
            team_name = team.name.get("en_US") or team.name.get("en") or next(iter(team.name.values()), str(team.name))
        else:
            team_name = str(team.name)
        
        result.append({
            "id": team.id,
            "name": team_name,
            "team_lead_id": team.team_lead_id,
            "team_lead_name": team.team_lead.username if team.team_lead else None
        })
    
    return result 