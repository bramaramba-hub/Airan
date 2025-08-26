from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from backend.shared_models import ProductTemplate, UomUom, User
# from backend.modules.crm.models import ResPartner, ResBank, AccountAccount, ResPartnerBank  # Commented out to unlink from database
# from backend.modules.masters.models import ResCountry, ResState  # Commented out to unlink from database
from backend.auth import get_current_user
import jwt
from backend.auth import SECRET_KEY, ALGORITHM

router = APIRouter(tags=["lookups"])

def get_tenant_id_from_token(request: Request) -> Optional[int]:
    """Extract tenant_id from JWT token in Authorization header"""
    try:
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            print("DEBUG: No Authorization header or not Bearer token")
            return None
        
        token = auth_header.split(' ')[1]
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        tenant_id = payload.get('tenant_id')
        print(f"DEBUG: Extracted tenant_id from JWT: {tenant_id}")
        return tenant_id
    except Exception as e:
        print(f"DEBUG: Error extracting tenant_id from JWT: {e}")
        return None

@router.get("/products", response_model=List[dict])
def list_products(db: Session = Depends(get_db)):
    """Get all products for dropdown"""
    products = db.query(ProductTemplate).all()
    def get_name(p):
        if isinstance(p.name, dict):
            return p.name.get("en_US") or next(iter(p.name.values()), str(p.name))
        return str(p.name)
    return [{"id": p.id, "name": get_name(p), "uom_id": p.uom_id} for p in products]

@router.get("/uoms", response_model=List[dict])
def list_uoms(db: Session = Depends(get_db)):
    """Get all units of measure for dropdown"""
    uoms = db.query(UomUom).all()
    def get_name(u):
        if isinstance(u.name, dict):
            return u.name.get("en_US") or next(iter(u.name.values()), str(u.name))
        return str(u.name)
    return [{"id": u.id, "name": get_name(u)} for u in uoms]

@router.get("/users", response_model=List[dict])
def list_users(db: Session = Depends(get_db), request: Request = None):
    """Get all users for salesperson dropdown (filtered by tenant)"""
    # Get tenant_id from JWT token
    tenant_id = get_tenant_id_from_token(request) if request else None
    print(f"DEBUG: Getting users for tenant_id: {tenant_id}")
    
    # Query users filtered by tenant
    query = db.query(User).filter(User.is_active == True)
    if tenant_id:
        query = query.filter(User.tenant_id == tenant_id)
    
    users = query.all()
    def get_name(u):
        if isinstance(u.name, dict):
            return u.name.get("en_US") or next(iter(u.name.values()), str(u.name))
        return str(u.name)
    return [{"id": u.id, "name": get_name(u), "username": u.username, "email": u.email} for u in users]

@router.get("/team_members/{team_id}", response_model=List[dict])
def list_team_members(team_id: int, db: Session = Depends(get_db), request: Request = None):
    """Get salespersons (team members) for a specific sales team"""
    from backend.modules.crm.models import CrmTeamMember
    
    # Get tenant_id from JWT token
    tenant_id = get_tenant_id_from_token(request) if request else None
    print(f"DEBUG: Getting team members for team_id: {team_id}, tenant_id: {tenant_id}")
    
    # Query team members filtered by team and tenant
    query = db.query(CrmTeamMember).filter(
        CrmTeamMember.team_id == team_id,
        CrmTeamMember.active == True
    )
    if tenant_id:
        query = query.filter(CrmTeamMember.company_id == tenant_id)
    
    team_members = query.all()
    
    def get_user_name(user):
        """Extract user name from JSONB field"""
        if isinstance(user.name, dict):
            return user.name.get("en_US") or user.name.get("en") or next(iter(user.name.values()), str(user.name))
        return str(user.name)
    
    return [
        {
            "id": member.user.id,
            "name": get_user_name(member.user),
            "username": member.user.username,
            "email": member.user.email,
            "team_id": member.team_id,
            "leads_count": member.leads_count,
            "max_leads": member.max_leads
        } 
        for member in team_members
    ]

