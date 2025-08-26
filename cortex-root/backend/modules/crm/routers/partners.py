from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from sqlalchemy import inspect, text
from typing import List, Optional
from backend.database import get_db
from ..models import SysPartner, SysPartnerBankAccount, SysPartnerContact
from ..schemas import SysPartner as SysPartnerSchema, SysPartnerCreate, SysPartnerUpdate, SysPartnerBankAccount as SysPartnerBankAccountSchema, SysPartnerBankAccountCreate, SysPartnerContact as SysPartnerContactSchema, SysPartnerContactCreate, SysPartnerContactUpdate
from pydantic import BaseModel
import jwt
from backend.auth import SECRET_KEY, ALGORITHM, get_current_user
from backend.shared_models import User

router = APIRouter(tags=["partners"])

def get_tenant_id_from_token(request: Request) -> Optional[int]:
    """Extract tenant_id from JWT token in Authorization header"""
    try:
        # First, try to get tenant_id from request.state (set by auth middleware)
        if hasattr(request.state, 'tenant_id') and request.state.tenant_id is not None:
            print(f"🔍 Tenant ID from request.state: {request.state.tenant_id}")
            return request.state.tenant_id
        
        # Fallback to JWT token decoding
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            print(f"🔍 No Authorization header or invalid format: {auth_header}")
            return None
        
        token = auth_header.split(' ')[1]
        print(f"🔍 Token extracted: {token[:20]}...")
        
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        print(f"🔍 JWT payload: {payload}")
        print(f"🔍 JWT payload keys: {list(payload.keys())}")
        
        tenant_id = payload.get('tenant_id')
        print(f"🔍 Tenant ID from token: {tenant_id}")
        print(f"🔍 Tenant ID type: {type(tenant_id)}")
        
        return tenant_id
    except Exception as e:
        print(f"🔍 Error extracting tenant_id from token: {str(e)}")
        import traceback
        print(f"🔍 Full traceback: {traceback.format_exc()}")
        return None

class CreateCustomerFromLeadRequest(BaseModel):
    lead_id: int
    company_name: Optional[str] = None
    contact_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    website: Optional[str] = None
    street: Optional[str] = None
    street2: Optional[str] = None
    city: Optional[str] = None
    state_id: Optional[int] = None
    zip: Optional[str] = None
    country_id: Optional[int] = None
    function: Optional[str] = None
    title: Optional[str] = None

@router.post("/partners", response_model=SysPartnerSchema)
def create_partner(
    partner: SysPartnerCreate, 
    db: Session = Depends(get_db), 
    request: Request = None,
    current_user: User = Depends(get_current_user)
):
    """Create a new partner"""
    print("🔍 Backend: Creating new partner")
    print(f"🔍 Backend: Partner data received: {partner.dict()}")
    print(f"🔍 Backend: Current user: {current_user.username}")
    print(f"🔍 Backend: Current user tenant_id: {current_user.tenant_id}")
    
    partner_data = partner.dict()
    
    # Set tenant_id from current user (most reliable method)
    if current_user and current_user.tenant_id:
        partner_data['tenant_id'] = current_user.tenant_id
        print(f"🔍 Backend: Setting tenant_id from current user: {current_user.tenant_id}")
    else:
        # Fallback to JWT token extraction
        tenant_id = get_tenant_id_from_token(request) if request else None
        if tenant_id:
            partner_data['tenant_id'] = tenant_id
            print(f"🔍 Backend: Setting tenant_id from JWT: {tenant_id}")
        else:
            print("🔍 Backend: Warning - No tenant_id found!")
    
    db_partner = SysPartner(**partner_data)
    db.add(db_partner)
    db.commit()
    db.refresh(db_partner)
    
    print(f"🔍 Backend: Partner created with ID: {db_partner.id}")
    print(f"🔍 Backend: Saved partner data:")
    print(f"   ID: {db_partner.id}")
    print(f"   Name: {db_partner.name}")
    print(f"   Email: {db_partner.email}")
    print(f"   Phone: {db_partner.phone}")
    print(f"   Company Name: {db_partner.company_name}")
    print(f"   City: {db_partner.city}")
    print(f"   Is Company: {db_partner.is_company}")
    print(f"   Active: {db_partner.active}")
    print(f"   Tenant ID: {db_partner.tenant_id}")
    print("   ---")
    
    return db_partner

