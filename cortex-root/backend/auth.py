from datetime import datetime, timedelta
from typing import Optional, List, Dict
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
import logging
from .database import get_db
from .modules.admin.models import User, UserRole, Role, Module
from .modules.admin.schemas import TokenData
from os import getenv
from dotenv import load_dotenv
from .utils.password import get_password_hash, verify_password

load_dotenv()

logger = logging.getLogger("cortex-admin")

# Configuration
SECRET_KEY = getenv("SECRET_KEY", "your-secret-key-here")
ALGORITHM = getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(
    request: Request,
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            logger.error("No username found in token")
            raise credentials_exception
        token_data = TokenData(username=username)
        
        # Store roles and modules in request state
        request.state.roles = payload.get("roles", [])
        request.state.tenant_id = payload.get("tenant_id")
        
        logger.debug(f"Token payload: {payload}")
        logger.debug(f"User roles: {request.state.roles}")
        logger.debug(f"Tenant ID: {request.state.tenant_id}")
    except JWTError as e:
        logger.error(f"JWT decode error: {str(e)}")
        raise credentials_exception
    
    user = db.query(User).filter(
        User.username == token_data.username,
        User.is_active == True
    ).first()
    
    if user is None:
        logger.error(f"User not found: {token_data.username}")
        raise credentials_exception
    
    # Verify user has access to the requested module
    path = request.url.path
    logger.debug(f"Checking access for path: {path}")

    # Skip module access check for /api/admin/menu-items/user-menu
    if path == "/api/admin/menu-items/user-menu":
        return user

    if not (
        path.startswith("/api/auth")
        or path.startswith("/api/admin/auth")
        or path == "/api/change-password"
        or path.startswith("/api/smtp")
        or path.startswith("/api/crm")  # Temporary bypass for CRM module
    ):
        # Get module code from request state (set by add_module_code middleware)
        module_code = getattr(request.state, "module_code", None)
        
        if not module_code:
            logger.error(f"No module code found for path: {path}")
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access to this endpoint is not allowed"
            )
        
        logger.debug(f"Using module code from menu item: {module_code}")
        
        try:
            module = db.query(Module).filter(
                Module.code == module_code,
                Module.is_active == True
            ).first()
            
            if module:
                logger.debug(f"Found module: id={module.id}, code={module.code}, name={module.name}")
                has_access = False
                for role in request.state.roles:
                    logger.debug(f"Checking role: {role}")
                    if role.get("module_id") == module.id:
                        has_access = True
                        logger.debug(f"Access granted through role with module_id={module.id}")
                        break
                
                logger.debug(f"Access check for module {module.code}: {has_access}")
                
                if not has_access:
                    logger.error(f"Access denied to module {module.code} for user {user.username}")
                    logger.error(f"User roles: {request.state.roles}")
                    logger.error(f"Required module_id: {module.id}")
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Access to this module is not allowed"
                    )
            else:
                # Try to find any modules to verify table access
                all_modules = db.query(Module).all()
                logger.error(f"Module not found: {module_code}. Available modules: {[m.code for m in all_modules]}")
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Module {module_code} not found"
                )
        except Exception as e:
            logger.error(f"Database error while looking up module: {str(e)}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Error looking up module: {str(e)}"
            )
    
    return user

async def get_current_active_user(
    current_user: User = Depends(get_current_user)
) -> User:
    if not current_user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user

def authenticate_user(db: Session, username: str, password: str) -> Optional[User]:
    user = db.query(User).filter(User.username == username).first()
    if not user:
        return False
    if not verify_password(password, user.hashed_password):
        return False
    return user