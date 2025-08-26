from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from backend.shared_models import User
from pydantic import BaseModel
from sqlalchemy import func

router = APIRouter()

class SysUserDropdown(BaseModel):
    id: int
    username: str
    email: str
    class Config:
        orm_mode = True

@router.get("/users", response_model=List[SysUserDropdown], tags=["Sys Users"])
def get_sys_users(db: Session = Depends(get_db)):
    try:
        users = db.query(User).filter(User.is_active == True).all()
        result = []
        for user in users:
            # Assign safe defaults if any field is None
            user_id = user.id if user.id is not None else 0
            username = user.username if user.username is not None else ''
            email = user.email if user.email is not None else ''
            result.append(SysUserDropdown(id=user_id, username=username, email=email))
        return result
    except Exception as e:
        print(f"Error in get_sys_users: {e}")
        import traceback; traceback.print_exc()
        raise

class CrmTeamDropdown(BaseModel):
    id: int
    name: str
    class Config:
        orm_mode = True

@router.get("/teams", response_model=List[CrmTeamDropdown], tags=["CRM Teams"])
def get_crm_teams(db: Session = Depends(get_db)):
    from backend.modules.crm.models import CrmTeam
    teams = db.query(CrmTeam).all()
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