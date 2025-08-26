from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, text
from typing import List, Optional
from backend.database import get_db
from ..models import SaleOrder, SaleOrderLine, SysPartner
from ..schemas import SaleOrder as SaleOrderSchema, SaleOrderCreate, SaleOrderUpdate, SaleOrderLine as SaleOrderLineSchema
from backend.shared_models import ProductTemplate, UomUom, User
from datetime import datetime, timedelta
import jwt
from backend.auth import SECRET_KEY, ALGORITHM

router = APIRouter(tags=["sale_orders"])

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

def generate_quotation_number(db: Session, tenant_id: Optional[int] = None) -> str:
    """Generate next sequential quotation number in format S00001, S00002, etc."""
    try:
        # Get the highest existing quotation number
        query = db.query(SaleOrder.name).filter(SaleOrder.name.like('S%'))
        
        # Add tenant filtering if tenant_id is provided
        if tenant_id:
            query = query.filter(SaleOrder.tenant_id == tenant_id)
        
        # Get all quotation names that match the pattern
        existing_numbers = query.all()
        
        # Extract numeric parts and find the highest
        max_number = 0
        for (name,) in existing_numbers:
            if name and name.startswith('S'):
                try:
                    # Extract the numeric part after 'S'
                    numeric_part = name[1:]
                    if numeric_part.isdigit():
                        max_number = max(max_number, int(numeric_part))
                except (ValueError, IndexError):
                    continue
        
        # Generate next number
        next_number = max_number + 1
        
        # Format as S00001, S00002, etc. (5 digits with leading zeros)
        return f"S{next_number:05d}"
        
    except Exception as e:
        print(f"Error generating quotation number: {e}")
        # Fallback: use timestamp-based number
        import time
        timestamp = int(time.time())
        return f"S{timestamp:05d}"

