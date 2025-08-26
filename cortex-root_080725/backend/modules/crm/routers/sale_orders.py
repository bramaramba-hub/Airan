from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List
from backend.database import get_db
from ..models import SaleOrder, SaleOrderLine, ResPartner
from ..schemas import SaleOrder as SaleOrderSchema, SaleOrderCreate, SaleOrderUpdate, SaleOrderLine as SaleOrderLineSchema
from backend.shared_models import ProductTemplate, UomUom, User

router = APIRouter(tags=["sale_orders"])

@router.post("/sale_orders", response_model=SaleOrderSchema)
def create_sale_order(order: SaleOrderCreate, db: Session = Depends(get_db)):
    # Calculate total amount from order lines
    total_amount = 0
    if order.order_lines:
        for line in order.order_lines:
            if line.price_subtotal:
                total_amount += float(line.price_subtotal)
    
    db_order = SaleOrder(
        name=order.name,
        date_order=order.date_order,
        partner_id=order.partner_id,
        user_id=order.user_id,
        state=order.state or 'Draft',
        amount_total=total_amount,
        study_title=order.study_title,
    )
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    # Add order lines
    for line in order.order_lines:
        db_line = SaleOrderLine(
            order_id=db_order.id,
            product_id=line.product_id,
            name=line.name,
            product_uom_qty=line.product_uom_qty,
            product_uom=line.product_uom,
            price_unit=line.price_unit,
            price_subtotal=line.price_subtotal,
            price_total=line.price_total,
        )
        db.add(db_line)
    db.commit()
    db.refresh(db_order)
    return db_order

@router.get("/sale_orders/{id}", response_model=SaleOrderSchema)
def get_sale_order(id: int, db: Session = Depends(get_db)):
    order = db.query(SaleOrder).options(
        joinedload(SaleOrder.partner),
        joinedload(SaleOrder.user),
        joinedload(SaleOrder.order_lines)
    ).filter(SaleOrder.id == id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Sale order not found")
    
    # Calculate total if not set
    if not order.amount_total and order.order_lines:
        total = sum(float(line.price_subtotal or 0) for line in order.order_lines)
        order.amount_total = total
    
    # Add computed fields
    order.partner_name = order.partner.name if order.partner else None
    order.user_name = order.user.username if order.user else None
    
    return order

@router.put("/sale_orders/{id}", response_model=SaleOrderSchema)
def update_sale_order(id: int, order: SaleOrderUpdate, db: Session = Depends(get_db)):
    db_order = db.query(SaleOrder).filter(SaleOrder.id == id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Sale order not found")
    
    # Calculate total amount from order lines
    total_amount = 0
    if order.order_lines:
        for line in order.order_lines:
            if line.price_subtotal:
                total_amount += float(line.price_subtotal)
    
    db_order.name = order.name
    db_order.date_order = order.date_order
    db_order.partner_id = order.partner_id
    db_order.user_id = order.user_id
    db_order.state = order.state
    db_order.amount_total = total_amount
    db_order.study_title = order.study_title
    
    # Remove existing lines
    db.query(SaleOrderLine).filter(SaleOrderLine.order_id == db_order.id).delete()
    db.commit()
    # Add new lines
    for line in order.order_lines:
        db_line = SaleOrderLine(
            order_id=db_order.id,
            product_id=line.product_id,
            name=line.name,
            product_uom_qty=line.product_uom_qty,
            product_uom=line.product_uom,
            price_unit=line.price_unit,
            price_subtotal=line.price_subtotal,
            price_total=line.price_total,
        )
        db.add(db_line)
    db.commit()
    db.refresh(db_order)
    return db_order

@router.get("/products", response_model=List[dict])
def list_products(db: Session = Depends(get_db)):
    products = db.query(ProductTemplate).all()
    def get_name(p):
        if isinstance(p.name, dict):
            return p.name.get("en_US") or next(iter(p.name.values()), str(p.name))
        return str(p.name)
    return [{"id": p.id, "name": get_name(p), "uom_id": p.uom_id} for p in products]

@router.get("/products/{id}/uom", response_model=dict)
def get_product_uom(id: int, db: Session = Depends(get_db)):
    product = db.query(ProductTemplate).filter(ProductTemplate.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    uom = db.query(UomUom).filter(UomUom.id == product.uom_id).first()
    return {"uom_id": product.uom_id, "uom_name": uom.name if uom else None}

@router.get("/uoms", response_model=List[dict])
def list_uoms(db: Session = Depends(get_db)):
    uoms = db.query(UomUom).all()
    return [{"id": u.id, "name": u.name} for u in uoms]

@router.get("/sale_orders", response_model=List[SaleOrderSchema])
def list_sale_orders(db: Session = Depends(get_db)):
    orders = db.query(SaleOrder).options(
        joinedload(SaleOrder.partner),
        joinedload(SaleOrder.user),
        joinedload(SaleOrder.order_lines)
    ).all()
    
    # Process each order to add computed fields
    for order in orders:
        # Calculate total if not set
        if not order.amount_total and order.order_lines:
            total = sum(float(line.price_subtotal or 0) for line in order.order_lines)
            order.amount_total = total
        
        # Add computed fields
        order.partner_name = order.partner.name if order.partner else None
        order.user_name = order.user.username if order.user else None
    
    return orders 