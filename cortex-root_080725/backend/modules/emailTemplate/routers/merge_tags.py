from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from backend.shared_models import EmailMergeTag, User
from backend.auth import get_current_user
from ..schemas.schemas import (
    EmailMergeTagCreate, EmailMergeTagUpdate, EmailMergeTagResponse
)

router = APIRouter()

@router.get("/", response_model=List[EmailMergeTagResponse])
async def list_merge_tags(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(EmailMergeTag).filter(EmailMergeTag.is_active == True).all()

@router.post("/", response_model=EmailMergeTagResponse)
async def create_merge_tag(
    tag: EmailMergeTagCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db_tag = EmailMergeTag(**tag.dict(), created_by=current_user.id)
    db.add(db_tag)
    db.commit()
    db.refresh(db_tag)
    return db_tag

@router.put("/{tag_id}", response_model=EmailMergeTagResponse)
async def update_merge_tag(
    tag_id: int,
    tag: EmailMergeTagUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db_tag = db.query(EmailMergeTag).filter(EmailMergeTag.id == tag_id).first()
    if not db_tag:
        raise HTTPException(status_code=404, detail="Merge tag not found")
    for key, value in tag.dict(exclude_unset=True).items():
        setattr(db_tag, key, value)
    db.commit()
    db.refresh(db_tag)
    return db_tag

@router.delete("/{tag_id}")
async def delete_merge_tag(
    tag_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db_tag = db.query(EmailMergeTag).filter(EmailMergeTag.id == tag_id).first()
    if not db_tag:
        raise HTTPException(status_code=404, detail="Merge tag not found")
    db.delete(db_tag)
    db.commit()
    return {"detail": "Merge tag deleted"} 