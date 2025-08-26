from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from ..models import SMTPConfig
from backend.shared_models import User
from ..schemas import SMTPConfigCreate, SMTPConfigUpdate, SMTPConfigOut
from backend.auth import get_current_active_user
import smtplib
from email.message import EmailMessage

router = APIRouter()

# Get all SMTP configs (admin only)
@router.get("/", response_model=List[SMTPConfigOut])
async def get_smtp_configs(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    return db.query(SMTPConfig).order_by(SMTPConfig.id.desc()).all()

# Get active SMTP config (admin only)
@router.get("/active", response_model=SMTPConfigOut)
async def get_active_smtp_config(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
    if not config:
        raise HTTPException(status_code=404, detail="No active SMTP config found")
    return config

# Create SMTP config (admin only)
@router.post("/", response_model=SMTPConfigOut)
async def create_smtp_config(smtp: SMTPConfigCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_smtp = SMTPConfig(**smtp.dict())
    db.add(db_smtp)
    db.commit()
    db.refresh(db_smtp)
    return db_smtp

# Update SMTP config (admin only)
@router.put("/{smtp_id}", response_model=SMTPConfigOut)
async def update_smtp_config(smtp_id: int, smtp: SMTPConfigUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_smtp = db.query(SMTPConfig).filter(SMTPConfig.id == smtp_id).first()
    if not db_smtp:
        raise HTTPException(status_code=404, detail="SMTP config not found")
    for key, value in smtp.dict().items():
        setattr(db_smtp, key, value)
    db.commit()
    db.refresh(db_smtp)
    return db_smtp

# Delete SMTP config (admin only)
@router.delete("/{smtp_id}")
async def delete_smtp_config(smtp_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_smtp = db.query(SMTPConfig).filter(SMTPConfig.id == smtp_id).first()
    if not db_smtp:
        raise HTTPException(status_code=404, detail="SMTP config not found")
    db.delete(db_smtp)
    db.commit()
    return {"message": "SMTP configuration deleted successfully"}

@router.post("/test")
async def test_smtp_connection(smtp: SMTPConfigCreate, request: Request):
    try:
        msg = EmailMessage()
        msg["Subject"] = "SMTP Test"
        msg["From"] = smtp.from_email
        msg["To"] = smtp.from_email
        msg.set_content("This is a test email from SMTP configuration.")

        if smtp.use_ssl:
            server = smtplib.SMTP_SSL(smtp.host, smtp.port, timeout=10)
        else:
            server = smtplib.SMTP(smtp.host, smtp.port, timeout=10)
            if smtp.use_tls:
                server.starttls()
        server.login(smtp.username, smtp.password)
        server.send_message(msg)
        server.quit()
        return {"detail": "SMTP connection successful! Test email sent to " + smtp.from_email}
    except Exception as e:
        return {"detail": f"SMTP connection failed: {str(e)}"}, 400

@router.get("", response_model=List[SMTPConfigOut], include_in_schema=False)
async def get_smtp_configs_no_slash(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await get_smtp_configs(db, current_user)

@router.post("", response_model=SMTPConfigOut, include_in_schema=False)
async def create_smtp_config_no_slash(
    smtp_config: SMTPConfigCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_smtp_config(smtp_config, db, current_user) 