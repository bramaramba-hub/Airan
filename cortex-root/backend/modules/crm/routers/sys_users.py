from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from backend.shared_models import User
from pydantic import BaseModel
from sqlalchemy import func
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

class SysUserDropdown(BaseModel):
    id: int
    username: str
    email: str
    class Config:
        orm_mode = True

@router.get("/users", response_model=List[SysUserDropdown], tags=["Sys Users"])
def get_sys_users(db: Session = Depends(get_db), request: Request = None):
    query = db.query(User).filter(User.is_active == True)
    
    # Try to get tenant_id from token for filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(User.tenant_id == tenant_id)
    
    users = query.all()
    return users 

class CrmTeamDropdown(BaseModel):
    id: int
    name: str
    class Config:
        orm_mode = True

@router.get("/teams", response_model=List[CrmTeamDropdown], tags=["CRM Teams"])
def get_crm_teams(db: Session = Depends(get_db), request: Request = None):
    from backend.modules.crm.models import CrmTeam
    query = db.query(CrmTeam)
    
    # Try to get tenant_id from token for filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(CrmTeam.company_id == tenant_id)
    
    teams = query.all()
    # Handle name as JSONB or string
    result = []
    for t in teams:
        name = t.name if isinstance(t.name, str) else t.name.get('en', str(t.name))
        result.append(CrmTeamDropdown(id=t.id, name=name))
    return result

class UtmCampaignDropdown(BaseModel):
    id: int
    name: str
    class Config:
        orm_mode = True

@router.get("/campaigns", response_model=List[UtmCampaignDropdown], tags=["UTM Campaigns"])
def get_utm_campaigns(db: Session = Depends(get_db)):
    from backend.modules.crm.models import UtmCampaign
    campaigns = db.query(UtmCampaign).all()
    return [UtmCampaignDropdown(id=c.id, name=c.name) for c in campaigns]

class UtmMediumDropdown(BaseModel):
    id: int
    name: str
    class Config:
        orm_mode = True

@router.get("/mediums", response_model=List[UtmMediumDropdown], tags=["UTM Mediums"])
def get_utm_mediums(db: Session = Depends(get_db)):
    from backend.modules.crm.models import UtmMedium
    mediums = db.query(UtmMedium).all()
    return [UtmMediumDropdown(id=m.id, name=m.name) for m in mediums]

class UtmSourceDropdown(BaseModel):
    id: int
    name: str
    class Config:
        orm_mode = True

@router.get("/sources", response_model=List[UtmSourceDropdown], tags=["UTM Sources"])
def get_utm_sources(db: Session = Depends(get_db)):
    from backend.modules.crm.models import UtmSource
    sources = db.query(UtmSource).all()
    return [UtmSourceDropdown(id=s.id, name=s.name) for s in sources] 