@router.get("/sales_teams", response_model=List[dict])
def list_sales_teams(db: Session = Depends(get_db), request: Request = None):
    """Get sales teams for the current tenant"""
    from backend.modules.crm.models import CrmTeam
    
    # Get tenant_id from JWT token
    tenant_id = get_tenant_id_from_token(request) if request else None
    print(f"DEBUG: Getting sales teams for tenant_id: {tenant_id}")
    
    # Query teams filtered by tenant
    query = db.query(CrmTeam).filter(CrmTeam.active == True)
    if tenant_id:
        query = query.filter(CrmTeam.company_id == tenant_id)
    
    teams = query.all()
    
    def get_team_name(team):
        """Extract team name from JSONB field"""
        if isinstance(team.name, dict):
            # Try to get English name first, then fall back to any available name
            return team.name.get("en_US") or team.name.get("en") or next(iter(team.name.values()), str(team.name))
        return str(team.name)
    
    return [{"id": t.id, "name": get_team_name(t)} for t in teams]

@router.get("/payment_terms", response_model=List[dict])
def list_payment_terms(db: Session = Depends(get_db)):
    """Get all payment terms for dropdown"""
    # For now, return mock data. This should be replaced with actual payment terms model
    return [
        {"id": 1, "name": "Immediate Payment"},
        {"id": 2, "name": "15 Days"},
        {"id": 3, "name": "30 Days"},
        {"id": 4, "name": "45 Days"},
        {"id": 5, "name": "60 Days"}
    ]

@router.get("/pricelists", response_model=List[dict])
def list_pricelists(db: Session = Depends(get_db)):
    """Get all pricelists for dropdown"""
    # For now, return mock data. This should be replaced with actual pricelist model
    return [
        {"id": 1, "name": "Standard Pricelist"},
        {"id": 2, "name": "Wholesale Pricelist"},
        {"id": 3, "name": "Retail Pricelist"}
    ]

@router.get("/campaigns", response_model=List[dict])
def list_campaigns(db: Session = Depends(get_db)):
    """Get all campaigns for dropdown"""
    from backend.modules.crm.models import UtmCampaign
    
    campaigns = db.query(UtmCampaign).all()
    return [{"id": c.id, "name": c.name} for c in campaigns]

@router.get("/mediums", response_model=List[dict])
def list_mediums(db: Session = Depends(get_db)):
    """Get all mediums for dropdown"""
    from backend.modules.crm.models import UtmMedium
    
    mediums = db.query(UtmMedium).all()
    return [{"id": m.id, "name": m.name} for m in mediums]

@router.get("/sources", response_model=List[dict])
def list_sources(db: Session = Depends(get_db)):
    """Get all sources for dropdown"""
    from backend.modules.crm.models import UtmSource
    
    sources = db.query(UtmSource).all()
    return [{"id": s.id, "name": s.name} for s in sources]

@router.get("/analytic_accounts", response_model=List[dict])
def list_analytic_accounts(db: Session = Depends(get_db)):
    """Get all analytic accounts for dropdown"""
    # For now, return mock data. This should be replaced with actual analytic account model
    return [
        {"id": 1, "name": "Sales Account"},
        {"id": 2, "name": "Marketing Account"},
        {"id": 3, "name": "Research Account"}
    ]

@router.get("/shipping_policies", response_model=List[dict])
def list_shipping_policies(db: Session = Depends(get_db)):
    """Get all shipping policies for dropdown"""
    # For now, return mock data. This should be replaced with actual shipping policy model
    return [
        {"id": 1, "name": "As soon as possible"},
        {"id": 2, "name": "On specific date"},
        {"id": 3, "name": "When all products are available"}
    ]

@router.get("/partners/lookup", response_model=List[dict])
def list_partners_lookup(db: Session = Depends(get_db)):
    """Get all partners/customers for dropdown (lookup only)"""
    from backend.modules.crm.models import SysPartner
    
    partners = db.query(SysPartner).filter(SysPartner.active == True).all()
    def get_name(p):
        if p.company_name:
            return p.company_name
        elif p.display_name:
            return p.display_name
        else:
            return p.name
    return [{"id": p.id, "name": get_name(p)} for p in partners]

