from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from ..models import CrmLead, CrmStage, CrmTeam
from backend.modules.masters.models import ResState, ResCountry
from ..schemas import CrmLead as CrmLeadSchema, CrmLeadCreate, CrmLeadUpdate, CrmLeadBulkDelete
from backend.shared_models import User
from pydantic import BaseModel
import jwt
from backend.config import settings

router = APIRouter(tags=["leads"])
public_router = APIRouter()

def get_tenant_id_from_token(request: Request) -> Optional[int]:
    """Extract tenant_id from JWT token in Authorization header"""
    try:
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return None
        
        token = auth_header.split(' ')[1]
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload.get('tenant_id')
    except Exception:
        return None

class SysUserDropdown(BaseModel):
    id: int
    username: str
    email: str
    class Config:
        orm_mode = True

@router.get("/", response_model=List[CrmLeadSchema])
@router.get("", response_model=List[CrmLeadSchema], include_in_schema=False)
def list_leads(skip: int = 0, limit: int = 100, type: str = "lead", db: Session = Depends(get_db), request: Request = None):
    query = db.query(CrmLead)
    query = query.filter(CrmLead.type == type, CrmLead.active == True)
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(CrmLead.tenant_id == tenant_id)
    
    # Join with partner to get partner information
    query = query.outerjoin(CrmLead.partner)
    
    # Join with state to get state information
    query = query.outerjoin(ResState, CrmLead.state_id == ResState.id)
    
    # Join with country to get country information
    query = query.outerjoin(ResCountry, ResState.country_id == ResCountry.id)
    
    # Execute query with CrmLead, ResState, and ResCountry
    results = query.offset(skip).limit(limit).all()
    
    # Debug: Print the number of results and state information
    print(f"DEBUG: Found {len(results)} leads")
    for i, result_row in enumerate(results):
        if isinstance(result_row, tuple) and len(result_row) >= 2:
            lead, state = result_row[0], result_row[1]
            print(f"DEBUG: Lead {i+1} - ID: {lead.id}, State ID: {lead.state_id}, State Name: {state.name if state else 'None'}")
        else:
            lead = result_row if not isinstance(result_row, tuple) else result_row[0]
            print(f"DEBUG: Lead {i+1} - ID: {lead.id}, State ID: {lead.state_id}, State Name: None")
    
    # Convert to response format with partner information
    result = []
    for result_row in results:
        # Handle the joined result - result_row is a tuple (lead, state, country)
        if isinstance(result_row, tuple):
            if len(result_row) == 3:
                lead, state, country = result_row
            elif len(result_row) == 2:
                lead, state = result_row
                country = None
            else:
                lead = result_row[0]
                state = None
                country = None
        else:
            lead = result_row
            state = None
            country = None
        lead_dict = {
            "id": lead.id,
            "name": lead.name,
            "partner_id": lead.partner_id,
            "partner_name": lead.partner.name if lead.partner else None,
            "partner_display_name": lead.partner.display_name if lead.partner else None,
            "expected_revenue": lead.expected_revenue,
            "recurring_revenue": lead.recurring_revenue,
            "recurring_revenue_monthly": lead.recurring_revenue_monthly,
            "user_id": lead.user_id,
            "stage_id": lead.stage_id,
            "campaign_id": lead.campaign_id,
            "medium_id": lead.medium_id,
            "source_id": lead.source_id,
            "team_id": lead.team_id,
            "email_from": lead.email_from,
            "phone": lead.phone,
            "mobile": lead.mobile,
            "contact_name": lead.contact_name,
            "website": lead.website,
            "date_deadline": lead.date_deadline,
            "description": lead.description,
            "industry": lead.industry,
            "street": lead.street,
            "street2": lead.street2,
            "city": lead.city,
            "state": lead.state_id,  # State ID
            "state_name": state.name if state else None,  # State name
            "zip": lead.zip,
            "country_id": country.id if country else None,  # Country ID
            "country_name": country.name if country else None,  # Country name
            "country_code": country.code if country else None,  # Country code
            "referred": lead.referred,
            "function": lead.function,
            "create_date": lead.create_date,
            "type": lead.type,
            "active": lead.active
        }
        result.append(lead_dict)
    
    return result

@router.get("/stages", response_model=List[dict])
def get_available_stages(db: Session = Depends(get_db), request: Request = None):
    """Get available stages for leads/opportunities"""
    try:
        # For now, return default stages to avoid database issues
        stages = [
            {"id": 1, "name": "New", "sequence": 1, "is_won": False, "fold": False, "team_id": None},
            {"id": 2, "name": "Qualified", "sequence": 2, "is_won": False, "fold": False, "team_id": None},
            {"id": 3, "name": "Proposed", "sequence": 3, "is_won": False, "fold": False, "team_id": None},
            {"id": 4, "name": "Win", "sequence": 4, "is_won": True, "fold": False, "team_id": None}
        ]
        
        return stages
    except Exception as e:
        print(f"Error in get_available_stages: {str(e)}")
        # Return default stages on error
        return [
            {"id": 1, "name": "New", "sequence": 1, "is_won": False, "fold": False, "team_id": None},
            {"id": 2, "name": "Qualified", "sequence": 2, "is_won": False, "fold": False, "team_id": None},
            {"id": 3, "name": "Proposed", "sequence": 3, "is_won": False, "fold": False, "team_id": None},
            {"id": 4, "name": "Win", "sequence": 4, "is_won": True, "fold": False, "team_id": None}
        ]