@router.get("/partners/{id}", response_model=SysPartnerSchema)
def get_partner(id: int, db: Session = Depends(get_db), request: Request = None):
    """Get a partner by ID"""
    print(f"🔍 Backend: Getting single partner with ID: {id}")
    
    query = db.query(SysPartner).filter(SysPartner.id == id)
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(SysPartner.tenant_id == tenant_id)
    
    partner = query.first()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    print(f"🔍 Backend: Single partner data:")
    print(f"   ID: {partner.id}")
    print(f"   Name: {partner.name}")
    print(f"   Email: {partner.email}")
    print(f"   Phone: {partner.phone}")
    print(f"   Company Name: {partner.company_name}")
    print(f"   City: {partner.city}")
    print(f"   Is Company: {partner.is_company}")
    print(f"   Active: {partner.active}")
    print(f"   Display Name: {partner.display_name}")
    print("   ---")
    
    return partner

@router.put("/partners/{id}", response_model=SysPartnerSchema)
def update_partner(id: int, partner: SysPartnerUpdate, db: Session = Depends(get_db), request: Request = None):
    """Update a partner"""
    query = db.query(SysPartner).filter(SysPartner.id == id)
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(SysPartner.tenant_id == tenant_id)
    
    db_partner = query.first()
    if not db_partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    for field, value in partner.dict(exclude_unset=True).items():
        setattr(db_partner, field, value)
    
    db.commit()
    db.refresh(db_partner)
    return db_partner

@router.delete("/partners/{id}")
def delete_partner(id: int, db: Session = Depends(get_db), request: Request = None):
    """Delete a partner"""
    query = db.query(SysPartner).filter(SysPartner.id == id)
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(SysPartner.tenant_id == tenant_id)
    
    partner = query.first()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    db.delete(partner)
    db.commit()
    return {"message": "Partner deleted successfully"}

@router.get("/partners")
def list_partners(
    skip: int = 0, 
    limit: int = 100, 
    search: str = None,
    db: Session = Depends(get_db),
    request: Request = None,
    current_user: User = Depends(get_current_user)
):
    """Get all partners with optional search and pagination"""
    print("🔍 Backend: Starting list_partners query - MAIN PARTNERS ENDPOINT")
    
    query = db.query(SysPartner)
    
    # Add tenant filtering (only if tenant_id is available)
    tenant_id = current_user.tenant_id if current_user else None
    print(f"🔍 Backend: Tenant ID from current user: {tenant_id}")
    
    if tenant_id:
        query = query.filter(SysPartner.tenant_id == tenant_id)
        print(f"🔍 Backend: Filtering by tenant_id: {tenant_id}")
    else:
        # Fallback to JWT token extraction
        tenant_id = get_tenant_id_from_token(request) if request else None
        print(f"🔍 Backend: Tenant ID from JWT fallback: {tenant_id}")
        
        if tenant_id:
            query = query.filter(SysPartner.tenant_id == tenant_id)
            print(f"🔍 Backend: Filtering by tenant_id from JWT: {tenant_id}")
        else:
            # If no tenant_id, return all active partners (for development/testing)
            print("🔍 Backend: No tenant_id found, returning all active partners")
            query = query.filter(SysPartner.active == True)
    
    if search:
        query = query.filter(
            SysPartner.name.ilike(f"%{search}%") |
            SysPartner.email.ilike(f"%{search}%") |
            SysPartner.company_name.ilike(f"%{search}%")
        )
    
    partners = query.offset(skip).limit(limit).all()
    
    print(f"🔍 Backend: Found {len(partners)} partners")
    
    # Manual serialization to ensure all fields are included
    partner_data = []
    for partner in partners:
        partner_data.append({
            'id': partner.id,
            'name': partner.name,
            'display_name': partner.display_name,
            'email': partner.email,
            'phone': partner.phone,
            'mobile': partner.mobile,
            'website': partner.website,
            'active': partner.active,
            'is_company': partner.is_company,
            'company_name': partner.company_name,
            'street': partner.street,
            'street2': partner.street2,
            'city': partner.city,
            'state_id': partner.state_id,
            'zip': partner.zip,
            'country_id': partner.country_id,
            'trade_license_no': partner.trade_license_no,
            'tax_identification_no': partner.tax_identification_no,
            'wht_number': partner.wht_number,
            'status': partner.status,
            'property_account_receivable_id': partner.property_account_receivable_id,
            'property_account_payable_id': partner.property_account_payable_id,
            'contact_type': partner.contact_type,
            'contact_name': partner.contact_name,
            'title': partner.title,
            'job_position': partner.job_position,
            'internal_notes': partner.internal_notes,
            'fax_no': partner.fax_no,
            'state': partner.state,
            'country': partner.country,
            'tenant_id': partner.tenant_id,
            'created_by': partner.created_by,
            'updated_by': partner.updated_by,
            'created_at': partner.created_at,
            'updated_at': partner.updated_at
        })
    
    print(f"🔍 Backend: Returning {len(partner_data)} partners with all fields")
    
    # Debug: Print the first partner data to verify
    if partner_data:
        print(f"🔍 Backend: First partner data sample: {partner_data[0]}")
    else:
        print("🔍 Backend: No partners found in database")
    
    return partner_data