@router.get("/countries", response_model=List[dict])
def list_countries(db: Session = Depends(get_db)):
    """Get all countries for dropdown (mock implementation)"""
    # Mock countries data
    mock_countries = [
        {"id": 1, "name": "United States", "code": "US"},
        {"id": 2, "name": "Canada", "code": "CA"},
        {"id": 3, "name": "United Kingdom", "code": "GB"},
        {"id": 4, "name": "Germany", "code": "DE"},
        {"id": 5, "name": "France", "code": "FR"},
        {"id": 6, "name": "Australia", "code": "AU"},
        {"id": 7, "name": "Japan", "code": "JP"},
        {"id": 8, "name": "India", "code": "IN"}
    ]
    return mock_countries

@router.get("/states/{country_id}", response_model=List[dict])
def list_states_by_country(country_id: int, db: Session = Depends(get_db)):
    """Get states by country for dropdown (mock implementation)"""
    # Mock states data by country
    mock_states = {
        1: [  # United States
            {"id": 1, "name": "New York", "code": "NY", "country_id": 1, "country_name": "United States"},
            {"id": 2, "name": "California", "code": "CA", "country_id": 1, "country_name": "United States"},
            {"id": 3, "name": "Texas", "code": "TX", "country_id": 1, "country_name": "United States"},
            {"id": 4, "name": "Florida", "code": "FL", "country_id": 1, "country_name": "United States"},
            {"id": 5, "name": "Illinois", "code": "IL", "country_id": 1, "country_name": "United States"}
        ],
        2: [  # Canada
            {"id": 6, "name": "Ontario", "code": "ON", "country_id": 2, "country_name": "Canada"},
            {"id": 7, "name": "Quebec", "code": "QC", "country_id": 2, "country_name": "Canada"},
            {"id": 8, "name": "British Columbia", "code": "BC", "country_id": 2, "country_name": "Canada"}
        ],
        3: [  # United Kingdom
            {"id": 9, "name": "England", "code": "ENG", "country_id": 3, "country_name": "United Kingdom"},
            {"id": 10, "name": "Scotland", "code": "SCT", "country_id": 3, "country_name": "United Kingdom"},
            {"id": 11, "name": "Wales", "code": "WLS", "country_id": 3, "country_name": "United Kingdom"}
        ]
    }
    
    return mock_states.get(country_id, [])

@router.get("/states", response_model=List[dict])
def list_all_states(db: Session = Depends(get_db)):
    """Get all states for dropdown (when no country is selected) - mock implementation"""
    # Mock all states data
    mock_all_states = [
        {"id": 1, "name": "New York", "code": "NY", "country_id": 1, "country_name": "United States"},
        {"id": 2, "name": "California", "code": "CA", "country_id": 1, "country_name": "United States"},
        {"id": 3, "name": "Texas", "code": "TX", "country_id": 1, "country_name": "United States"},
        {"id": 4, "name": "Florida", "code": "FL", "country_id": 1, "country_name": "United States"},
        {"id": 5, "name": "Illinois", "code": "IL", "country_id": 1, "country_name": "United States"},
        {"id": 6, "name": "Ontario", "code": "ON", "country_id": 2, "country_name": "Canada"},
        {"id": 7, "name": "Quebec", "code": "QC", "country_id": 2, "country_name": "Canada"},
        {"id": 8, "name": "British Columbia", "code": "BC", "country_id": 2, "country_name": "Canada"},
        {"id": 9, "name": "England", "code": "ENG", "country_id": 3, "country_name": "United Kingdom"},
        {"id": 10, "name": "Scotland", "code": "SCT", "country_id": 3, "country_name": "United Kingdom"},
        {"id": 11, "name": "Wales", "code": "WLS", "country_id": 3, "country_name": "United Kingdom"}
    ]
    return mock_all_states