@router.post("/sale_orders", response_model=SaleOrderSchema)
def create_sale_order(order: SaleOrderCreate, db: Session = Depends(get_db), request: Request = None):
    # Ensure we start with a clean transaction state
    try:
        # Rollback any existing failed transaction
        db.rollback()
    except:
        pass  # Ignore rollback errors
    
    # Debug: Print the incoming value
    print("DEBUG: Received opportunity_id from payload:", order.opportunity_id)
    # Calculate total amount from order lines (including tax)
    total_amount = 0
    if order.order_lines:
        for line in order.order_lines:
            # Use price_total if available (includes tax), otherwise use price_subtotal
            line_total = line.price_total if line.price_total is not None else line.price_subtotal
            if line_total:
                total_amount += float(line_total)
    
    # Automatically set tenant_id from JWT token
    tenant_id = get_tenant_id_from_token(request) if request else None
    print(f"DEBUG: Creating sale order with tenant_id: {tenant_id}")
    
    # Generate sequential quotation number
    quotation_number = generate_quotation_number(db, tenant_id)
    print(f"DEBUG: Generated quotation number: {quotation_number}")
    
    try:
        # Test database connection first
        print("DEBUG: Testing database connection...")
        db.execute(text("SELECT 1"))
        print("DEBUG: Database connection is healthy")
        
        # Validate foreign keys before creating the order
        print(f"DEBUG: Validating foreign keys - partner_id: {order.partner_id}, user_id: {order.user_id}, team_id: {order.team_id}")
        
        # Check if partner exists
        if order.partner_id:
            print(f"DEBUG: Checking if partner {order.partner_id} exists...")
            partner = db.query(SysPartner).filter(SysPartner.id == order.partner_id).first()
            if not partner:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Partner with ID {order.partner_id} not found"
                )
            print(f"DEBUG: Partner {order.partner_id} found: {partner.name}")
        
        # Check if user exists
        if order.user_id:
            print(f"DEBUG: Checking if user {order.user_id} exists...")
            user = db.query(User).filter(User.id == order.user_id).first()
            if not user:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"User with ID {order.user_id} not found"
                )
            print(f"DEBUG: User {order.user_id} found: {user.name if hasattr(user, 'name') else 'User'}")
        
        # Create the main sale order
        db_order = SaleOrder(
            name=quotation_number,  # Use generated quotation number instead of order.name
            date_order=order.date_order,
            partner_id=order.partner_id,
            user_id=order.user_id,
            team_id=order.team_id,  # Add team_id field
            company_id=order.company_id,  # <-- Ensure company_id is set
            tenant_id=tenant_id,  # Set tenant_id from JWT token
            opportunity_id=order.opportunity_id,  # Ensure this line is present
            state=order.state or 'draft',
            amount_total=total_amount,
            study_title=order.study_title,
        )
        db.add(db_order)
        
        # Flush to get the ID without committing
        db.flush()
        print(f"DEBUG: Created SaleOrder with ID: {db_order.id}")
        
        # Add order lines
        if order.order_lines:
            for i, line in enumerate(order.order_lines):
                print(f"DEBUG: Processing order line {i+1}: product_id={line.product_id}, name={line.name}")
                
                # Validate product if product_id is provided
                if line.product_id:
                    product = db.query(ProductTemplate).filter(ProductTemplate.id == line.product_id).first()
                    if not product:
                        print(f"WARNING: Product with ID {line.product_id} not found, but continuing...")
                
                # Validate UoM if product_uom is provided
                if line.product_uom:
                    uom = db.query(UomUom).filter(UomUom.id == line.product_uom).first()
                    if not uom:
                        print(f"WARNING: UoM with ID {line.product_uom} not found, but continuing...")
                
                print(f"DEBUG: Processing order line {i+1} with tax data:")
                print(f"  - tax_id: {line.tax_id}")
                print(f"  - tax_amount: {line.tax_amount}")
                print(f"  - tax_percentage: {line.tax_percentage}")
                
                db_line = SaleOrderLine(
                    order_id=db_order.id,
                    product_id=line.product_id,
                    name=line.name,
                    product_uom_qty=line.product_uom_qty,
                    product_uom=line.product_uom,
                    price_unit=line.price_unit,
                    price_subtotal=line.price_subtotal,
                    price_total=line.price_total,
                    # Tax information
                    tax_id=line.tax_id,
                    tax_amount=line.tax_amount,
                    tax_percentage=line.tax_percentage,
                )
                db.add(db_line)
                print(f"DEBUG: Added order line {i+1}")
        
        # Commit everything in a single transaction
        db.commit()
        db.refresh(db_order)
        
        # Debug: Print the value after saving to DB
        print("DEBUG: Saved SaleOrder, opportunity_id in DB:", db_order.opportunity_id)
        
        return db_order
        
    except Exception as e:
        # Rollback the transaction on any error
        db.rollback()
        print(f"ERROR: Failed to create sale order: {str(e)}")
        print(f"ERROR: Exception type: {type(e).__name__}")
        import traceback
        print(f"ERROR: Traceback: {traceback.format_exc()}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create sale order: {str(e)}"
        )