@router.get("/partners/test/all")
def list_all_partners_test(db: Session = Depends(get_db)):
    """Test endpoint to get ALL partners without any filtering"""
    print("🔍 Backend: Testing - Getting ALL partners without filtering")
    
    # Get all partners without any filtering
    all_partners = db.query(SysPartner).all()
    print(f"🔍 Backend: Found {len(all_partners)} total partners in database")
    
    # Simple serialization
    partner_data = []
    for partner in all_partners:
        partner_data.append({
            'id': partner.id,
            'name': partner.name,
            'display_name': partner.display_name,
            'company_name': partner.company_name,
            'active': partner.active,
            'is_company': partner.is_company,
            'tenant_id': partner.tenant_id
        })
    
    print(f"🔍 Backend: Returning {len(partner_data)} partners (test endpoint)")
    if partner_data:
        print(f"🔍 Backend: Sample partner: {partner_data[0]}")
    
    return partner_data

@router.get("/partners/{id}/bank-accounts", response_model=List[SysPartnerBankAccountSchema])
def get_partner_bank_accounts(id: int, db: Session = Depends(get_db)):
    """Get all bank accounts for a partner"""
    partner = db.query(SysPartner).filter(SysPartner.id == id).first()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    bank_accounts = db.query(SysPartnerBankAccount).filter(SysPartnerBankAccount.partner_id == id).all()
    return bank_accounts

@router.post("/partners/{id}/bank-accounts", response_model=SysPartnerBankAccountSchema)
def add_partner_bank_account(id: int, bank_account: SysPartnerBankAccountCreate, db: Session = Depends(get_db)):
    """Add a bank account to a partner"""
    partner = db.query(SysPartner).filter(SysPartner.id == id).first()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    db_bank_account = SysPartnerBankAccount(**bank_account.dict())
    db_bank_account.partner_id = id
    db.add(db_bank_account)
    db.commit()
    db.refresh(db_bank_account)
    return db_bank_account

@router.delete("/partners/{id}/bank-accounts/{bank_account_id}")
def remove_partner_bank_account(id: int, bank_account_id: int, db: Session = Depends(get_db)):
    """Remove a bank account from a partner"""
    partner = db.query(SysPartner).filter(SysPartner.id == id).first()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    bank_account = db.query(SysPartnerBankAccount).filter(
        SysPartnerBankAccount.id == bank_account_id,
        SysPartnerBankAccount.partner_id == id
    ).first()
    
    if not bank_account:
        raise HTTPException(status_code=404, detail="Bank account not found")
    
    db.delete(bank_account)
    db.commit()
    return {"message": "Bank account removed successfully"} 

