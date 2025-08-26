from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from decimal import Decimal

from backend.database import get_db
from backend.shared_models import AccountTax
from ..schemas import AccountTaxCreate, AccountTaxUpdate, AccountTax as AccountTaxSchema
from backend.auth import SECRET_KEY, ALGORITHM
import jwt

router = APIRouter(prefix="/taxes", tags=["Taxes"])

def get_tenant_id_from_token(request: Request) -> Optional[int]:
    """Extract tenant_id from JWT token in Authorization header"""
    try:
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            print(f"🔍 No Authorization header or invalid format: {auth_header}")
            return None
        
        token = auth_header.split(' ')[1]
        print(f"🔍 Token extracted: {token[:20]}...")
        
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        print(f"🔍 JWT payload: {payload}")
        
        tenant_id = payload.get('tenant_id')
        print(f"🔍 Tenant ID from token: {tenant_id}")
        
        return tenant_id
    except Exception as e:
        print(f"🔍 Error extracting tenant_id from token: {str(e)}")
        return None

@router.get("/", response_model=List[AccountTaxSchema])
def list_taxes(
    db: Session = Depends(get_db),
    request: Request = None,
    active_only: bool = True,
    type_tax_use: Optional[str] = None
):
    """List all taxes with optional filtering"""
    try:
        tenant_id = get_tenant_id_from_token(request) if request else None
        
        query = db.query(AccountTax)
        
        # Debug: Get all taxes first to see what's in the table
        all_taxes = db.query(AccountTax).all()
        print(f"🔍 Backend: Found {len(all_taxes)} total taxes in account_tax table")
        for tax in all_taxes:
            print(f"🔍 Backend: Tax ID {tax.id}: {tax.name} ({tax.amount}%), active={tax.active}")
        
        # Filter by active status if requested
        if active_only:
            query = query.filter(AccountTax.active == True)
            print(f"🔍 Backend: After active filter: {query.count()} taxes")
        
        # Add tenant filtering (only if tenant_id is available)
        # Note: company_id field is not available in AccountTax model, skipping tenant filter
        print(f"🔍 Backend: Skipping tenant filter (company_id not available)")
        
        # Filter by tax use type if provided
        if type_tax_use:
            query = query.filter(AccountTax.type_tax_use == type_tax_use)
        
        # Order by sequence
        query = query.order_by(AccountTax.sequence)
        
        taxes = query.all()
        print(f"🔍 Backend: Returning {len(taxes)} taxes after all filters")
        return taxes
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch taxes: {str(e)}"
        )

@router.get("/test/all")
def list_all_taxes_test(db: Session = Depends(get_db)):
    """Test endpoint to get ALL taxes without any filtering"""
    print("🔍 Backend: Testing - Getting ALL taxes without filtering")
    
    # Get all taxes without any filtering
    all_taxes = db.query(AccountTax).all()
    print(f"🔍 Backend: Found {len(all_taxes)} total taxes in database")
    
    # Simple serialization
    tax_data = []
    for tax in all_taxes:
        tax_data.append({
            'id': tax.id,
            'name': tax.name,
            'amount': tax.amount,
            'active': tax.active,
            'type_tax_use': tax.type_tax_use
        })
    
    print(f"🔍 Backend: Returning {len(tax_data)} taxes (test endpoint)")
    if tax_data:
        print(f"🔍 Backend: Sample tax: {tax_data[0]}")
    
    return tax_data

@router.get("/{tax_id}", response_model=AccountTaxSchema)
def get_tax(
    tax_id: int,
    db: Session = Depends(get_db),
    request: Request = None
):
    """Get a specific tax by ID"""
    try:
        tax = db.query(AccountTax).filter(AccountTax.id == tax_id).first()
        if not tax:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Tax not found"
            )
        return tax
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch tax: {str(e)}"
        )

@router.post("/", response_model=AccountTaxSchema, status_code=status.HTTP_201_CREATED)
def create_tax(
    tax_data: AccountTaxCreate,
    db: Session = Depends(get_db),
    request: Request = None
):
    """Create a new tax"""
    try:
        tenant_id = get_tenant_id_from_token(request) if request else None
        
        # Create new tax instance
        new_tax = AccountTax(
            **tax_data.model_dump(),
            create_uid=1,  # Default user ID
            write_uid=1    # Default user ID
        )
        
        db.add(new_tax)
        db.commit()
        db.refresh(new_tax)
        
        return new_tax
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create tax: {str(e)}"
        )

@router.put("/{tax_id}", response_model=AccountTaxSchema)
def update_tax(
    tax_id: int,
    tax_data: AccountTaxUpdate,
    db: Session = Depends(get_db),
    request: Request = None
):
    """Update an existing tax"""
    try:
        tax = db.query(AccountTax).filter(AccountTax.id == tax_id).first()
        if not tax:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Tax not found"
            )
        
        # Update only provided fields
        update_data = tax_data.model_dump(exclude_unset=True)
        update_data["write_uid"] = 1  # Default user ID
        
        for field, value in update_data.items():
            setattr(tax, field, value)
        
        db.commit()
        db.refresh(tax)
        
        return tax
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update tax: {str(e)}"
        )

@router.delete("/{tax_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_tax(
    tax_id: int,
    db: Session = Depends(get_db),
    request: Request = None
):
    """Delete a tax (soft delete by setting active=False)"""
    try:
        tax = db.query(AccountTax).filter(AccountTax.id == tax_id).first()
        if not tax:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Tax not found"
            )
        
        # Soft delete by setting active=False
        tax.active = False
        tax.write_uid = 1  # Default user ID
        
        db.commit()
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete tax: {str(e)}"
        ) 