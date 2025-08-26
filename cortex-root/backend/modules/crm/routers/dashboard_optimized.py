from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.database import get_db
from datetime import datetime, timedelta
from typing import List, Dict, Any

router = APIRouter(tags=["Dashboard Optimized"])

@router.get("/dashboard/executive_summary")
def get_executive_summary(period: str = 'month', db: Session = Depends(get_db)):
    """
    Get executive dashboard summary using optimized raw SQL queries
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
    
    # Optimized raw SQL query for executive summary
    query = text("""
        SELECT 
            COALESCE(SUM(amount_total), 0) as total_revenue,
            COUNT(*) as total_orders,
            COALESCE(AVG(amount_total), 0) as avg_deal_size,
            COUNT(CASE WHEN state = 'sale' THEN 1 END) as confirmed_orders,
            COUNT(CASE WHEN state = 'draft' THEN 1 END) as draft_orders,
            COUNT(CASE WHEN state = 'sent' THEN 1 END) as sent_orders,
            COALESCE(SUM(CASE WHEN state = 'sale' THEN amount_total ELSE 0 END), 0) as confirmed_revenue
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
    
    # Calculate win rate
    win_rate = 0
    if row.total_orders > 0:
        win_rate = (row.confirmed_orders / row.total_orders) * 100
    
    return {
        "total_revenue": float(row.total_revenue),
        "total_orders": int(row.total_orders),
        "avg_deal_size": float(row.avg_deal_size),
        "confirmed_orders": int(row.confirmed_orders),
        "draft_orders": int(row.draft_orders),
        "sent_orders": int(row.sent_orders),
        "confirmed_revenue": float(row.confirmed_revenue),
        "win_rate": round(win_rate, 2),
        "period": period,
        "start_date": start.isoformat(),
        "end_date": end.isoformat()
    }

@router.get("/dashboard/revenue_analytics")
def get_revenue_analytics(months: int = 12, db: Session = Depends(get_db)):
    """
    Get revenue analytics with trend analysis using optimized raw SQL
    """
    start_date = datetime.utcnow() - timedelta(days=months * 30)
    
    # Optimized raw SQL query for revenue analytics
    query = text("""
        SELECT 
            DATE_TRUNC('month', date_order) as month,
            COALESCE(SUM(amount_total), 0) as revenue,
            COUNT(*) as order_count,
            COALESCE(AVG(amount_total), 0) as avg_order_value,
            COUNT(CASE WHEN state = 'sale' THEN 1 END) as confirmed_count,
            COALESCE(SUM(CASE WHEN state = 'sale' THEN amount_total ELSE 0 END), 0) as confirmed_revenue
        FROM sale_order 
        WHERE date_order >= :start_date 
        AND amount_total IS NOT NULL
        GROUP BY DATE_TRUNC('month', date_order)
        ORDER BY month DESC
        LIMIT :months
    """)
    
    result = db.execute(query, {
        "start_date": start_date,
        "months": months
    })
    
    analytics_data = []
    for row in result:
        analytics_data.append({
            "month": row.month.strftime("%Y-%m"),
            "revenue": float(row.revenue),
            "order_count": int(row.order_count),
            "avg_order_value": float(row.avg_order_value),
            "confirmed_count": int(row.confirmed_count),
            "confirmed_revenue": float(row.confirmed_revenue),
            "conversion_rate": round((row.confirmed_count / row.order_count * 100) if row.order_count > 0 else 0, 2)
        })
    
    return {"analytics_data": analytics_data}

@router.get("/dashboard/sales_performance")
def get_sales_performance(period: str = 'month', limit: int = 10, db: Session = Depends(get_db)):
    """
    Get sales performance metrics using optimized raw SQL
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
    
    # Optimized raw SQL query for sales performance
    query = text("""
        SELECT 
            so.id,
            so.name,
            so.amount_total,
            so.date_order,
            so.state,
            rp.name as partner_name,
            u.username as sales_rep
        FROM sale_order so
        LEFT JOIN res_partner rp ON so.partner_id = rp.id
        LEFT JOIN sys_users u ON so.user_id = u.id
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
    
    performance_data = []
    for row in result:
        performance_data.append({
            "id": row.id,
            "name": row.name,
            "amount_total": float(row.amount_total),
            "date_order": row.date_order.isoformat() if row.date_order else None,
            "state": row.state,
            "partner_name": row.partner_name,
            "sales_rep": row.sales_rep
        })
    
    return {"performance_data": performance_data}

@router.get("/dashboard/state_distribution")
def get_state_distribution(period: str = 'month', db: Session = Depends(get_db)):
    """
    Get sales order state distribution using optimized raw SQL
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
    
    # Optimized raw SQL query for state distribution
    query = text("""
        SELECT 
            state,
            COUNT(*) as count,
            COALESCE(SUM(amount_total), 0) as total_value,
            COALESCE(AVG(amount_total), 0) as avg_value
        FROM sale_order 
        WHERE date_order >= :start_date 
        AND date_order <= :end_date
        AND amount_total IS NOT NULL
        GROUP BY state
        ORDER BY count DESC
    """)
    
    result = db.execute(query, {
        "start_date": start,
        "end_date": end
    })
    
    distribution_data = []
    for row in result:
        distribution_data.append({
            "state": row.state,
            "count": int(row.count),
            "total_value": float(row.total_value),
            "avg_value": float(row.avg_value)
        })
    
    return {"distribution_data": distribution_data}

@router.get("/dashboard/partner_analytics")
def get_partner_analytics(period: str = 'month', limit: int = 10, db: Session = Depends(get_db)):
    """
    Get partner analytics using optimized raw SQL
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
    
    # Optimized raw SQL query for partner analytics
    query = text("""
        SELECT 
            rp.id,
            rp.name as partner_name,
            COUNT(so.id) as order_count,
            COALESCE(SUM(so.amount_total), 0) as total_revenue,
            COALESCE(AVG(so.amount_total), 0) as avg_order_value,
            COUNT(CASE WHEN so.state = 'sale' THEN 1 END) as confirmed_orders,
            COALESCE(SUM(CASE WHEN so.state = 'sale' THEN so.amount_total ELSE 0 END), 0) as confirmed_revenue
        FROM res_partner rp
        LEFT JOIN sale_order so ON rp.id = so.partner_id 
            AND so.date_order >= :start_date 
            AND so.date_order <= :end_date
            AND so.amount_total IS NOT NULL
        WHERE rp.id IN (SELECT DISTINCT partner_id FROM sale_order WHERE partner_id IS NOT NULL)
        GROUP BY rp.id, rp.name
        HAVING COUNT(so.id) > 0
        ORDER BY total_revenue DESC
        LIMIT :limit
    """)
    
    result = db.execute(query, {
        "start_date": start,
        "end_date": end,
        "limit": limit
    })
    
    partner_data = []
    for row in result:
        conversion_rate = 0
        if row.order_count > 0:
            conversion_rate = (row.confirmed_orders / row.order_count) * 100
            
        partner_data.append({
            "partner_id": row.id,
            "partner_name": row.partner_name,
            "order_count": int(row.order_count),
            "total_revenue": float(row.total_revenue),
            "avg_order_value": float(row.avg_order_value),
            "confirmed_orders": int(row.confirmed_orders),
            "confirmed_revenue": float(row.confirmed_revenue),
            "conversion_rate": round(conversion_rate, 2)
        })
    
    return {"partner_data": partner_data} 