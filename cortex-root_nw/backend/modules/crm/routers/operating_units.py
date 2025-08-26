from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db

from ..models import OperatingUnit
from ..schemas import OperatingUnitCreate, OperatingUnitUpdate, OperatingUnit as OperatingUnitSchema, OperatingUnitList
from datetime import datetime

router = APIRouter(
    tags=["operating-units"]
)

@router.get("", response_model=OperatingUnitList)
def list_operating_units(
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    search: Optional[str] = None,
    company_id: Optional[int] = None,
    active: Optional[bool] = None
):
    query = db.query(OperatingUnit)
    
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
def create_operating_unit(
    operating_unit: OperatingUnitCreate,
    db: Session = Depends(get_db)
):
    db_operating_unit = OperatingUnit(**operating_unit.dict())
    db.add(db_operating_unit)
    db.commit()
    db.refresh(db_operating_unit)
    return db_operating_unit

@router.get("/{operating_unit_id}", response_model=OperatingUnitSchema)
def get_operating_unit(
    operating_unit_id: int,
    db: Session = Depends(get_db)
):
    operating_unit = db.query(OperatingUnit).filter(OperatingUnit.id == operating_unit_id).first()
    if operating_unit is None:
        raise HTTPException(status_code=404, detail="Operating unit not found")
    return operating_unit

@router.put("/{operating_unit_id}", response_model=OperatingUnitSchema)
def update_operating_unit(
    operating_unit_id: int,
    operating_unit: OperatingUnitUpdate,
    db: Session = Depends(get_db)
):
    db_operating_unit = db.query(OperatingUnit).filter(OperatingUnit.id == operating_unit_id).first()
    if db_operating_unit is None:
        raise HTTPException(status_code=404, detail="Operating unit not found")
    
    # Update only provided fields
    update_data = operating_unit.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_operating_unit, field, value)
    
    db_operating_unit.write_date = datetime.utcnow()
    db.commit()
    db.refresh(db_operating_unit)
    return db_operating_unit

@router.delete("/{operating_unit_id}")
def delete_operating_unit(
    operating_unit_id: int,
    db: Session = Depends(get_db)
):
    operating_unit = db.query(OperatingUnit).filter(OperatingUnit.id == operating_unit_id).first()
    if operating_unit is None:
        raise HTTPException(status_code=404, detail="Operating unit not found")
    
    db.delete(operating_unit)
    db.commit()
    return {"message": "Operating unit deleted successfully"}

@router.delete("/bulk/delete")
def bulk_delete_operating_units(
    unit_ids: List[int],
    db: Session = Depends(get_db)
):
    if not unit_ids:
        raise HTTPException(status_code=400, detail="No unit IDs provided")
    
    # Find all units to delete
    units_to_delete = db.query(OperatingUnit).filter(OperatingUnit.id.in_(unit_ids)).all()
    
    if len(units_to_delete) != len(unit_ids):
        raise HTTPException(status_code=404, detail="Some operating units not found")
    
    # Delete all units
    for unit in units_to_delete:
        db.delete(unit)
    
    db.commit()
    return {"message": f"Successfully deleted {len(units_to_delete)} operating units"} 