@router.get("/{id}", response_model=CrmLeadSchema)
def get_lead(id: int, db: Session = Depends(get_db), request: Request = None):
    query = db.query(CrmLead).filter(CrmLead.id == id)
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(CrmLead.tenant_id == tenant_id)
    
    lead = query.first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead

@router.post("/", response_model=CrmLeadSchema)
@router.post("", response_model=CrmLeadSchema, include_in_schema=False)
def create_lead(lead: CrmLeadCreate, db: Session = Depends(get_db), request: Request = None):
    lead_data = lead.dict()
    
    # Automatically set tenant_id from JWT token
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        lead_data['tenant_id'] = tenant_id
    
    db_lead = CrmLead(**lead_data)
    db.add(db_lead)
    db.commit()
    db.refresh(db_lead)
    return db_lead

@router.put("/{id}", response_model=CrmLeadSchema)
def update_lead(id: int, lead: CrmLeadUpdate, db: Session = Depends(get_db), request: Request = None):
    query = db.query(CrmLead).filter(CrmLead.id == id)
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(CrmLead.tenant_id == tenant_id)
    
    db_lead = query.first()
    if not db_lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    for key, value in lead.dict(exclude_unset=True).items():
        setattr(db_lead, key, value)
    db.commit()
    db.refresh(db_lead)
    return db_lead

@router.delete("/{id}", response_model=dict)
def delete_lead(id: int, db: Session = Depends(get_db), request: Request = None):
    query = db.query(CrmLead).filter(CrmLead.id == id)
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(CrmLead.tenant_id == tenant_id)
    
    db_lead = query.first()
    if not db_lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    db.delete(db_lead)
    db.commit()
    return {"ok": True}

@router.post("/bulk_delete", response_model=dict)
def bulk_delete_leads(payload: CrmLeadBulkDelete, db: Session = Depends(get_db), request: Request = None):
    ids = payload.ids
    query = db.query(CrmLead).filter(CrmLead.id.in_(ids))
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(CrmLead.tenant_id == tenant_id)
    
    query.delete(synchronize_session=False)
    db.commit()
    return {"ok": True} 

@router.get("/api/sys/users", response_model=List[SysUserDropdown], tags=["sys_users"])
def get_sys_users(db: Session = Depends(get_db)):
    users = db.query(User).filter(User.is_active == True).all()
    return users

@router.get("/api/partners", tags=["partners"])
def get_partners(db: Session = Depends(get_db), request: Request = None):
    """Get all partners/customers for dropdown"""
    try:
        from ..models import SysPartner
        
        # Add tenant filtering
        tenant_id = get_tenant_id_from_token(request) if request else None
        
        query = db.query(SysPartner).filter(SysPartner.active == True)
        if tenant_id:
            query = query.filter(SysPartner.tenant_id == tenant_id)
        
        # Fetch all active partners from the database
        partners = query.order_by(SysPartner.name).all()
        
        return [
            {
                "id": partner.id,
                "name": partner.company_name or partner.name or partner.display_name or f"Partner {partner.id}",
                "company_name": partner.company_name,
                "display_name": partner.display_name,
                "email": partner.email,
                "phone": partner.phone
            }
            for partner in partners
        ]
    except Exception as e:
        print(f"Error fetching partners: {str(e)}")
        return [] 

# Removed countries endpoint - use /api/crm/countries from lookups router instead

# Removed conflicting states endpoint - use /api/crm/states/all and /api/crm/states/{country_id} from lookups router instead

@router.get("/api/state/{state_id}/country", tags=["states"])
def get_country_by_state(state_id: int, db: Session = Depends(get_db)):
    """Get country information for a specific state"""
    try:
        # Query the state and join with country
        state = db.query(ResState).join(ResCountry).filter(ResState.id == state_id).first()
        
        if not state:
            raise HTTPException(status_code=404, detail="State not found")
        
        country = state.country
        if not country:
            raise HTTPException(status_code=404, detail="Country not found for this state")
        
        # Handle JSONB name field (assuming English fallback)
        country_name = None
        if hasattr(country, "name"):
            if isinstance(country.name, dict):
                country_name = country.name.get("en") or next(iter(country.name.values()), None)
            else:
                country_name = country.name
        
        return {
            "state_id": state.id,
            "state_name": state.name,
            "state_code": state.code,
            "country_id": country.id,
            "country_name": country_name,
            "country_code": country.code
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error fetching country for state {state_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Error fetching country information")

@public_router.post("/api/contact/submit", tags=["public"])
async def public_submit_contact_form(request: Request, db: Session = Depends(get_db)):
    """
    Public endpoint to handle contact form submissions from the website.
    Accepts: fullName, email, phone, message, campaign_id, source_id
    """
    data = await request.json()
    try:
        # Safely convert campaign_id to int if present and valid
        campaign_id = None
        if data.get('campaign_id'):
            try:
                campaign_id = int(data['campaign_id'])
            except (ValueError, TypeError):
                campaign_id = None
        # Always store source as string if present (from source_id)
        source = str(data['source_id']) if data.get('source_id') else None
        lead = CrmLead(
            name=data.get('fullName', ''),
            email_from=data.get('email', ''),
            phone=data.get('phone', ''),
            description=data.get('message', ''),
            campaign_id=campaign_id,
            source=source,
            type='lead',
            active=True
        )
        db.add(lead)
        db.commit()
        db.refresh(lead)
        return {"success": True}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)} 