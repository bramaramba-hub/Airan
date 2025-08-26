from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List
import logging
from backend.database import get_db
from ..models import UserRole, Role, Module
from backend.shared_models import User
from ..schemas import UserRoleCreate, UserRoleUpdate, UserRole as UserRoleSchema
from backend.auth import get_current_active_user

router = APIRouter()
logger = logging.getLogger(__name__)

@router.post("/", response_model=UserRoleSchema)
async def create_user_role(
    user_role: UserRoleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    logger.debug(f"Creating user role with data: {user_role.dict()}")
    
    # Check if user exists
    user = db.query(User).filter(User.id == user_role.user_id).first()
    if not user:
        logger.error(f"User not found: {user_role.user_id}")
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if role exists and get its module_id
    role = db.query(Role).filter(Role.id == user_role.role_id).first()
    if not role:
        logger.error(f"Role not found: {user_role.role_id}")
        raise HTTPException(status_code=404, detail="Role not found")
    
    logger.debug(f"Found role: id={role.id}, module_id={role.module_id}")
    
    # Validate that the module_id matches the role's module_id
    if user_role.module_id != role.module_id:
        logger.error(f"Module ID mismatch: expected {role.module_id}, got {user_role.module_id}")
        raise HTTPException(
            status_code=400, 
            detail=f"Module ID must match the role's module ID. Expected {role.module_id}, got {user_role.module_id}"
        )
    
    # Check if assignment already exists
    existing = db.query(UserRole).filter(
        UserRole.user_id == user_role.user_id,
        UserRole.role_id == user_role.role_id,
        UserRole.module_id == user_role.module_id,
        UserRole.is_active == True
    ).first()
    
    if existing:
        logger.error(f"User role assignment already exists: user_id={user_role.user_id}, role_id={user_role.role_id}, module_id={user_role.module_id}")
        raise HTTPException(status_code=400, detail="User role assignment already exists")
    
    try:
        db_user_role = UserRole(**user_role.dict())
        db_user_role.created_by = current_user.id
        db_user_role.last_updated_by = current_user.id
        
        db.add(db_user_role)
        db.commit()
        db.refresh(db_user_role)
        logger.debug(f"Successfully created user role: {db_user_role.id}")
        return db_user_role
    except Exception as e:
        logger.error(f"Error creating user role: {str(e)}", exc_info=True)
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Error creating user role: {str(e)}"
        )

@router.get("/", response_model=List[UserRoleSchema])
async def read_user_roles(
    request: Request,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    try:
        # Get user roles from token
        roles = request.state.roles
        tenant_id = request.state.tenant_id
        
        logger.debug(f"Reading user roles with roles: {roles}, tenant_id: {tenant_id}")
        
        # Check if user has admin module access
        has_admin_access = any(
            role.get("module_id") == 1  # ID 1 is the admin module
            for role in roles
        )
        
        logger.debug(f"User has admin access: {has_admin_access}")
        
        # Build query based on access level
        try:
            query = db.query(UserRole).join(User).join(Role).join(Module).filter(
                UserRole.is_active == True,
                Role.is_active == True,
                Module.is_active == True
            )
            
            if not has_admin_access:
                query = query.filter(User.tenant_id == tenant_id)
            
            user_roles = query.offset(skip).limit(limit).all()
            logger.debug(f"Fetched {len(user_roles)} user roles")
            
            # Validate each user role can be serialized
            result = []
            for user_role in user_roles:
                try:
                    logger.debug(f"Processing user role: id={user_role.id}, user_id={user_role.user_id}, role_id={user_role.role_id}, module_id={user_role.module_id}")
                    # Try to serialize the user role to catch any validation errors
                    user_role_dict = UserRoleSchema.from_orm(user_role).dict()
                    logger.debug(f"Successfully serialized user role: {user_role_dict}")
                    result.append(user_role)
                except Exception as user_role_error:
                    logger.error(f"Error processing user role {user_role.id}: {str(user_role_error)}", exc_info=True)
                    logger.error(f"User role data: {vars(user_role)}")
            
            return result
        except Exception as db_error:
            logger.error(f"Database error while fetching user roles: {str(db_error)}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Database error: {str(db_error)}"
            )
    except Exception as e:
        logger.error(f"Error reading user roles: {str(e)}", exc_info=True)
        logger.error(f"Request state: roles={request.state.roles}, tenant_id={request.state.tenant_id}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error reading user roles: {str(e)}"
        )

@router.get("/user/{user_id}", response_model=List[UserRoleSchema])
async def read_user_roles_by_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    user_roles = db.query(UserRole).filter(
        UserRole.user_id == user_id,
        UserRole.is_active == True
    ).all()
    return user_roles

@router.get("/{user_role_id}", response_model=UserRoleSchema)
async def read_user_role(
    user_role_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    user_role = db.query(UserRole).filter(UserRole.id == user_role_id).first()
    if user_role is None:
        raise HTTPException(status_code=404, detail="User role not found")
    return user_role

@router.put("/{user_role_id}", response_model=UserRoleSchema)
async def update_user_role(
    user_role_id: int,
    user_role: UserRoleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    db_user_role = db.query(UserRole).filter(UserRole.id == user_role_id).first()
    if db_user_role is None:
        raise HTTPException(status_code=404, detail="User role not found")
    
    # Check if user exists
    user = db.query(User).filter(User.id == user_role.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if role exists
    role = db.query(Role).filter(Role.id == user_role.role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    
    # Check if assignment already exists
    if (user_role.user_id != db_user_role.user_id or 
        user_role.role_id != db_user_role.role_id or 
        user_role.module_id != db_user_role.module_id):
        existing = db.query(UserRole).filter(
            UserRole.user_id == user_role.user_id,
            UserRole.role_id == user_role.role_id,
            UserRole.module_id == user_role.module_id,
            UserRole.is_active == True,
            UserRole.id != user_role_id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="User role assignment already exists")
    
    for key, value in user_role.dict().items():
        setattr(db_user_role, key, value)
    
    db_user_role.last_updated_by = current_user.id
    db.commit()
    db.refresh(db_user_role)
    return db_user_role

@router.delete("/{user_role_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user_role(
    user_role_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    user_role = db.query(UserRole).filter(UserRole.id == user_role_id).first()
    if user_role is None:
        raise HTTPException(status_code=404, detail="User role not found")
    
    # Soft delete
    user_role.is_active = False
    user_role.last_updated_by = current_user.id
    db.commit()
    return None

@router.get("", response_model=List[UserRoleSchema], include_in_schema=False)
async def read_user_roles_no_slash(
    request: Request,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await read_user_roles(request, skip, limit, db, current_user)

@router.post("", response_model=UserRoleSchema, include_in_schema=False)
async def create_user_role_no_slash(
    user_role: UserRoleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_user_role(user_role, db, current_user) 