from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List, Dict
import logging
from backend.database import get_db
from ..models import MenuItem, UserRole, RolePermission
from backend.shared_models import User
from ..schemas import MenuItemCreate, MenuItemUpdate, MenuItem as MenuItemSchema
from backend.auth import get_current_active_user

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

router = APIRouter()

@router.post("/", response_model=MenuItemSchema)
async def create_menu_item(
    menu_item: MenuItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    try:
        logger.info(f"Creating new menu item with code: {menu_item.code}")
        
        # Check if menu item code already exists
        existing_item = db.query(MenuItem).filter(MenuItem.code == menu_item.code).first()
        if existing_item:
            logger.warning(f"Menu item code {menu_item.code} already exists")
            raise HTTPException(status_code=400, detail="Menu item code already exists")
        
        db_menu_item = MenuItem(**menu_item.dict())
        db_menu_item.created_by = current_user.id
        db_menu_item.last_updated_by = current_user.id
        
        logger.info(f"Adding menu item to database: {db_menu_item.code}")
        db.add(db_menu_item)
        db.commit()
        db.refresh(db_menu_item)
        logger.info(f"Successfully created menu item with ID: {db_menu_item.id}")
        return db_menu_item
    except Exception as e:
        logger.error(f"Error creating menu item: {str(e)}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create menu item: {str(e)}")

@router.get("/", response_model=List[MenuItemSchema])
async def read_menu_items(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    menu_items = db.query(MenuItem).offset(skip).limit(limit).all()
    return menu_items

@router.get("", response_model=List[MenuItemSchema], include_in_schema=False)
async def read_menu_items_no_slash(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await read_menu_items(skip, limit, db, current_user)

@router.post("", response_model=MenuItemSchema, include_in_schema=False)
async def create_menu_item_no_slash(
    menu_item: MenuItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    return await create_menu_item(menu_item, db, current_user)

@router.get("/user-menu", response_model=List[Dict])
async def get_user_menu(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    try:
        # Get user roles
        user_roles = db.query(UserRole).filter(
            UserRole.user_id == current_user.id,
            UserRole.is_active == True
        ).all()
        role_ids = [role.role_id for role in user_roles]
        
        # If user has no roles, return empty menu
        if not role_ids:
            print(f"User {current_user.username} (ID: {current_user.id}) has no roles assigned")
            return []
        
        # Get menu items with permissions
        menu_permissions = db.query(RolePermission).filter(
            RolePermission.role_id.in_(role_ids),
            RolePermission.is_active == True,
            RolePermission.can_view == True
        ).options(joinedload(RolePermission.menu_item)).all()
        
        # If no menu permissions found, return empty menu
        if not menu_permissions:
            print(f"User {current_user.username} (ID: {current_user.id}) has no menu permissions")
            return []

        # Build menu tree
        menu_items = {}
        root_items = []
        
        # First pass: Create all menu items
        for perm in menu_permissions:
            if not perm.menu_item or not perm.menu_item.is_active:
                continue
                
            item = perm.menu_item
            menu_item = {
                "id": item.id,
                "code": item.code,
                "title": item.title,
                "route": item.route,
                "icon": item.icon,
                "order_sequence": item.order_sequence,
                "parent_menu_flag": item.parent_menu_flag,
                "api_endpoint": item.api_endpoint,
                "module_id": item.module_id,
                "children": []
            }
            
            menu_items[item.id] = menu_item
        
        # Second pass: Build the hierarchy (defensive version)
        for item_id, menu_item in menu_items.items():
            try:
                original_item = next(
                    perm.menu_item for perm in menu_permissions 
                    if perm.menu_item and perm.menu_item.id == item_id
                )
                # Defensive: Only add as child if parent is in menu_items
                if original_item.parent_id:
                    if original_item.parent_id in menu_items:
                        menu_items[original_item.parent_id]["children"].append(menu_item)
                    else:
                        # Parent is not accessible to this user, skip and log
                        logger.warning(
                            f"Menu item {menu_item['title']} (ID {item_id}) has parent ID {original_item.parent_id} "
                            f"which is not accessible to user {current_user.username} (user_id={current_user.id})"
                        )
                        # Treat as root so it's not lost
                        root_items.append(menu_item)
                else:
                    # This is a root menu item (either a parent menu or a standalone item)
                    root_items.append(menu_item)
            except Exception as e:
                logger.error(f"Error building menu hierarchy for item_id={item_id}: {str(e)}")
                # Optionally skip this item or treat as root
                continue
        
        # Sort root items by order_sequence
        root_items.sort(key=lambda x: x["order_sequence"])
        
        # Sort children within each parent by order_sequence
        for item in menu_items.values():
            if item["children"]:
                item["children"].sort(key=lambda x: x["order_sequence"])
        
        return root_items
        
    except Exception as e:
        print(f"Error in get_user_menu for user {current_user.username}: {str(e)}")
        # Return empty menu on error instead of crashing
        return []

@router.get("/{menu_item_id}", response_model=MenuItemSchema)
async def read_menu_item(
    menu_item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    menu_item = db.query(MenuItem).filter(MenuItem.id == menu_item_id).first()
    if menu_item is None:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return menu_item

@router.put("/{menu_item_id}", response_model=MenuItemSchema)
async def update_menu_item(
    menu_item_id: int,
    menu_item: MenuItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    try:
        logger.info(f"Updating menu item with ID: {menu_item_id}")
        
        db_menu_item = db.query(MenuItem).filter(MenuItem.id == menu_item_id).first()
        if db_menu_item is None:
            logger.warning(f"Menu item with ID {menu_item_id} not found")
            raise HTTPException(status_code=404, detail="Menu item not found")
        
        # Check if menu item code is being changed and if it already exists
        if menu_item.code != db_menu_item.code:
            existing_item = db.query(MenuItem).filter(MenuItem.code == menu_item.code).first()
            if existing_item:
                logger.warning(f"Menu item code {menu_item.code} already exists")
                raise HTTPException(status_code=400, detail="Menu item code already exists")
        
        logger.info(f"Updating menu item fields: {menu_item.dict()}")
        for key, value in menu_item.dict().items():
            setattr(db_menu_item, key, value)
        
        db_menu_item.last_updated_by = current_user.id
        db.commit()
        db.refresh(db_menu_item)
        logger.info(f"Successfully updated menu item with ID: {menu_item_id}")
        return db_menu_item
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating menu item: {str(e)}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update menu item: {str(e)}")

@router.delete("/{menu_item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_menu_item(
    menu_item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    try:
        logger.info(f"Deleting menu item with ID: {menu_item_id}")
        
        menu_item = db.query(MenuItem).filter(MenuItem.id == menu_item_id).first()
        if menu_item is None:
            logger.warning(f"Menu item with ID {menu_item_id} not found")
            raise HTTPException(status_code=404, detail="Menu item not found")
        
        # Delete associated role permissions first
        logger.info(f"Deleting role permissions for menu item ID: {menu_item_id}")
        db.query(RolePermission).filter(RolePermission.menu_id == menu_item_id).delete()
        
        # Delete the menu item
        logger.info(f"Deleting menu item with ID: {menu_item_id}")
        db.delete(menu_item)
        db.commit()
        logger.info(f"Successfully deleted menu item with ID: {menu_item_id}")
        return None
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting menu item: {str(e)}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete menu item: {str(e)}") 