@router.get("/sale_orders/total_sales")
def get_total_sales(period: str = 'month', db: Session = Depends(get_db)):
    """
    Get total sales using optimized raw SQL query for better performance
    """
    now = datetime.utcnow()
    
    # Calculate start and end dates based on period
    if period == 'week':
        # Start of current week (Monday)
        start = now - timedelta(days=now.weekday())
        start = start.replace(hour=0, minute=0, second=0, microsecond=0)
        # End of current week (Sunday)
        end = start + timedelta(days=6, hours=23, minutes=59, seconds=59)
    elif period == 'month':
        # Start of current month
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current month
        if now.month == 12:
            end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=now.month + 1, day=1) - timedelta(seconds=1)
    elif period == 'quarter':
        # Calculate quarter start month
        quarter_start_month = ((now.month - 1) // 3) * 3 + 1
        start = now.replace(month=quarter_start_month, day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current quarter
        quarter_end_month = quarter_start_month + 2
        if quarter_end_month > 12:
            end = now.replace(year=now.year + 1, month=quarter_end_month - 12, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=quarter_end_month + 1, day=1) - timedelta(seconds=1)
    elif period == 'year':
        # Start of current year
        start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current year
        end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
    else:
        # Default to current month
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if now.month == 12:
            end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=now.month + 1, day=1) - timedelta(seconds=1)
    
    # Optimized raw SQL query for better performance
    query = text("""
        SELECT COALESCE(SUM(amount_total), 0) as total_sales
        FROM sale_order 
        WHERE date_order >= :start_date 
        AND date_order <= :end_date
        AND amount_total IS NOT NULL
    """)
    
    result = db.execute(query, {
        "start_date": start,
        "end_date": end
    })
    
    total_sales = result.scalar()
    return {"total_sales": float(total_sales)}

@router.get("/sale_orders/sales_with_change")
def get_sales_with_change(period: str = 'month', db: Session = Depends(get_db)):
    """
    Get total sales with percentage change from previous period
    """
    now = datetime.utcnow()
    
    # Calculate current period dates
    if period == 'week':
        # Start of current week (Monday)
        current_start = now - timedelta(days=now.weekday())
        current_start = current_start.replace(hour=0, minute=0, second=0, microsecond=0)
        # End of current week (Sunday)
        current_end = current_start + timedelta(days=6, hours=23, minutes=59, seconds=59)
        # Previous week
        previous_start = current_start - timedelta(days=7)
        previous_end = current_start - timedelta(seconds=1)
    elif period == 'month':
        # Start of current month
        current_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current month
        if now.month == 12:
            current_end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
        else:
            current_end = now.replace(month=now.month + 1, day=1) - timedelta(seconds=1)
        # Previous month
        if now.month == 1:
            previous_start = now.replace(year=now.year - 1, month=12, day=1, hour=0, minute=0, second=0, microsecond=0)
            previous_end = current_start - timedelta(seconds=1)
        else:
            previous_start = now.replace(month=now.month - 1, day=1, hour=0, minute=0, second=0, microsecond=0)
            previous_end = current_start - timedelta(seconds=1)
    elif period == 'quarter':
        # Calculate current quarter
        quarter_start_month = ((now.month - 1) // 3) * 3 + 1
        current_start = now.replace(month=quarter_start_month, day=1, hour=0, minute=0, second=0, microsecond=0)
        quarter_end_month = quarter_start_month + 2
        if quarter_end_month > 12:
            current_end = now.replace(year=now.year + 1, month=quarter_end_month - 12, day=1) - timedelta(seconds=1)
        else:
            current_end = now.replace(month=quarter_end_month + 1, day=1) - timedelta(seconds=1)
        # Previous quarter
        if quarter_start_month == 1:
            previous_start = now.replace(year=now.year - 1, month=10, day=1, hour=0, minute=0, second=0, microsecond=0)
            previous_end = current_start - timedelta(seconds=1)
        else:
            previous_start = now.replace(month=quarter_start_month - 3, day=1, hour=0, minute=0, second=0, microsecond=0)
            previous_end = current_start - timedelta(seconds=1)
    elif period == 'year':
        # Current year
        current_start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        current_end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
        # Previous year
        previous_start = now.replace(year=now.year - 1, month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        previous_end = current_start - timedelta(seconds=1)
    else:
        # Default to current month
        current_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if now.month == 12:
            current_end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
        else:
            current_end = now.replace(month=now.month + 1, day=1) - timedelta(seconds=1)
        # Previous month
        if now.month == 1:
            previous_start = now.replace(year=now.year - 1, month=12, day=1, hour=0, minute=0, second=0, microsecond=0)
            previous_end = current_start - timedelta(seconds=1)
        else:
            previous_start = now.replace(month=now.month - 1, day=1, hour=0, minute=0, second=0, microsecond=0)
            previous_end = current_start - timedelta(seconds=1)
    
    # Query for current period sales
    current_query = text("""
        SELECT COALESCE(SUM(amount_total), 0) as total_sales
        FROM sale_order 
        WHERE date_order >= :start_date 
        AND date_order <= :end_date
        AND amount_total IS NOT NULL
    """)
    
    # Query for previous period sales
    previous_query = text("""
        SELECT COALESCE(SUM(amount_total), 0) as total_sales
        FROM sale_order 
        WHERE date_order >= :start_date 
        AND date_order <= :end_date
        AND amount_total IS NOT NULL
    """)
    
    # Execute queries
    current_result = db.execute(current_query, {
        "start_date": current_start,
        "end_date": current_end
    })
    
    previous_result = db.execute(previous_query, {
        "start_date": previous_start,
        "end_date": previous_end
    })
    
    current_sales = current_result.scalar()
    previous_sales = previous_result.scalar()
    
    # Calculate percentage change
    percentage_change = 0
    if previous_sales > 0:
        percentage_change = ((current_sales - previous_sales) / previous_sales) * 100
    
    return {
        "total_sales": float(current_sales),
        "previous_sales": float(previous_sales),
        "percentage_change": round(percentage_change, 1),
        "period": period,
        "current_start": current_start.isoformat(),
        "current_end": current_end.isoformat(),
        "previous_start": previous_start.isoformat(),
        "previous_end": previous_end.isoformat()
    }

@router.get("/sale_orders/pipeline_view")
def get_pipeline_view(period: str = 'month', db: Session = Depends(get_db)):
    """
    Get Pipeline View - sum of Expected Revenue and Monthly Revenue from crm_lead table
    """
    now = datetime.utcnow()
    
    # Calculate period dates based on create_date
    if period == 'week':
        # Start of current week (Monday)
        start = now - timedelta(days=now.weekday())
        start = start.replace(hour=0, minute=0, second=0, microsecond=0)
        # End of current week (Sunday)
        end = start + timedelta(days=6, hours=23, minutes=59, seconds=59)
    elif period == 'month':
        # Start of current month
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current month
        if now.month == 12:
            end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=now.month + 1, day=1) - timedelta(seconds=1)
    elif period == 'quarter':
        # Calculate quarter start month
        quarter_start_month = ((now.month - 1) // 3) * 3 + 1
        start = now.replace(month=quarter_start_month, day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current quarter
        quarter_end_month = quarter_start_month + 2
        if quarter_end_month > 12:
            end = now.replace(year=now.year + 1, month=quarter_end_month - 12, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=quarter_end_month + 1, day=1) - timedelta(seconds=1)
    elif period == 'year':
        # Start of current year
        start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current year
        end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
    else:
        # Default to current month
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if now.month == 12:
            end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=now.month + 1, day=1) - timedelta(seconds=1)
    
    # Optimized raw SQL query for pipeline view
    query = text("""
        SELECT 
            COALESCE(SUM(expected_revenue), 0) as total_expected_revenue,
            COALESCE(SUM(recurring_revenue_monthly), 0) as total_monthly_revenue,
            COALESCE(SUM(expected_revenue + recurring_revenue_monthly), 0) as total_pipeline_view
        FROM crm_lead 
        WHERE create_date >= :start_date 
        AND create_date <= :end_date
        AND type = 'opportunity'
        AND (expected_revenue IS NOT NULL OR recurring_revenue_monthly IS NOT NULL)
    """)
    
    result = db.execute(query, {
        "start_date": start,
        "end_date": end
    })
    
    row = result.fetchone()
    total_expected_revenue = float(row[0]) if row[0] else 0
    total_monthly_revenue = float(row[1]) if row[1] else 0
    total_pipeline_view = float(row[2]) if row[2] else 0
    
    return {
        "total_expected_revenue": total_expected_revenue,
        "total_monthly_revenue": total_monthly_revenue,
        "total_pipeline_view": total_pipeline_view,
        "period": period,
        "start_date": start.isoformat(),
        "end_date": end.isoformat()
    }

@router.get("/sale_orders/dashboard_metrics")
def get_dashboard_metrics(period: str = 'month', db: Session = Depends(get_db)):
    """
    Get comprehensive dashboard metrics using optimized raw SQL queries
    """
    now = datetime.utcnow()
    
    # Calculate start and end dates based on period
    if period == 'week':
        # Start of current week (Monday)
        start = now - timedelta(days=now.weekday())
        start = start.replace(hour=0, minute=0, second=0, microsecond=0)
        # End of current week (Sunday)
        end = start + timedelta(days=6, hours=23, minutes=59, seconds=59)
    elif period == 'month':
        # Start of current month
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current month
        if now.month == 12:
            end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=now.month + 1, day=1) - timedelta(seconds=1)
    elif period == 'quarter':
        # Calculate quarter start month
        quarter_start_month = ((now.month - 1) // 3) * 3 + 1
        start = now.replace(month=quarter_start_month, day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current quarter
        quarter_end_month = quarter_start_month + 2
        if quarter_end_month > 12:
            end = now.replace(year=now.year + 1, month=quarter_end_month - 12, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=quarter_end_month + 1, day=1) - timedelta(seconds=1)
    elif period == 'year':
        # Start of current year
        start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current year
        end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
    else:
        # Default to current month
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if now.month == 12:
            end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=now.month + 1, day=1) - timedelta(seconds=1)
    
    # Optimized raw SQL query for multiple metrics in one query
    query = text("""
        SELECT 
            COALESCE(SUM(amount_total), 0) as total_revenue,
            COUNT(*) as total_orders,
            COALESCE(AVG(amount_total), 0) as avg_deal_size,
            COUNT(CASE WHEN state = 'sale' THEN 1 END) as confirmed_orders,
            COUNT(CASE WHEN state = 'draft' THEN 1 END) as draft_orders,
            COUNT(CASE WHEN state = 'sent' THEN 1 END) as sent_orders
        FROM sale_order 
        WHERE date_order >= :start_date 
        AND date_order <= :end_date
        AND amount_total IS NOT NULL
    """)
    
    result = db.execute(query, {
        "start_date": start,
        "end_date": end
    })
    
    row = result.fetchone()
    
    return {
        "total_revenue": float(row.total_revenue),
        "total_orders": int(row.total_orders),
        "avg_deal_size": float(row.avg_deal_size),
        "confirmed_orders": int(row.confirmed_orders),
        "draft_orders": int(row.draft_orders),
        "sent_orders": int(row.sent_orders),
        "period": period,
        "start_date": start.isoformat(),
        "end_date": end.isoformat()
    }

@router.get("/sale_orders/revenue_trend")
def get_revenue_trend(months: int = 12, db: Session = Depends(get_db)):
    """
    Get revenue trend data using optimized raw SQL query
    """
    # Optimized raw SQL query for revenue trend
    query = text("""
        SELECT 
            DATE_TRUNC('month', date_order) as month,
            COALESCE(SUM(amount_total), 0) as revenue,
            COUNT(*) as order_count
        FROM sale_order 
        WHERE date_order >= :start_date 
        AND amount_total IS NOT NULL
        GROUP BY DATE_TRUNC('month', date_order)
        ORDER BY month DESC
        LIMIT :months
    """)
    
    start_date = datetime.utcnow() - timedelta(days=months * 30)
    
    result = db.execute(query, {
        "start_date": start_date,
        "months": months
    })
    
    trend_data = []
    for row in result:
        trend_data.append({
            "month": row.month.strftime("%Y-%m"),
            "revenue": float(row.revenue),
            "order_count": int(row.order_count)
        })
    
    return {"trend_data": trend_data}

@router.get("/sale_orders/top_performers")
def get_top_performers(limit: int = 10, period: str = 'month', db: Session = Depends(get_db)):
    """
    Get top performing sales orders using optimized raw SQL query
    """
    now = datetime.utcnow()
    
    # Calculate start and end dates based on period
    if period == 'week':
        # Start of current week (Monday)
        start = now - timedelta(days=now.weekday())
        start = start.replace(hour=0, minute=0, second=0, microsecond=0)
        # End of current week (Sunday)
        end = start + timedelta(days=6, hours=23, minutes=59, seconds=59)
    elif period == 'month':
        # Start of current month
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current month
        if now.month == 12:
            end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=now.month + 1, day=1) - timedelta(seconds=1)
    elif period == 'quarter':
        # Calculate quarter start month
        quarter_start_month = ((now.month - 1) // 3) * 3 + 1
        start = now.replace(month=quarter_start_month, day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current quarter
        quarter_end_month = quarter_start_month + 2
        if quarter_end_month > 12:
            end = now.replace(year=now.year + 1, month=quarter_end_month - 12, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=quarter_end_month + 1, day=1) - timedelta(seconds=1)
    elif period == 'year':
        # Start of current year
        start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        # End of current year
        end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
    else:
        # Default to current month
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if now.month == 12:
            end = now.replace(year=now.year + 1, month=1, day=1) - timedelta(seconds=1)
        else:
            end = now.replace(month=now.month + 1, day=1) - timedelta(seconds=1)
    
    # Optimized raw SQL query for top performers
    query = text("""
        SELECT 
            so.id,
            so.name,
            so.amount_total,
            so.date_order,
            so.state,
            rp.name as partner_name
        FROM sale_order so
        LEFT JOIN res_partner rp ON so.partner_id = rp.id
        WHERE so.date_order >= :start_date 
        AND so.date_order <= :end_date
        AND so.amount_total IS NOT NULL
        ORDER BY so.amount_total DESC
        LIMIT :limit
    """)
    
    result = db.execute(query, {
        "start_date": start,
        "end_date": end,
        "limit": limit
    })
    
    top_performers = []
    for row in result:
        top_performers.append({
            "id": row.id,
            "name": row.name,
            "amount_total": float(row.amount_total),
            "date_order": row.date_order.isoformat() if row.date_order else None,
            "state": row.state,
            "partner_name": row.partner_name
        })
    
    return {"top_performers": top_performers}

@router.get("/sale_orders/{id}", response_model=SaleOrderSchema)
def get_sale_order(id: int, db: Session = Depends(get_db), request: Request = None):
    query = db.query(SaleOrder).options(
        joinedload(SaleOrder.partner),
        joinedload(SaleOrder.user),
        joinedload(SaleOrder.team),  # Add team relationship
        joinedload(SaleOrder.order_lines)
    ).filter(SaleOrder.id == id)
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(SaleOrder.tenant_id == tenant_id)
    
    order = query.first()
    if not order:
        raise HTTPException(status_code=404, detail="Sale order not found")
    
    # Calculate total if not set
    if not order.amount_total and order.order_lines:
        total = sum(float(line.price_subtotal or 0) for line in order.order_lines)
        order.amount_total = total
    
    # Add computed fields
    order.partner_name = order.partner.name if order.partner else None
    order.user_name = order.user.username if order.user else None
    
    # Add team name
    if order.team and order.team.name:
        if isinstance(order.team.name, dict):
            order.team_name = order.team.name.get("en_US") or order.team.name.get("en") or next(iter(order.team.name.values()), str(order.team.name))
        else:
            order.team_name = str(order.team.name)
    else:
        order.team_name = None
    
    # Debug: Print order lines with tax information
    print(f"DEBUG: Sale order {id} order lines:")
    for i, line in enumerate(order.order_lines):
        print(f"  Line {i+1}: tax_id={line.tax_id}, tax_amount={line.tax_amount}, tax_percentage={line.tax_percentage}")
    
    return order
    
    return order

@router.put("/sale_orders/{id}", response_model=SaleOrderSchema)
def update_sale_order(id: int, order: SaleOrderUpdate, db: Session = Depends(get_db), request: Request = None):
    query = db.query(SaleOrder).filter(SaleOrder.id == id)
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    print(f"DEBUG: Updating sale order with tenant_id: {tenant_id}")
    if tenant_id:
        query = query.filter(SaleOrder.tenant_id == tenant_id)
    
    db_order = query.first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Sale order not found")
    
    # Calculate total amount from order lines (including tax)
    total_amount = 0
    if order.order_lines:
        for line in order.order_lines:
            # Use price_total if available (includes tax), otherwise use price_subtotal
            line_total = line.price_total if line.price_total is not None else line.price_subtotal
            if line_total:
                total_amount += float(line_total)
    
    # Only update name if provided, otherwise keep existing name
    print(f"DEBUG: Update order.name = {order.name}, existing db_order.name = {db_order.name}")
    if order.name is not None:
        db_order.name = order.name
    db_order.date_order = order.date_order
    db_order.partner_id = order.partner_id
    db_order.user_id = order.user_id
    db_order.team_id = order.team_id  # Add team_id field
    print(f"DEBUG: Updating state from '{db_order.state}' to '{order.state}'")
    db_order.state = order.state
    db_order.amount_total = total_amount
    db_order.study_title = order.study_title
    # Update tenant_id from JWT token if available
    if tenant_id:
        db_order.tenant_id = tenant_id
    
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
            # Tax information
            tax_id=line.tax_id,
            tax_amount=line.tax_amount,
            tax_percentage=line.tax_percentage,
        )
        db.add(db_line)
    db.commit()
    db.refresh(db_order)
    return db_order

@router.delete("/sale_orders/{id}")
def delete_sale_order(id: int, db: Session = Depends(get_db), request: Request = None):
    query = db.query(SaleOrder).filter(SaleOrder.id == id)
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(SaleOrder.tenant_id == tenant_id)
    
    order = query.first()
    if not order:
        raise HTTPException(status_code=404, detail="Sale order not found")
    # Delete order lines first
    db.query(SaleOrderLine).filter(SaleOrderLine.order_id == order.id).delete()
    db.delete(order)
    db.commit()
    return {"message": "Sale order deleted successfully"}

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

@router.get("/debug/tenant", response_model=dict)
def debug_tenant(request: Request = None):
    """Debug endpoint to check tenant_id from JWT token"""
    tenant_id = get_tenant_id_from_token(request) if request else None
    return {
        "tenant_id": tenant_id,
        "has_request": request is not None,
        "has_auth_header": request.headers.get('Authorization') is not None if request else False
    }

@router.get("/debug/quotation-number", response_model=dict)
def debug_quotation_number(db: Session = Depends(get_db), request: Request = None):
    """Debug endpoint to test quotation number generation"""
    tenant_id = get_tenant_id_from_token(request) if request else None
    quotation_number = generate_quotation_number(db, tenant_id)
    return {
        "tenant_id": tenant_id,
        "generated_quotation_number": quotation_number,
        "has_request": request is not None
    }

@router.get("/sale_orders", response_model=List[SaleOrderSchema])
def list_sale_orders(
    db: Session = Depends(get_db),
    opportunity_id: int = Query(None),
    request: Request = None
):
    query = db.query(SaleOrder).options(
        joinedload(SaleOrder.partner),
        joinedload(SaleOrder.user),
        joinedload(SaleOrder.team),  # Add team relationship
        joinedload(SaleOrder.order_lines)
    )
    
    # Add tenant filtering
    tenant_id = get_tenant_id_from_token(request) if request else None
    if tenant_id:
        query = query.filter(SaleOrder.tenant_id == tenant_id)
    
    if opportunity_id is not None:
        query = query.filter(SaleOrder.opportunity_id == opportunity_id)
    orders = query.all()
    print(f"DEBUG: Found {len(orders)} orders")
    # Process each order to add computed fields
    for order in orders:
        print(f"DEBUG: Order {order.id} state: '{order.state}'")
        # Calculate total if not set
        if not order.amount_total and order.order_lines:
            total = sum(float(line.price_total or line.price_subtotal or 0) for line in order.order_lines)
            order.amount_total = total
        # Add computed fields
        order.partner_name = order.partner.name if order.partner else None
        order.user_name = order.user.username if order.user else None
        
        # Add team name - Fix the team name access issue
        if order.team and order.team.name:
            if isinstance(order.team.name, dict):
                order.team_name = order.team.name.get("en_US") or order.team.name.get("en") or next(iter(order.team.name.values()), str(order.team.name))
            else:
                order.team_name = str(order.team.name)
        else:
            order.team_name = None
    return orders 