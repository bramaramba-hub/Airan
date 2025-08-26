from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from ..models import Role, RolePermission, UserRole
from backend.shared_models import User
from ..schemas import RoleCreate, RoleUpdate, Role as RoleSchema
from backend.auth import get_current_active_user

router = APIRouter()

@router.post("/", response_model=RoleSchema)
async def create_role(
    role: RoleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Check if role code already exists
    if db.query(Role).filter(Role.code == role.code).first():
        raise HTTPException(status_code=400, detail="Role code already exists")
    
    # Create a new role without setting the ID (let the database auto-generate it)
    role_data = role.dict()
    if 'id' in role_data:
        del role_data['id']
    
    db_role = Role(**role_data)
    db_role.created_by = current_user.id
    db_role.last_updated_by = current_user.id
    
    db.add(db_role)
    db.commit()
    db.refresh(db_role)
    return db_role

@router.get("/", response_model=List[RoleSchema])
async def read_roles(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    roles = db.query(Role).offset(skip).limit(limit).all()
    return roles

@router.get("", response_model=List[RoleSchema], include_in_schema=False)
async def read_roles_no_slash(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await read_roles(skip, limit, db, current_user)

@router.get("/{role_id}", response_model=RoleSchema)
async def read_role(
    role_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    role = db.query(Role).filter(Role.id == role_id).first()
    if role is None:
        raise HTTPException(status_code=404, detail="Role not found")
    return role

@router.put("/{role_id}", response_model=RoleSchema)
async def update_role(
    role_id: int,
    role: RoleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    db_role = db.query(Role).filter(Role.id == role_id).first()
    if db_role is None:
        raise HTTPException(status_code=404, detail="Role not found")
    
    # Check if role code is being changed and if it already exists
    if role.code != db_role.code and db.query(Role).filter(Role.code == role.code).first():
        raise HTTPException(status_code=400, detail="Role code already exists")
    
    for key, value in role.dict().items():
        setattr(db_role, key, value)
    
    db_role.last_updated_by = current_user.id
    db.commit()
    db.refresh(db_role)
    return db_role

@router.delete("/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_role(
    role_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    role = db.query(Role).filter(Role.id == role_id).first()
    if role is None:
        raise HTTPException(status_code=404, detail="Role not found")
    
    # Delete associated user roles and role permissions first
    db.query(RolePermission).filter(RolePermission.role_id == role_id).delete()
    db.query(UserRole).filter(UserRole.role_id == role_id).delete()
    
    # Delete the role
    db.delete(role)
    db.commit()
    return None

@router.post("", response_model=RoleSchema, include_in_schema=False)
async def create_role_no_slash(
    role: RoleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_role(role, db, current_user) 