@router.get("/banks", response_model=List[dict])
def list_banks(db: Session = Depends(get_db)):
    """Get all banks for dropdown (mock implementation)"""
    # Mock banks data
    mock_banks = [
        {"id": 1, "name": "Chase Bank", "bic": "CHASUS33"},
        {"id": 2, "name": "Bank of America", "bic": "BOFAUS3N"},
        {"id": 3, "name": "Wells Fargo", "bic": "WFBIUS6S"},
        {"id": 4, "name": "Citibank", "bic": "CITIUS33"},
        {"id": 5, "name": "Goldman Sachs", "bic": "GOLDUS33"}
    ]
    return mock_banks

@router.get("/accounts", response_model=List[dict])
def list_accounts(
    account_type: Optional[str] = Query(None, description="Filter by account type (e.g., 'asset_receivable', 'liability_payable')"),
    db: Session = Depends(get_db)
):
    """Get account accounts for dropdown, optionally filtered by type (mock implementation)"""
    # Mock accounts data
    mock_accounts = [
        {"id": 1, "name": "1100 Accounts Receivable", "code": "1100", "account_type": "asset_receivable"},
        {"id": 2, "name": "2100 Accounts Payable", "code": "2100", "account_type": "liability_payable"},
        {"id": 3, "name": "1200 Inventory", "code": "1200", "account_type": "asset_current"},
        {"id": 4, "name": "3000 Revenue", "code": "3000", "account_type": "income"},
        {"id": 5, "name": "4000 Cost of Goods Sold", "code": "4000", "account_type": "expense"}
    ]
    
    if account_type:
        mock_accounts = [acc for acc in mock_accounts if acc["account_type"] == account_type]
    
    return mock_accounts

@router.get("/accounts/receivable", response_model=List[dict])
def list_receivable_accounts(db: Session = Depends(get_db)):
    """Get receivable accounts for dropdown (mock implementation)"""
    # Mock receivable accounts data
    mock_receivable_accounts = [
        {"id": 1, "name": "1100 Accounts Receivable", "code": "1100"},
        {"id": 6, "name": "1101 Customer Receivables", "code": "1101"},
        {"id": 7, "name": "1102 Trade Receivables", "code": "1102"}
    ]
    return mock_receivable_accounts

@router.get("/accounts/payable", response_model=List[dict])
def list_payable_accounts(db: Session = Depends(get_db)):
    """Get payable accounts for dropdown (mock implementation)"""
    # Mock payable accounts data
    mock_payable_accounts = [
        {"id": 2, "name": "2100 Accounts Payable", "code": "2100"},
        {"id": 8, "name": "2101 Vendor Payables", "code": "2101"},
        {"id": 9, "name": "2102 Trade Payables", "code": "2102"}
    ]
    return mock_payable_accounts

@router.get("/debug/countries-states", response_model=dict)
def debug_countries_states(db: Session = Depends(get_db)):
    """Debug endpoint to check countries and states data (mock implementation)"""
    # Mock debug data
    mock_countries_data = [
        {
            "id": 1,
            "name": "United States",
            "raw_name": "United States",
            "code": "US",
            "active": True,
            "states_count": 5,
            "states": [
                {"id": 1, "name": "New York", "code": "NY", "active": True},
                {"id": 2, "name": "California", "code": "CA", "active": True},
                {"id": 3, "name": "Texas", "code": "TX", "active": True},
                {"id": 4, "name": "Florida", "code": "FL", "active": True},
                {"id": 5, "name": "Illinois", "code": "IL", "active": True}
            ]
        },
        {
            "id": 2,
            "name": "Canada",
            "raw_name": "Canada",
            "code": "CA",
            "active": True,
            "states_count": 3,
            "states": [
                {"id": 6, "name": "Ontario", "code": "ON", "active": True},
                {"id": 7, "name": "Quebec", "code": "QC", "active": True},
                {"id": 8, "name": "British Columbia", "code": "BC", "active": True}
            ]
        }
    ]
    
    return {
        "total_countries": len(mock_countries_data),
        "active_countries": len([c for c in mock_countries_data if c["active"]]),
        "countries_with_states": len([c for c in mock_countries_data if c["states_count"] > 0]),
        "countries": mock_countries_data
    } 