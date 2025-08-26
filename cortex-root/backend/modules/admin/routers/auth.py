import logging
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials, OAuth2PasswordRequestForm
from backend.database import get_db
from ..models import Tenant, RolePermission, UserRole, Role, Module, MenuItem, SMTPConfig, PasswordResetToken
from backend.shared_models import User
from ..schemas import Token, LoginRequest, LoginResponse, PasswordResetTokenCreate
from backend.auth import (
    authenticate_user,
    create_access_token,
    get_current_user,
    get_current_active_user,
    get_password_hash,
    verify_password,
    ACCESS_TOKEN_EXPIRE_MINUTES
)
from sqlalchemy.orm import Session
from backend.config import settings
from backend.email_utils import send_password_reset_email
from pydantic import BaseModel
import smtplib
from email.message import EmailMessage
import secrets
import string
from collections import defaultdict
from passlib.context import CryptContext

router = APIRouter()

class PasswordChangeRequest(BaseModel):
    old_password: str
    new_password: str
    confirm_password: str

class PasswordResetRequest(BaseModel):
    username: str

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str
    confirm_password: str

class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str
    confirm_new_password: str

@router.post("/login", response_model=LoginResponse)
async def login(
    login_data: LoginRequest,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(
        User.username == login_data.username,
        User.is_active == True
    ).first()
    
    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Get tenant information
    tenant = db.query(Tenant).filter(Tenant.id == user.tenant_id).first()
    if not tenant or not tenant.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tenant is inactive or not found"
        )
    
    # Get user roles with module information
    user_roles = db.query(UserRole).join(Role).filter(
        UserRole.user_id == user.id,
        UserRole.is_active == True,
        Role.is_active == True,
        Module.is_active == True
    ).join(Module, UserRole.module_id == Module.id).all()
    
    role_ids = [role.role_id for role in user_roles]
    
    # Get only necessary permission fields
    permissions = db.query(
        RolePermission.role_id,
        RolePermission.menu_id,
        RolePermission.permissions,
        MenuItem.api_endpoint,
        MenuItem.file_path
    ).join(
        MenuItem,
        MenuItem.id == RolePermission.menu_id
    ).filter(
        RolePermission.role_id.in_(role_ids),
        RolePermission.is_active == True,
        RolePermission.permissions > 0,
        MenuItem.is_active == True
    ).all()
    
    # Build role permissions dictionary
    role_permissions = defaultdict(list)
    for perm in permissions:
        menu_item = {
            "menu_id": perm.menu_id,
            "permissions": perm.permissions,
            "api_endpoint": perm.api_endpoint,
            "file_path": perm.file_path
        }
        role_permissions[str(perm.role_id)].append(menu_item)

    # Create access token with minimal user data
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={
            "sub": user.username,
            "user_id": user.id,
            "tenant_id": user.tenant_id,
            "roles": [{"role_id": ur.role_id, "module_id": ur.module_id} for ur in user_roles],
            "role_permissions": dict(role_permissions),  # Convert defaultdict to regular dict
            "force_password_change": user.force_password_change
        },
        expires_delta=access_token_expires
    )

    # Return minimal user and tenant info
    user_dict = {
        "id": user.id,
        "username": user.username,
        "tenant_id": user.tenant_id
    }

    tenant_dict = {
        "id": tenant.id,
        "name": tenant.name
    }

    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
        user=user_dict,
        tenant=tenant_dict,
        menu_items=list(role_permissions.values())[0] if role_permissions else [],  # Use first role's permissions for backward compatibility
        force_password_change=user.force_password_change
    )

@router.post("/token", response_model=Token)
async def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(
        User.username == form_data.username,
        User.is_active == True
    ).first()
    
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Get user roles with module information
    user_roles = db.query(UserRole).join(Role).filter(
        UserRole.user_id == user.id,
        UserRole.is_active == True,
        Role.is_active == True,
        Module.is_active == True
    ).join(Module, UserRole.module_id == Module.id).all()
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={
            "sub": user.username,
            "user_id": user.id,
            "tenant_id": user.tenant_id,
            "roles": [{"role_id": ur.role_id, "module_id": ur.module_id} for ur in user_roles],
            "force_password_change": user.force_password_change
        },
        expires_delta=access_token_expires
    )
    
    return Token(access_token=access_token, token_type="bearer") 

@router.post("/change-password")
def change_password(
    req: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    user = current_user
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    if not pwd_context.verify(req.old_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Old password is incorrect")
    if req.new_password != req.confirm_new_password:
        raise HTTPException(status_code=400, detail="New passwords do not match")
    user.password_hash = pwd_context.hash(req.new_password)
    user.force_password_change = False
    db.commit()
    return {"msg": "Password changed successfully"}

@router.post("/request-password-reset", response_model=dict)
async def request_password_reset(request: PasswordResetRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == request.username).first()
    if not user:
        # Return success even if user not found for security
        return {"detail": "If the username exists, a password reset link will be sent to the registered email address."}
    
    # Generate a secure token
    token = ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(32))
    
    # Store token in database
    reset_token = PasswordResetToken(
        user_id=user.id,
        token=token,
        expires_at=datetime.utcnow() + timedelta(hours=1)
    )
    db.add(reset_token)
    db.commit()
    
    # Send email with reset link
    reset_link = f"{settings.SERVER_URL}/reset-password?token={token}"
    await send_password_reset_email(user.email, reset_link, db)
    
    return {"detail": "If the username exists, a password reset link will be sent to the registered email address."}

@router.post("/reset-password", response_model=dict)
async def reset_password(
    req: PasswordResetConfirm,
    db: Session = Depends(get_db)
):
    # Find the token
    db_token = db.query(PasswordResetToken).filter(PasswordResetToken.token == req.token).first()
    if not db_token or db_token.used or db_token.expires_at < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Invalid or expired token.")

    user = db.query(User).filter(User.id == db_token.user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid token.")

    if req.new_password != req.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")

    if user.verify_password(req.new_password):
        raise HTTPException(status_code=400, detail="New password must be different from the old password.")

    # Set new password
    user.set_password(req.new_password)
    db_token.used = True
    db.commit()
    return {"detail": "Password has been reset successfully."} 