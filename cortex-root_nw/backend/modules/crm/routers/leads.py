from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from ..models import CrmLead
from ..schemas import CrmLead as CrmLeadSchema, CrmLeadCreate, CrmLeadUpdate, CrmLeadBulkDelete
from backend.shared_models import User
from pydantic import BaseModel

router = APIRouter(tags=["leads"])
public_router = APIRouter()

class SysUserDropdown(BaseModel):
    id: int
    username: str
    email: str
    class Config:
        orm_mode = True

@router.get("/", response_model=List[CrmLeadSchema])
@router.get("", response_model=List[CrmLeadSchema], include_in_schema=False)
def list_leads(skip: int = 0, limit: int = 100, type: str = "lead", db: Session = Depends(get_db)):
    query = db.query(CrmLead)
    query = query.filter(CrmLead.type == type, CrmLead.active == True)
    return query.offset(skip).limit(limit).all()

@router.get("/{id}", response_model=CrmLeadSchema)
def get_lead(id: int, db: Session = Depends(get_db)):
    lead = db.query(CrmLead).filter(CrmLead.id == id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead

@router.post("/", response_model=CrmLeadSchema)
@router.post("", response_model=CrmLeadSchema, include_in_schema=False)
def create_lead(lead: CrmLeadCreate, db: Session = Depends(get_db)):
    db_lead = CrmLead(**lead.dict())
    db.add(db_lead)
    db.commit()
    db.refresh(db_lead)
    return db_lead

@router.put("/{id}", response_model=CrmLeadSchema)
def update_lead(id: int, lead: CrmLeadUpdate, db: Session = Depends(get_db)):
    db_lead = db.query(CrmLead).filter(CrmLead.id == id).first()
    if not db_lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    for key, value in lead.dict(exclude_unset=True).items():
        setattr(db_lead, key, value)
    db.commit()
    db.refresh(db_lead)
    return db_lead

@router.delete("/{id}", response_model=dict)
def delete_lead(id: int, db: Session = Depends(get_db)):
    db_lead = db.query(CrmLead).filter(CrmLead.id == id).first()
    if not db_lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    db.delete(db_lead)
    db.commit()
    return {"ok": True}

@router.post("/bulk_delete", response_model=dict)
def bulk_delete_leads(payload: CrmLeadBulkDelete, db: Session = Depends(get_db)):
    ids = payload.ids
    db.query(CrmLead).filter(CrmLead.id.in_(ids)).delete(synchronize_session=False)
    db.commit()
    return {"ok": True} 

@router.get("/api/sys/users", response_model=List[SysUserDropdown], tags=["sys_users"])
def get_sys_users(db: Session = Depends(get_db)):
    users = db.query(User).filter(User.is_active == True).all()
    return users 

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