# Partner Contacts API endpoints
@router.get("/partners/{id}/contacts", response_model=List[SysPartnerContactSchema])
def get_partner_contacts(id: int, db: Session = Depends(get_db)):
    """Get all contacts for a partner"""
    partner = db.query(SysPartner).filter(SysPartner.id == id).first()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    contacts = db.query(SysPartnerContact).filter(SysPartnerContact.partner_id == id).all()
    return contacts

@router.post("/partners/{id}/contacts", response_model=SysPartnerContactSchema)
def add_partner_contact(id: int, contact: SysPartnerContactCreate, db: Session = Depends(get_db)):
    """Add a contact to a partner"""
    print(f"🔍 Backend: Creating contact for partner {id}")
    print(f"🔍 Backend: Contact data received: {contact.dict()}")
    
    partner = db.query(SysPartner).filter(SysPartner.id == id).first()
    if not partner:
        print(f"🔍 Backend: Partner {id} not found")
        raise HTTPException(status_code=404, detail="Partner not found")
    
    print(f"🔍 Backend: Partner found: {partner.name}")
    
    try:
        db_contact = SysPartnerContact(**contact.dict())
        db_contact.partner_id = id
        print(f"🔍 Backend: Contact object created: {db_contact}")
        
        db.add(db_contact)
        print(f"🔍 Backend: Contact added to session")
        
        db.commit()
        print(f"🔍 Backend: Database committed successfully")
        
        db.refresh(db_contact)
        print(f"🔍 Backend: Contact refreshed, ID: {db_contact.id}")
        
        return db_contact
    except Exception as e:
        print(f"🔍 Backend: Error creating contact: {str(e)}")
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error creating contact: {str(e)}")

@router.put("/partners/{id}/contacts/{contact_id}", response_model=SysPartnerContactSchema)
def update_partner_contact(id: int, contact_id: int, contact: SysPartnerContactUpdate, db: Session = Depends(get_db)):
    """Update a partner contact"""
    partner = db.query(SysPartner).filter(SysPartner.id == id).first()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    db_contact = db.query(SysPartnerContact).filter(
        SysPartnerContact.id == contact_id,
        SysPartnerContact.partner_id == id
    ).first()
    
    if not db_contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    
    for field, value in contact.dict(exclude_unset=True).items():
        setattr(db_contact, field, value)
    
    db.commit()
    db.refresh(db_contact)
    return db_contact

@router.delete("/partners/{id}/contacts/{contact_id}")
def remove_partner_contact(id: int, contact_id: int, db: Session = Depends(get_db)):
    """Remove a contact from a partner"""
    partner = db.query(SysPartner).filter(SysPartner.id == id).first()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    contact = db.query(SysPartnerContact).filter(
        SysPartnerContact.id == contact_id,
        SysPartnerContact.partner_id == id
    ).first()
    
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    
    db.delete(contact)
    db.commit()
    return {"message": "Contact removed successfully"} 

@router.get("/partners/debug/table-structure")
def debug_table_structure(db: Session = Depends(get_db)):
    """Debug endpoint to check the sys_partners and sys_partner_contacts table structure"""
    try:
        # Check if tables exist
        inspector = inspect(db.bind)
        tables = inspector.get_table_names()
        print(f"🔍 Available tables: {tables}")
        
        result = {}
        
        # Check sys_partners table
        if 'sys_partners' in tables:
            columns = inspector.get_columns('sys_partners')
            column_info = []
            for col in columns:
                column_info.append({
                    "name": col['name'],
                    "type": str(col['type']),
                    "nullable": col['nullable'],
                    "default": col['default']
                })
            
            result["sys_partners"] = {
                "table_exists": True,
                "columns": column_info,
                "row_count": db.execute(text("SELECT COUNT(*) FROM sys_partners")).scalar()
            }
        else:
            result["sys_partners"] = {"table_exists": False, "error": "Table does not exist"}
        
        # Check sys_partner_contacts table
        if 'sys_partner_contacts' in tables:
            columns = inspector.get_columns('sys_partner_contacts')
            column_info = []
            for col in columns:
                column_info.append({
                    "name": col['name'],
                    "type": str(col['type']),
                    "nullable": col['nullable'],
                    "default": col['default']
                })
            
            result["sys_partner_contacts"] = {
                "table_exists": True,
                "columns": column_info,
                "row_count": db.execute(text("SELECT COUNT(*) FROM sys_partner_contacts")).scalar()
            }
        else:
            result["sys_partner_contacts"] = {"table_exists": False, "error": "Table does not exist"}
        
        return result
    except Exception as e:
        return {"error": str(e)} 

