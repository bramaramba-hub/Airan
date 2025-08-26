from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from backend.shared_models import User
from ..schemas import UserCreate, UserUpdate, User as UserSchema
from backend.auth import get_current_active_user, get_password_hash
import logging

router = APIRouter()
logger = logging.getLogger(__name__)

@router.post("", response_model=UserSchema)
@router.post("/", response_model=UserSchema)
async def create_user(
    user: UserCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    try:
        # Check if username or email already exists
        if db.query(User).filter(User.username == user.username).first():
            raise HTTPException(status_code=400, detail="Username already registered")
        if db.query(User).filter(User.email == user.email).first():
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Create new user
        db_user = User(
            username=user.username,
            email=user.email,
            tenant_id=user.tenant_id,
            preferred_language=user.preferred_language,
            created_by=current_user.id,
            last_updated_by=current_user.id,
            is_active=True
        )
        db_user.set_password(user.password)
        
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        return db_user
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("", response_model=List[UserSchema])
@router.get("/", response_model=List[UserSchema])
async def read_users(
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
        
        logger.debug(f"Reading users with roles: {roles}, tenant_id: {tenant_id}")
        
        # Check if user has admin module access
        has_admin_access = any(
            role.get("module_id") == 1  # ID 1 is the admin module
            for role in roles
        )
        
        logger.debug(f"User has admin access: {has_admin_access}")
        
        # Return all users for admin users, otherwise filter by tenant
        try:
            query = db.query(User)
            if not has_admin_access:
                query = query.filter(User.tenant_id == tenant_id)
            
            users = query.offset(skip).limit(limit).all()
            logger.debug(f"Fetched {len(users)} users")
            
            # Validate each user can be serialized
            result = []
            for user in users:
                try:
                    logger.debug(f"Processing user: id={user.id}, username={user.username}, email={user.email}, tenant_id={user.tenant_id}")
                    logger.debug(f"User audit fields: created_by={user.created_by}, last_updated_by={user.last_updated_by}, create_date={user.create_date}, last_update_date={user.last_update_date}")
                    # Try to serialize the user to catch any validation errors
                    user_dict = UserSchema.from_orm(user).dict()
                    logger.debug(f"Successfully serialized user: {user_dict}")
                    result.append(user)
                except Exception as user_error:
                    logger.error(f"Error processing user {user.username}: {str(user_error)}", exc_info=True)
                    logger.error(f"User data: {vars(user)}")
            
            return result
        except Exception as db_error:
            logger.error(f"Database error while fetching users: {str(db_error)}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Database error: {str(db_error)}"
            )
    except Exception as e:
        logger.error(f"Error reading users: {str(e)}", exc_info=True)
        logger.error(f"Request state: roles={request.state.roles}, tenant_id={request.state.tenant_id}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error reading users: {str(e)}"
        )

@router.get("/{user_id}", response_model=UserSchema)
async def read_user(
    user_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    try:
        # Get user roles from token
        roles = request.state.roles
        tenant_id = request.state.tenant_id
        
        # Check if user has admin module access
        has_admin_access = any(
            role.get("module_id") == 1  # ID 1 is the admin module
            for role in roles
        )
        
        # Build query based on access level
        query = db.query(User).filter(User.id == user_id)
        if not has_admin_access:
            query = query.filter(User.tenant_id == tenant_id)
        
        user = query.first()
        if user is None:
            raise HTTPException(status_code=404, detail="User not found")
        return user
    except Exception as e:
        logger.error(f"Error reading user: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error reading user: {str(e)}"
        )

@router.put("/{user_id}", response_model=UserSchema)
async def update_user(
    user_id: int,
    user: UserUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    try:
        # Get user roles from token
        roles = request.state.roles
        tenant_id = request.state.tenant_id
        
        # Check if user has admin module access
        has_admin_access = any(
            role.get("module_id") == 1  # ID 1 is the admin module
            for role in roles
        )
        
        # Build query based on access level
        query = db.query(User).filter(User.id == user_id)
        if not has_admin_access:
            query = query.filter(User.tenant_id == tenant_id)
        
        db_user = query.first()
        if db_user is None:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Check username and email uniqueness if they are being updated
        if user.username != db_user.username and db.query(User).filter(User.username == user.username).first():
            raise HTTPException(status_code=400, detail="Username already registered")
        if user.email != db_user.email and db.query(User).filter(User.email == user.email).first():
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Update user data
        update_data = user.dict(exclude_unset=True)
        if 'password' in update_data and update_data['password']:
            db_user.set_password(update_data.pop('password'))
        for key, value in update_data.items():
            setattr(db_user, key, value)
        
        db_user.last_updated_by = current_user.id
        db.commit()
        db.refresh(db_user)
        return db_user
    except Exception as e:
        logger.error(f"Error updating user: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error updating user: {str(e)}"
        )

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    try:
        # Get user roles from token
        roles = request.state.roles
        tenant_id = request.state.tenant_id
        
        # Check if user has admin module access
        has_admin_access = any(
            role.get("module_id") == 1  # ID 1 is the admin module
            for role in roles
        )
        
        # Build query based on access level
        query = db.query(User).filter(User.id == user_id)
        if not has_admin_access:
            query = query.filter(User.tenant_id == tenant_id)
        
        user = query.first()
        if user is None:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Soft delete
        user.is_active = False
        user.last_updated_by = current_user.id
        db.commit()
        return None
    except Exception as e:
        logger.error(f"Error deleting user: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting user: {str(e)}"
        ) 