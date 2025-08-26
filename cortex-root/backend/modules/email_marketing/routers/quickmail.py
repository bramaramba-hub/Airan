from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.modules.email_marketing.models import MailingMailing, EmailSend, EmailOpen, EmailClick, EmailBounce, EmailReply
from backend.modules.email_marketing.schemas import MailingMailingCreate, MailingMailingRead, MailingMailingUpdate
from backend.database import get_db
from typing import List
from datetime import datetime

router = APIRouter()

print(">>> LOADED quickmail.py ROUTER <<<")

@router.get("/test-alive", tags=["Quick Mail"], summary="Quickmail router is alive")
def test_alive():
    return {"status": "alive"}

@router.get("/", response_model=List[MailingMailingRead], tags=["Quick Mail"])
def list_mailings(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return db.query(MailingMailing).offset(skip).limit(limit).all()

@router.get("/{mailing_id}", response_model=MailingMailingRead, tags=["Quick Mail"])
def get_mailing(mailing_id: int, db: Session = Depends(get_db)):
    mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
    if not mailing:
        raise HTTPException(status_code=404, detail="Mailing not found")
    return mailing

@router.get("/{mailing_id}/metrics", tags=["Quick Mail"])
def get_quickmail_metrics(mailing_id: int, db: Session = Depends(get_db)):
    mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
    if not mailing:
        raise HTTPException(status_code=404, detail="Mailing not found")

    # Get all sends for this mailing
    sends = db.query(EmailSend).filter(EmailSend.mailing_id == mailing_id).all()
    send_ids = [s.id for s in sends]
    total_sent = len(sends)

    # Opens
    total_opens = db.query(EmailOpen).filter(EmailOpen.send_id.in_(send_ids)).count() if send_ids else 0
    # Clicks
    total_clicks = db.query(EmailClick).filter(EmailClick.send_id.in_(send_ids)).count() if send_ids else 0
    # Bounces
    total_bounces = db.query(EmailBounce).filter(EmailBounce.send_id.in_(send_ids)).count() if send_ids else 0
    # Replies
    total_replies = db.query(EmailReply).filter(EmailReply.send_id.in_(send_ids)).count() if send_ids else 0

    open_rate = (total_opens / total_sent * 100) if total_sent else 0
    click_rate = (total_clicks / total_sent * 100) if total_sent else 0
    bounce_rate = (total_bounces / total_sent * 100) if total_sent else 0
    reply_rate = (total_replies / total_sent * 100) if total_sent else 0

    return {
        "total_sent": total_sent,
        "total_opens": total_opens,
        "total_clicks": total_clicks,
        "total_bounces": total_bounces,
        "total_replies": total_replies,
        "open_rate": round(open_rate, 2),
        "click_rate": round(click_rate, 2),
        "bounce_rate": round(bounce_rate, 2),
        "reply_rate": round(reply_rate, 2)
    }

@router.post("/", response_model=MailingMailingRead, status_code=status.HTTP_201_CREATED, tags=["Quick Mail"])
def create_mailing(mailing: MailingMailingCreate, db: Session = Depends(get_db)):
    data = mailing.dict()
    # Map mailing_list_ids to selected_mailing_lists if present
    if 'mailing_list_ids' in data:
        data['selected_mailing_lists'] = data.pop('mailing_list_ids')
    # Set create_date if not provided
    if not data.get('create_date'):
        data['create_date'] = datetime.utcnow()
    print("[CREATE] Received data:", data)
    db_mailing = MailingMailing(**data)
    db.add(db_mailing)
    db.commit()
    db.refresh(db_mailing)
    return db_mailing

@router.put("/{mailing_id}", response_model=MailingMailingRead, tags=["Quick Mail"])
def update_mailing(mailing_id: int, mailing: MailingMailingUpdate, db: Session = Depends(get_db)):
    db_mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
    if not db_mailing:
        raise HTTPException(status_code=404, detail="Mailing not found")
    update_data = mailing.dict(exclude_unset=True)
    print(f"[UPDATE] Data for mailing_id {mailing_id}:", update_data)
    for key, value in update_data.items():
        if key == 'mailing_list_ids':
            setattr(db_mailing, 'selected_mailing_lists', value)
        else:
            setattr(db_mailing, key, value)
    db.commit()
    db.refresh(db_mailing)
    return db_mailing

@router.delete("/{mailing_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["Quick Mail"])
def delete_mailing(mailing_id: int, db: Session = Depends(get_db)):
    db_mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
    if not db_mailing:
        raise HTTPException(status_code=404, detail="Mailing not found")
    db.delete(db_mailing)
    db.commit()
    return None 