@router.get("/partners/debug/infra")
def debug_infra_partner(db: Session = Depends(get_db)):
    """Debug endpoint to check Infra partner data"""
    try:
        # Check Infra partner specifically
        infra_partner = db.query(SysPartner).filter(SysPartner.name == 'Infra').first()
        
        if infra_partner:
            return {
                "found": True,
                "partner_data": {
                    "id": infra_partner.id,
                    "name": infra_partner.name,
                    "is_company": infra_partner.is_company,
                    "company_name": infra_partner.company_name,
                    "contact_name": infra_partner.contact_name,
                    "email": infra_partner.email,
                    "phone": infra_partner.phone,
                    "city": infra_partner.city,
                    "active": infra_partner.active,
                    "type": "Company" if infra_partner.is_company else "Individual"
                }
            }
        else:
            return {
                "found": False,
                "message": "Infra partner not found"
            }
    except Exception as e:
        return {"error": str(e)}

@router.get("/partners/debug/all")
def debug_all_partners(db: Session = Depends(get_db)):
    """Debug endpoint to check all partners data"""
    try:
        # Get all partners
        partners = db.query(SysPartner).all()
        
        partner_data = []
        for partner in partners:
            partner_data.append({
                "id": partner.id,
                "name": partner.name,
                "is_company": partner.is_company,
                "company_name": partner.company_name,
                "contact_name": partner.contact_name,
                "email": partner.email,
                "phone": partner.phone,
                "city": partner.city,
                "active": partner.active,
                "display_name": partner.display_name,
                "type": "Company" if partner.is_company else "Individual"
            })
        
        return {
            "total_partners": len(partners),
            "partners": partner_data
        }
    except Exception as e:
        return {"error": str(e)}

@router.get("/partners/manual")
def list_partners_manual(db: Session = Depends(get_db), request: Request = None):
    """Manual endpoint that returns partner data without Pydantic serialization"""
    try:
        print("🔍 Backend: Manual partners endpoint called")
        
        query = db.query(SysPartner)
        
        # Add tenant filtering
        tenant_id = get_tenant_id_from_token(request) if request else None
        if tenant_id:
            query = query.filter(SysPartner.tenant_id == tenant_id)
        
        partners = query.all()
        
        # Manual serialization
        partner_data = []
        for partner in partners:
            partner_data.append({
                'id': partner.id,
                'name': partner.name,
                'email': partner.email,
                'phone': partner.phone,
                'mobile': partner.mobile,
                'website': partner.website,
                'company_name': partner.company_name,
                'city': partner.city,
                'is_company': partner.is_company,
                'active': partner.active,
                'display_name': partner.display_name,
                'street': partner.street,
                'street2': partner.street2,
                'zip': partner.zip,
                'state_id': partner.state_id,
                'country_id': partner.country_id,
                'contact_name': partner.contact_name,
                'title': partner.title,
                'job_position': partner.job_position,
                'status': partner.status
            })
        
        print(f"🔍 Backend: Manual endpoint returning {len(partner_data)} partners")
        return partner_data
        
    except Exception as e:
        print(f"🔍 Backend: Manual endpoint error: {str(e)}")
        return {"error": str(e)}

