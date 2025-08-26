from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db

from ..models import OperatingUnit
from ..schemas import OperatingUnitCreate, OperatingUnitUpdate, OperatingUnit as OperatingUnitSchema, OperatingUnitList
from datetime import datetime

router = APIRouter(
    tags=["branches"]
)

@router.get("", response_model=OperatingUnitList)
def list_branches(
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    search: Optional[str] = None,
    company_id: Optional[int] = None,
    active: Optional[bool] = None
):
    query = db.query(OperatingUnit)
    
    # Filter for branches only (work_unit_type = 'Branch')
    query = query.filter(OperatingUnit.work_unit_type == 'Branch')
    
    # Apply filters
    if search:
        search = f"%{search}%"
        query = query.filter(
            (OperatingUnit.name.ilike(search)) |
            (OperatingUnit.code.ilike(search)) |
            (OperatingUnit.sol_id.ilike(search))
        )
    
    if company_id:
        query = query.filter(OperatingUnit.company_id == company_id)
    
    if active is not None:
        query = query.filter(OperatingUnit.active == active)
    
    # Get total count
    total = query.count()
    
    # Apply pagination
    items = query.offset(skip).limit(limit).all()
    
    # Calculate pages
    pages = (total + limit - 1) // limit
    
    return {
        "items": items,
        "total": total,
        "page": skip // limit + 1,
        "size": limit,
        "pages": pages
    }

@router.post("/", response_model=OperatingUnitSchema)
def create_branch(
    branch: OperatingUnitCreate,
    db: Session = Depends(get_db)
):
    # Ensure the work_unit_type is set to 'Branch'
    branch_data = branch.dict()
    branch_data['work_unit_type'] = 'Branch'
    
    db_branch = OperatingUnit(**branch_data)
    db.add(db_branch)
    db.commit()
    db.refresh(db_branch)
    return db_branch

@router.get("/{branch_id}", response_model=OperatingUnitSchema)
def get_branch(
    branch_id: int,
    db: Session = Depends(get_db)
):
    branch = db.query(OperatingUnit).filter(
        OperatingUnit.id == branch_id,
        OperatingUnit.work_unit_type == 'Branch'
    ).first()
    if branch is None:
        raise HTTPException(status_code=404, detail="Branch not found")
    return branch

@router.put("/{branch_id}", response_model=OperatingUnitSchema)
def update_branch(
    branch_id: int,
    branch: OperatingUnitUpdate,
    db: Session = Depends(get_db)
):
    db_branch = db.query(OperatingUnit).filter(
        OperatingUnit.id == branch_id,
        OperatingUnit.work_unit_type == 'Branch'
    ).first()
    if db_branch is None:
        raise HTTPException(status_code=404, detail="Branch not found")
    
    # Update only provided fields
    update_data = branch.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_branch, field, value)
    
    # Ensure work_unit_type remains 'Branch'
    db_branch.work_unit_type = 'Branch'
    db_branch.write_date = datetime.utcnow()
    db.commit()
    db.refresh(db_branch)
    return db_branch

@router.delete("/{branch_id}")
def delete_branch(
    branch_id: int,
    db: Session = Depends(get_db)
):
    branch = db.query(OperatingUnit).filter(
        OperatingUnit.id == branch_id,
        OperatingUnit.work_unit_type == 'Branch'
    ).first()
    if branch is None:
        raise HTTPException(status_code=404, detail="Branch not found")
    
    db.delete(branch)
    db.commit()
    return {"message": "Branch deleted successfully"}

@router.delete("/bulk/delete")
def bulk_delete_branches(
    branch_ids: List[int],
    db: Session = Depends(get_db)
):
    if not branch_ids:
        raise HTTPException(status_code=400, detail="No branch IDs provided")
    
    # Find all branches to delete
    branches_to_delete = db.query(OperatingUnit).filter(
        OperatingUnit.id.in_(branch_ids),
        OperatingUnit.work_unit_type == 'Branch'
    ).all()
    
    if len(branches_to_delete) != len(branch_ids):
        raise HTTPException(status_code=404, detail="Some branches not found")
    
    # Delete all branches
    for branch in branches_to_delete:
        db.delete(branch)
    
    db.commit()
    return {"message": f"Successfully deleted {len(branches_to_delete)} branches"} 