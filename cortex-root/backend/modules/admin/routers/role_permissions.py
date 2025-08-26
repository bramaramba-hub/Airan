from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from ..models import RolePermission, Role, MenuItem
from backend.shared_models import User
from ..schemas import RolePermissionCreate, RolePermissionUpdate, RolePermission as RolePermissionSchema
from backend.auth import get_current_active_user

router = APIRouter()

@router.post("/", response_model=RolePermissionSchema)
async def create_role_permission(
    role_permission: RolePermissionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Check if role exists
    role = db.query(Role).filter(Role.id == role_permission.role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    
    # Check if menu item exists
    menu_item = db.query(MenuItem).filter(MenuItem.id == role_permission.menu_id).first()
    if not menu_item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    
    # Check if permission already exists
    existing = db.query(RolePermission).filter(
        RolePermission.role_id == role_permission.role_id,
        RolePermission.menu_id == role_permission.menu_id,
        RolePermission.is_active == True
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="Role permission already exists")
    
    # Create role permission without setting the ID (let the database auto-generate it)
    role_permission_data = role_permission.dict()
    if 'id' in role_permission_data:
        del role_permission_data['id']
    
    db_role_permission = RolePermission(**role_permission_data)
    db_role_permission.created_by = current_user.id
    db_role_permission.last_updated_by = current_user.id
    
    # Compute and set the permissions value
    db_role_permission.compute_permissions()
    
    db.add(db_role_permission)
    db.commit()
    db.refresh(db_role_permission)
    return db_role_permission

@router.get("/", response_model=List[RolePermissionSchema])
async def read_role_permissions(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    role_permissions = db.query(RolePermission).filter(
        RolePermission.is_active == True
    ).offset(skip).limit(limit).all()
    return role_permissions

@router.get("/role/{role_id}", response_model=List[RolePermissionSchema])
async def read_role_permissions_by_role(
    role_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    role_permissions = db.query(RolePermission).filter(
        RolePermission.role_id == role_id,
        RolePermission.is_active == True
    ).all()
    return role_permissions

@router.get("/{role_permission_id}", response_model=RolePermissionSchema)
async def read_role_permission(
    role_permission_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    role_permission = db.query(RolePermission).filter(RolePermission.id == role_permission_id).first()
    if role_permission is None:
        raise HTTPException(status_code=404, detail="Role permission not found")
    return role_permission

@router.put("/{role_permission_id}", response_model=RolePermissionSchema)
async def update_role_permission(
    role_permission_id: int,
    role_permission: RolePermissionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    db_role_permission = db.query(RolePermission).filter(RolePermission.id == role_permission_id).first()
    if db_role_permission is None:
        raise HTTPException(status_code=404, detail="Role permission not found")
    
    # Check if role exists
    role = db.query(Role).filter(Role.id == role_permission.role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    
    # Check if menu item exists
    menu_item = db.query(MenuItem).filter(MenuItem.id == role_permission.menu_id).first()
    if not menu_item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    
    # Check if permission already exists
    if (role_permission.role_id != db_role_permission.role_id or 
        role_permission.menu_id != db_role_permission.menu_id):
        existing = db.query(RolePermission).filter(
            RolePermission.role_id == role_permission.role_id,
            RolePermission.menu_id == role_permission.menu_id,
            RolePermission.is_active == True,
            RolePermission.id != role_permission_id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Role permission already exists")
    
    for key, value in role_permission.dict().items():
        setattr(db_role_permission, key, value)
    
    # Compute and update the permissions value
    db_role_permission.compute_permissions()
    
    db_role_permission.last_updated_by = current_user.id
    db.commit()
    db.refresh(db_role_permission)
    return db_role_permission

@router.delete("/{role_permission_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_role_permission(
    role_permission_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    role_permission = db.query(RolePermission).filter(RolePermission.id == role_permission_id).first()
    if role_permission is None:
        raise HTTPException(status_code=404, detail="Role permission not found")
    
    # Soft delete
    role_permission.is_active = False
    role_permission.last_updated_by = current_user.id
    db.commit()
    return None

@router.get("", response_model=List[RolePermissionSchema], include_in_schema=False)
async def read_role_permissions_no_slash(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await read_role_permissions(skip, limit, db, current_user)

@router.post("", response_model=RolePermissionSchema, include_in_schema=False)
async def create_role_permission_no_slash(
    role_permission: RolePermissionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_role_permission(role_permission, db, current_user) 