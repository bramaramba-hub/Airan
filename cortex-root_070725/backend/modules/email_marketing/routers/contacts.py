from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from backend.database import get_db
from backend.modules.email_marketing.models import MailingContact, MailingContactListRel, MailingList
from backend.modules.email_marketing.schemas import MailingContactRead, MailingContactCreate
from backend.modules.users.models import User
from backend.modules.users.utils import get_current_active_user

router = APIRouter(tags=["contacts"])

@router.get("", response_model=List[dict])
@router.get("/", response_model=List[dict])
def list_contacts(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    contacts = db.query(MailingContact).offset(skip).limit(limit).all()
    # Get all relations in one query
    rels = db.query(MailingContactListRel.contact_id, MailingList.name).join(MailingList, MailingContactListRel.list_id == MailingList.id).all()
    contact_to_lists = {}
    for contact_id, list_name in rels:
        contact_to_lists.setdefault(contact_id, []).append(list_name)
    result = []
    for c in contacts:
        d = MailingContactRead.from_orm(c).dict()
        d['mailing_lists'] = contact_to_lists.get(c.id, [])
        result.append(d)
    return result

@router.get("/contact/{contact_id}", response_model=MailingContactRead)
def get_contact(
    contact_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    contact = db.query(MailingContact).filter(MailingContact.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    return contact

@router.post("", response_model=MailingContactRead)
@router.post("/", response_model=MailingContactRead)
def create_contact(contact: MailingContactCreate, db: Session = Depends(get_db)):
    db_contact = MailingContact(**contact.dict())
    db.add(db_contact)
    db.commit()
    db.refresh(db_contact)
    return db_contact

@router.put("/{contact_id}", response_model=MailingContactRead)
def update_contact(contact_id: int, contact: MailingContactCreate, db: Session = Depends(get_db)):
    db_contact = db.query(MailingContact).filter(MailingContact.id == contact_id).first()
    if not db_contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    for key, value in contact.dict(exclude_unset=True).items():
        setattr(db_contact, key, value)
    db.commit()
    db.refresh(db_contact)
    return db_contact

@router.delete("/{contact_id}")
def delete_contact(contact_id: int, db: Session = Depends(get_db)):
    db_contact = db.query(MailingContact).filter(MailingContact.id == contact_id).first()
    if not db_contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    db.delete(db_contact)
    db.commit()
    return {"ok": True} 

@router.post("/bulk/delete")
def bulk_delete_contacts(ids: list[int] = Body(...), db: Session = Depends(get_db)):
    db.query(MailingContact).filter(MailingContact.id.in_(ids)).delete(synchronize_session=False)
    db.commit()
    return {"ok": True, "deleted": len(ids)} 