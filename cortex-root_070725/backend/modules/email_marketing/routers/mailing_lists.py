from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from backend.database import get_db
from backend.modules.email_marketing.models import MailingList, MailingContactListRel, MailingContact
from backend.modules.email_marketing.schemas import MailingListRead, MailingListCreate, MailingContactListRelRead, MailingContactListRelCreate
from backend.modules.users.models import User
from backend.modules.users.utils import get_current_active_user

router = APIRouter(tags=["mailing_lists"])

# Mailing List CRUD operations
@router.get("", response_model=List[dict])
@router.get("/", response_model=List[dict])
def list_mailing_lists(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    # Query mailing lists and annotate with contact count
    lists = db.query(MailingList).offset(skip).limit(limit).all()
    # Get counts in one query
    counts = dict(db.query(MailingContactListRel.list_id, func.count(MailingContactListRel.contact_id))
                  .group_by(MailingContactListRel.list_id).all())
    result = []
    for l in lists:
        d = MailingListRead.from_orm(l).dict()
        d['contact_count'] = counts.get(l.id, 0)
        result.append(d)
    return result

@router.get("/debug/all", response_model=List[dict])
def list_all_mailing_lists_debug(db: Session = Depends(get_db)):
    """Debug endpoint to show all mailing lists including inactive ones"""
    # Query ALL mailing lists without any filters
    lists = db.query(MailingList).all()
    # Get counts in one query
    counts = dict(db.query(MailingContactListRel.list_id, func.count(MailingContactListRel.contact_id))
                  .group_by(MailingContactListRel.list_id).all())
    result = []
    for l in lists:
        d = MailingListRead.from_orm(l).dict()
        d['contact_count'] = counts.get(l.id, 0)
        result.append(d)
    return result

@router.get("/list/{list_id}", response_model=MailingListRead)
def get_list(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    mailing_list = db.query(MailingList).filter(MailingList.id == list_id).first()
    if not mailing_list:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    return mailing_list

@router.post("", response_model=MailingListRead)
@router.post("/", response_model=MailingListRead)
def create_mailing_list(mailing_list: MailingListCreate, db: Session = Depends(get_db)):
    db_mailing_list = MailingList(**mailing_list.dict())
    db.add(db_mailing_list)
    db.commit()
    db.refresh(db_mailing_list)
    return db_mailing_list

@router.put("/{list_id}", response_model=MailingListRead)
def update_mailing_list(list_id: int, mailing_list: MailingListCreate, db: Session = Depends(get_db)):
    db_mailing_list = db.query(MailingList).filter(MailingList.id == list_id).first()
    if not db_mailing_list:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    for key, value in mailing_list.dict(exclude_unset=True).items():
        setattr(db_mailing_list, key, value)
    db.commit()
    db.refresh(db_mailing_list)
    return db_mailing_list

@router.delete("/{list_id}")
def delete_mailing_list(list_id: int, db: Session = Depends(get_db)):
    db_mailing_list = db.query(MailingList).filter(MailingList.id == list_id).first()
    if not db_mailing_list:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    db.delete(db_mailing_list)
    db.commit()
    return {"ok": True}

@router.post("/bulk/delete")
def bulk_delete_mailing_lists(ids: list[int] = Body(...), db: Session = Depends(get_db)):
    db.query(MailingList).filter(MailingList.id.in_(ids)).delete(synchronize_session=False)
    db.commit()
    return {"ok": True, "deleted": len(ids)}

# Mailing Contact List Relation CRUD operations
@router.get("/list/{list_id}/contacts", response_model=List[MailingContactListRelRead])
def get_list_contacts(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Check if mailing list exists
    mailing_list = db.query(MailingList).filter(MailingList.id == list_id).first()
    if not mailing_list:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    
    return db.query(MailingContactListRel).filter(MailingContactListRel.list_id == list_id).all()

@router.post("/{list_id}/contacts", response_model=MailingContactListRelRead)
def add_contact_to_list(list_id: int, contact_rel: MailingContactListRelCreate, db: Session = Depends(get_db)):
    # Check if mailing list exists
    mailing_list = db.query(MailingList).filter(MailingList.id == list_id).first()
    if not mailing_list:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    
    # Check if contact exists
    contact = db.query(MailingContact).filter(MailingContact.id == contact_rel.contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    
    # Check if relation already exists
    existing_rel = db.query(MailingContactListRel).filter(
        MailingContactListRel.list_id == list_id,
        MailingContactListRel.contact_id == contact_rel.contact_id
    ).first()
    if existing_rel:
        raise HTTPException(status_code=400, detail="Contact already exists in this list")
    
    # Create new relation
    db_contact_rel = MailingContactListRel(
        list_id=list_id,
        contact_id=contact_rel.contact_id,
        opt_out=contact_rel.opt_out,
        unsubscription_date=contact_rel.unsubscription_date
    )
    db.add(db_contact_rel)
    db.commit()
    db.refresh(db_contact_rel)
    return db_contact_rel

@router.put("/{list_id}/contacts/{contact_id}", response_model=MailingContactListRelRead)
def update_contact_in_list(list_id: int, contact_id: int, contact_rel: MailingContactListRelCreate, db: Session = Depends(get_db)):
    # Check if mailing list exists
    mailing_list = db.query(MailingList).filter(MailingList.id == list_id).first()
    if not mailing_list:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    
    # Check if contact exists
    contact = db.query(MailingContact).filter(MailingContact.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    
    # Find existing relation
    db_contact_rel = db.query(MailingContactListRel).filter(
        MailingContactListRel.list_id == list_id,
        MailingContactListRel.contact_id == contact_id
    ).first()
    if not db_contact_rel:
        raise HTTPException(status_code=404, detail="Contact not found in this list")
    
    # Update relation
    for key, value in contact_rel.dict(exclude_unset=True).items():
        if key not in ['list_id', 'contact_id']:  # Don't update foreign keys
            setattr(db_contact_rel, key, value)
    db.commit()
    db.refresh(db_contact_rel)
    return db_contact_rel

@router.delete("/{list_id}/contacts/{contact_id}")
def remove_contact_from_list(list_id: int, contact_id: int, db: Session = Depends(get_db)):
    # Check if mailing list exists
    mailing_list = db.query(MailingList).filter(MailingList.id == list_id).first()
    if not mailing_list:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    
    # Find and delete relation
    db_contact_rel = db.query(MailingContactListRel).filter(
        MailingContactListRel.list_id == list_id,
        MailingContactListRel.contact_id == contact_id
    ).first()
    if not db_contact_rel:
        raise HTTPException(status_code=404, detail="Contact not found in this list")
    
    db.delete(db_contact_rel)
    db.commit()
    return {"ok": True}

@router.post("/{list_id}/contacts/bulk/delete")
def bulk_remove_contacts_from_list(list_id: int, contact_ids: list[int] = Body(...), db: Session = Depends(get_db)):
    # Check if mailing list exists
    mailing_list = db.query(MailingList).filter(MailingList.id == list_id).first()
    if not mailing_list:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    
    # Delete relations
    deleted_count = db.query(MailingContactListRel).filter(
        MailingContactListRel.list_id == list_id,
        MailingContactListRel.contact_id.in_(contact_ids)
    ).delete(synchronize_session=False)
    db.commit()
    return {"ok": True, "deleted": deleted_count}

@router.get("/list/{list_id}/contacts/emails")
def get_list_contacts_emails(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get all email addresses for contacts in a mailing list"""
    # Check if mailing list exists
    mailing_list = db.query(MailingList).filter(MailingList.id == list_id).first()
    if not mailing_list:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    
    # Get contacts with emails for this list
    contacts = db.query(MailingContact).join(
        MailingContactListRel, 
        MailingContact.id == MailingContactListRel.contact_id
    ).filter(
        MailingContactListRel.list_id == list_id,
        MailingContact.email.isnot(None),
        MailingContact.email != ''
    ).all()
    
    # Extract email addresses
    emails = [contact.email for contact in contacts if contact.email]
    
    # Log the details for debugging
    print(f"🔍 Backend: List '{mailing_list.name}' (ID: {list_id}) contains {len(emails)} emails")
    if emails:
        print(f"   📧 Emails: {emails}")
    
    return {
        "list_id": list_id,
        "list_name": mailing_list.name,
        "emails": emails,
        "count": len(emails)
    } 