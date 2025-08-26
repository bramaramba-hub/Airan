from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from backend.database import get_db
from backend.modules.email_marketing.models import MailingContact, MailingContactListRel, MailingList
from backend.modules.email_marketing.schemas import MailingContactRead, MailingContactCreate

router = APIRouter(tags=["contacts"])

@router.get("", response_model=List[dict])
@router.get("/", response_model=List[dict])
def list_contacts(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    # Query contacts ordered by creation date (latest first)
    contacts = db.query(MailingContact).order_by(MailingContact.create_date.desc().nullslast(), MailingContact.id.desc()).offset(skip).limit(limit).all()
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

@router.post("", response_model=MailingContactRead)
@router.post("/", response_model=MailingContactRead)
def create_contact(contact: MailingContactCreate, db: Session = Depends(get_db)):
    db_contact = MailingContact(**contact.dict())
    db.add(db_contact)
    db.commit()
    db.refresh(db_contact)
    return db_contact

@router.post("/bulk", response_model=List[MailingContactRead])
def bulk_create_contacts(contacts: List[MailingContactCreate] = Body(...), db: Session = Depends(get_db)):
    """Create multiple contacts in a single request"""
    if not contacts:
        raise HTTPException(status_code=400, detail="No contacts data provided")
    
    db_contacts = []
    for i, contact_data in enumerate(contacts):
        try:
            db_contact = MailingContact(**contact_data.dict())
            db.add(db_contact)
            db_contacts.append(db_contact)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid contact data at index {i}: {str(e)}")
    
    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to save contacts to database")
    
    # Refresh all contacts to get their IDs
    for contact in db_contacts:
        db.refresh(contact)
    
    return db_contacts

@router.get("/{contact_id}", response_model=MailingContactRead)
def get_contact(contact_id: int, db: Session = Depends(get_db)):
    contact = db.query(MailingContact).filter(MailingContact.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    return contact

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