@router.post("/partners/create-from-lead", response_model=dict)
def create_customer_from_lead(
    request_data: CreateCustomerFromLeadRequest, 
    db: Session = Depends(get_db), 
    request: Request = None
):
    """
    Create a customer from lead data with proper company/individual logic
    """
    print("🔍 Backend: Creating customer from lead")
    print(f"🔍 Backend: Request data: {request_data.dict()}")
    
    # Get tenant_id from JWT token
    tenant_id = get_tenant_id_from_token(request) if request else None
    print(f"🔍 Backend: Tenant ID extracted: {tenant_id}")
    
    # For now, allow creation without tenant_id for testing
    if not tenant_id:
        print("🔍 Backend: Warning - No tenant_id found, proceeding without tenant isolation")
        # raise HTTPException(status_code=400, detail="Tenant ID not found in token")
    
    try:
        # Determine if this should be a company or individual
        is_company = bool(request_data.company_name and request_data.company_name.strip())
        
        if is_company:
            # Create company customer
            print("🔍 Backend: Creating company customer")
            
            # Create the company partner
            company_data = {
                "name": request_data.company_name,
                "display_name": request_data.company_name,
                "email": request_data.email,
                "phone": request_data.phone,
                "mobile": request_data.mobile,
                "website": request_data.website,
                "street": request_data.street,
                "street2": request_data.street2,
                "city": request_data.city,
                "state_id": request_data.state_id,
                "zip": request_data.zip,
                "country_id": request_data.country_id,
                "is_company": True,
                "company_name": request_data.company_name,
                "active": True,
                "status": "active",
                "tenant_id": tenant_id
            }
            
            db_company = SysPartner(**company_data)
            db.add(db_company)
            db.commit()
            db.refresh(db_company)
            
            print(f"🔍 Backend: Company created with ID: {db_company.id}")
            
            # If contact name is provided, create contact under the company
            if request_data.contact_name and request_data.contact_name.strip():
                print("🔍 Backend: Creating contact under company")
                
                contact_data = {
                    "partner_id": db_company.id,
                    "contact_type": "contact",
                    "contact_name": request_data.contact_name,
                    "title": request_data.title,
                    "job_position": request_data.function,
                    "email": request_data.email,
                    "phone": request_data.phone,
                    "mobile": request_data.mobile,
                    "street": request_data.street,
                    "street2": request_data.street2,
                    "city": request_data.city,
                    "state": str(request_data.state_id) if request_data.state_id else None,
                    "zip": request_data.zip,
                    "country": str(request_data.country_id) if request_data.country_id else None,
                    "active": True,
                    "is_primary": True
                }
                
                db_contact = SysPartnerContact(**contact_data)
                db.add(db_contact)
                db.commit()
                db.refresh(db_contact)
                
                print(f"🔍 Backend: Contact created with ID: {db_contact.id}")
                
                return {
                    "success": True,
                    "message": "Company and contact created successfully",
                    "company_id": db_company.id,
                    "company_name": db_company.name,
                    "contact_id": db_contact.id,
                    "contact_name": db_contact.contact_name,
                    "type": "company_with_contact"
                }
            else:
                return {
                    "success": True,
                    "message": "Company created successfully",
                    "company_id": db_company.id,
                    "company_name": db_company.name,
                    "type": "company_only"
                }
        
        else:
            # Create individual customer
            print("🔍 Backend: Creating individual customer")
            
            if not request_data.contact_name or not request_data.contact_name.strip():
                raise HTTPException(status_code=400, detail="Contact name is required for individual customer")
            
            individual_data = {
                "name": request_data.contact_name,
                "display_name": request_data.contact_name,
                "email": request_data.email,
                "phone": request_data.phone,
                "mobile": request_data.mobile,
                "website": request_data.website,
                "street": request_data.street,
                "street2": request_data.street2,
                "city": request_data.city,
                "state_id": request_data.state_id,
                "zip": request_data.zip,
                "country_id": request_data.country_id,
                "is_company": False,
                "contact_name": request_data.contact_name,
                "title": request_data.title,
                "job_position": request_data.function,
                "active": True,
                "status": "active",
                "tenant_id": tenant_id
            }
            
            db_individual = SysPartner(**individual_data)
            db.add(db_individual)
            db.commit()
            db.refresh(db_individual)
            
            print(f"🔍 Backend: Individual customer created with ID: {db_individual.id}")
            
            return {
                "success": True,
                "message": "Individual customer created successfully",
                "customer_id": db_individual.id,
                "customer_name": db_individual.name,
                "type": "individual"
            }
    
    except Exception as e:
        print(f"🔍 Backend: Error creating customer: {str(e)}")
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error creating customer: {str(e)}") 