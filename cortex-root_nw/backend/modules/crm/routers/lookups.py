from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from backend.shared_models import ProductTemplate, UomUom, User
from backend.modules.crm.models import ResPartner

router = APIRouter(tags=["lookups"])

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
def list_users(db: Session = Depends(get_db)):
    """Get all users for salesperson dropdown"""
    users = db.query(User).all()
    def get_name(u):
        if isinstance(u.name, dict):
            return u.name.get("en_US") or next(iter(u.name.values()), str(u.name))
        return str(u.name)
    return [{"id": u.id, "name": get_name(u)} for u in users]

@router.get("/sales_teams", response_model=List[dict])
def list_sales_teams(db: Session = Depends(get_db)):
    """Get all sales teams for dropdown"""
    # For now, return mock data. This should be replaced with actual sales team model
    return [
        {"id": 1, "name": "Sales Team A"},
        {"id": 2, "name": "Sales Team B"},
        {"id": 3, "name": "Sales Team C"}
    ]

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
    # For now, return mock data. This should be replaced with actual campaign model
    return [
        {"id": 1, "name": "Summer Campaign 2024"},
        {"id": 2, "name": "Winter Promotion"},
        {"id": 3, "name": "Holiday Special"}
    ]

@router.get("/mediums", response_model=List[dict])
def list_mediums(db: Session = Depends(get_db)):
    """Get all mediums for dropdown"""
    # For now, return mock data. This should be replaced with actual medium model
    return [
        {"id": 1, "name": "Email"},
        {"id": 2, "name": "Phone"},
        {"id": 3, "name": "Website"},
        {"id": 4, "name": "Social Media"}
    ]

@router.get("/sources", response_model=List[dict])
def list_sources(db: Session = Depends(get_db)):
    """Get all sources for dropdown"""
    # For now, return mock data. This should be replaced with actual source model
    return [
        {"id": 1, "name": "Website"},
        {"id": 2, "name": "Referral"},
        {"id": 3, "name": "Advertisement"},
        {"id": 4, "name": "Trade Show"}
    ]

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

@router.get("/partners", response_model=List[dict])
def list_partners(db: Session = Depends(get_db)):
    """Get all partners/customers for dropdown"""
    partners = db.query(ResPartner).all()
    def get_name(p):
        if isinstance(p.name, dict):
            return p.name.get("en_US") or next(iter(p.name.values()), str(p.name))
        return str(p.name)
    return [{"id": p.id, "name": get_name(p)} for p in partners] 