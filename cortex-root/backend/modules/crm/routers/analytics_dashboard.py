from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..schemas import CRMAnalyticsDashboardRead
from ..models import CRMAnalytics
from backend.database import get_db
from datetime import date, datetime
from decimal import Decimal
import json

router = APIRouter(prefix="/analytics-dashboard", tags=["CRM Analytics Dashboard"])

@router.get("/", response_model=CRMAnalyticsDashboardRead)
def get_latest_analytics_dashboard(db: Session = Depends(get_db)):
    """
    Get the latest analytics dashboard data from the database
    """
    try:
        # Get the most recent analytics record
        analytics_record = db.query(CRMAnalytics).order_by(CRMAnalytics.calculation_date.desc()).first()
        
        if not analytics_record:
            raise HTTPException(status_code=404, detail="No analytics data found")
        
        # Convert the database record to the response schema
        data = CRMAnalyticsDashboardRead(
            id=analytics_record.id,
            
            # Executive Dashboard Metrics
            total_revenue=analytics_record.total_revenue or Decimal('0'),
            total_pipeline_value=analytics_record.total_pipeline_value or Decimal('0'),
            win_rate=analytics_record.win_rate or Decimal('0'),
            avg_deal_size=analytics_record.avg_deal_size or Decimal('0'),
            sales_cycle_days=analytics_record.sales_cycle_days or 0,
            lead_conversion_rate=analytics_record.lead_conversion_rate or Decimal('0'),
            quota_attainment=analytics_record.quota_attainment or Decimal('0'),
            
            # Lead Metrics
            total_leads=analytics_record.total_leads or 0,
            qualified_leads=analytics_record.qualified_leads or 0,
            new_leads=analytics_record.new_leads or 0,
            
            # Deal Metrics
            total_deals=analytics_record.total_deals or 0,
            active_deals=analytics_record.active_deals or 0,
            closed_deals=analytics_record.closed_deals or 0,
            deals_won=analytics_record.deals_won or 0,
            deals_lost=analytics_record.deals_lost or 0,
            
            # Pipeline Stage Metrics
            pipeline_by_stage=analytics_record.pipeline_by_stage or {},
            
            # Frontend Chart Data Fields
            revenue_trend=analytics_record.revenue_trend or [],
            monthly_revenue_vs_previous_year=analytics_record.monthly_revenue_vs_previous_year or [],
            pipeline_distribution=analytics_record.pipeline_distribution or [],
            revenue_by_lead_source=analytics_record.revenue_by_lead_source or [],
            revenue_by_industry=analytics_record.revenue_by_industry or [],
            average_deal_size_trend=analytics_record.average_deal_size_trend or [],
            team_performance_summary=analytics_record.team_performance_summary or [],
            
            # Sales Dashboard Specific Data
            kpi_data=analytics_record.kpi_data or {},
            time_series_data=analytics_record.time_series_data or [],
            pipeline_data=analytics_record.pipeline_data or [],
            sales_team_data=analytics_record.sales_team_data or [],
            
            # Marketing Dashboard Specific Data
            leads_by_source=analytics_record.leads_by_source or [],
            leads_by_industry=analytics_record.leads_by_industry or [],
            
            # Sales Team Performance
            total_sales_reps=analytics_record.total_sales_reps or 0,
            active_sales_reps=analytics_record.active_sales_reps or 0,
            sales_team_performance=analytics_record.sales_team_performance or {},
            
            # Lead Source Performance
            lead_source_data=analytics_record.lead_source_data or [],
            
            # Industry Performance
            industry_data=analytics_record.industry_data or {},
            
            # Geographic Performance
            geographic_data=analytics_record.geographic_data or {},
            
            # Activity Metrics
            total_activities=analytics_record.total_activities or 0,
            activities_by_type=analytics_record.activities_by_type or {},
            sales_activity_data=analytics_record.sales_activity_data or [],
            
            # Top Deals
            top_deals=analytics_record.top_deals or [],
            
            # Recent Activities
            recent_activities=analytics_record.recent_activities or [],
            
            # Time Series Data
            revenue_trend_12_months=analytics_record.revenue_trend_12_months or [],
            pipeline_trend_12_months=analytics_record.pipeline_trend_12_months or [],
            lead_generation_trend_12_months=analytics_record.lead_generation_trend_12_months or [],
            lead_generation_trend=analytics_record.lead_generation_trend or [],
            monthly_revenue_comparison=analytics_record.monthly_revenue_comparison or [],
            
            # Marketing Metrics
            marketing_roi=analytics_record.marketing_roi or Decimal('0'),
            cost_per_lead=analytics_record.cost_per_lead or Decimal('0'),
            email_open_rate=analytics_record.email_open_rate or Decimal('0'),
            click_through_rate=analytics_record.click_through_rate or Decimal('0'),
            website_traffic=analytics_record.website_traffic or 0,
            
            # Campaign Performance
            campaign_performance=analytics_record.campaign_performance or [],
            
            # Website Analytics
            website_analytics=analytics_record.website_analytics or [],
            
            # Customer Satisfaction
            customer_satisfaction=analytics_record.customer_satisfaction or {},
            
            # Forecast and Predictions
            forecasted_revenue_next_month=analytics_record.forecasted_revenue_next_month or Decimal('0'),
            forecast_accuracy=analytics_record.forecast_accuracy or Decimal('0'),
            pipeline_velocity=analytics_record.pipeline_velocity or Decimal('0'),
            
            # Data Period
            data_period_start=analytics_record.data_period_start,
            data_period_end=analytics_record.data_period_end,
            
            # Status and Metadata
            is_current=analytics_record.is_current,
            calculation_status=analytics_record.calculation_status,
            
            # Tenant and Module Info
            tenant_id=analytics_record.tenant_id,
            module_id=analytics_record.module_id,
            created_by=analytics_record.created_by,
            last_updated_by=analytics_record.last_updated_by,
            
            # Timestamps
            calculation_date=analytics_record.calculation_date,
            last_updated=analytics_record.last_updated
        )
        
        # Ensure total_pipeline and total_pipeline_value are set correctly
        data.total_pipeline = analytics_record.total_pipeline_value or Decimal('0')
        data.total_pipeline_value = analytics_record.total_pipeline_value or Decimal('0')
        
        # List of all fields that must always be arrays
        array_fields = [
            'leads_by_source', 'leads_by_industry', 'campaign_performance',
            'website_analytics', 'lead_generation_trend_12_months', 'lead_generation_trend',
            'revenue_trend', 'monthly_revenue_vs_previous_year', 'pipeline_distribution',
            'revenue_by_lead_source', 'revenue_by_industry', 'average_deal_size_trend',
            'team_performance_summary', 'time_series_data', 'pipeline_data',
            'sales_team_data', 'top_deals', 'recent_activities', 'lead_source_data', 'sales_activity_data'
        ]
        
        for field in array_fields:
            value = getattr(data, field, None)
            if not isinstance(value, list):
                setattr(data, field, [])
        
        return data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch analytics data: {str(e)}")

@router.get("/{analytics_id}", response_model=CRMAnalyticsDashboardRead)
def get_analytics_dashboard_by_id(analytics_id: int, db: Session = Depends(get_db)):
    """
    Get analytics dashboard data by ID
    """
    try:
        analytics_record = db.query(CRMAnalytics).filter(CRMAnalytics.id == analytics_id).first()
        
        if not analytics_record:
            raise HTTPException(status_code=404, detail="Analytics record not found")
        
        # Convert the database record to the response schema (same logic as above)
        data = CRMAnalyticsDashboardRead(
            id=analytics_record.id,
            
            # Executive Dashboard Metrics
            total_revenue=analytics_record.total_revenue or Decimal('0'),
            total_pipeline_value=analytics_record.total_pipeline_value or Decimal('0'),
            win_rate=analytics_record.win_rate or Decimal('0'),
            avg_deal_size=analytics_record.avg_deal_size or Decimal('0'),
            sales_cycle_days=analytics_record.sales_cycle_days or 0,
            lead_conversion_rate=analytics_record.lead_conversion_rate or Decimal('0'),
            quota_attainment=analytics_record.quota_attainment or Decimal('0'),
            
            # Lead Metrics
            total_leads=analytics_record.total_leads or 0,
            qualified_leads=analytics_record.qualified_leads or 0,
            new_leads=analytics_record.new_leads or 0,
            
            # Deal Metrics
            total_deals=analytics_record.total_deals or 0,
            active_deals=analytics_record.active_deals or 0,
            closed_deals=analytics_record.closed_deals or 0,
            deals_won=analytics_record.deals_won or 0,
            deals_lost=analytics_record.deals_lost or 0,
            
            # Pipeline Stage Metrics
            pipeline_by_stage=analytics_record.pipeline_by_stage or {},
            
            # Frontend Chart Data Fields
            revenue_trend=analytics_record.revenue_trend or [],
            monthly_revenue_vs_previous_year=analytics_record.monthly_revenue_vs_previous_year or [],
            pipeline_distribution=analytics_record.pipeline_distribution or [],
            revenue_by_lead_source=analytics_record.revenue_by_lead_source or [],
            revenue_by_industry=analytics_record.revenue_by_industry or [],
            average_deal_size_trend=analytics_record.average_deal_size_trend or [],
            team_performance_summary=analytics_record.team_performance_summary or [],
            
            # Sales Dashboard Specific Data
            kpi_data=analytics_record.kpi_data or {},
            time_series_data=analytics_record.time_series_data or [],
            pipeline_data=analytics_record.pipeline_data or [],
            sales_team_data=analytics_record.sales_team_data or [],
            
            # Marketing Dashboard Specific Data
            leads_by_source=analytics_record.leads_by_source or [],
            leads_by_industry=analytics_record.leads_by_industry or [],
            
            # Sales Team Performance
            total_sales_reps=analytics_record.total_sales_reps or 0,
            active_sales_reps=analytics_record.active_sales_reps or 0,
            sales_team_performance=analytics_record.sales_team_performance or {},
            
            # Lead Source Performance
            lead_source_data=analytics_record.lead_source_data or [],
            
            # Industry Performance
            industry_data=analytics_record.industry_data or {},
            
            # Geographic Performance
            geographic_data=analytics_record.geographic_data or {},
            
            # Activity Metrics
            total_activities=analytics_record.total_activities or 0,
            activities_by_type=analytics_record.activities_by_type or {},
            sales_activity_data=analytics_record.sales_activity_data or [],
            
            # Top Deals
            top_deals=analytics_record.top_deals or [],
            
            # Recent Activities
            recent_activities=analytics_record.recent_activities or [],
            
            # Time Series Data
            revenue_trend_12_months=analytics_record.revenue_trend_12_months or [],
            pipeline_trend_12_months=analytics_record.pipeline_trend_12_months or [],
            lead_generation_trend_12_months=analytics_record.lead_generation_trend_12_months or [],
            lead_generation_trend=analytics_record.lead_generation_trend or [],
            monthly_revenue_comparison=analytics_record.monthly_revenue_comparison or [],
            
            # Marketing Metrics
            marketing_roi=analytics_record.marketing_roi or Decimal('0'),
            cost_per_lead=analytics_record.cost_per_lead or Decimal('0'),
            email_open_rate=analytics_record.email_open_rate or Decimal('0'),
            click_through_rate=analytics_record.click_through_rate or Decimal('0'),
            website_traffic=analytics_record.website_traffic or 0,
            
            # Campaign Performance
            campaign_performance=analytics_record.campaign_performance or [],
            
            # Website Analytics
            website_analytics=analytics_record.website_analytics or [],
            
            # Customer Satisfaction
            customer_satisfaction=analytics_record.customer_satisfaction or {},
            
            # Forecast and Predictions
            forecasted_revenue_next_month=analytics_record.forecasted_revenue_next_month or Decimal('0'),
            forecast_accuracy=analytics_record.forecast_accuracy or Decimal('0'),
            pipeline_velocity=analytics_record.pipeline_velocity or Decimal('0'),
            
            # Data Period
            data_period_start=analytics_record.data_period_start,
            data_period_end=analytics_record.data_period_end,
            
            # Status and Metadata
            is_current=analytics_record.is_current,
            calculation_status=analytics_record.calculation_status,
            
            # Tenant and Module Info
            tenant_id=analytics_record.tenant_id,
            module_id=analytics_record.module_id,
            created_by=analytics_record.created_by,
            last_updated_by=analytics_record.last_updated_by,
            
            # Timestamps
            calculation_date=analytics_record.calculation_date,
            last_updated=analytics_record.last_updated
        )
        
        # Ensure total_pipeline and total_pipeline_value are set correctly
        data.total_pipeline = analytics_record.total_pipeline_value or Decimal('0')
        data.total_pipeline_value = analytics_record.total_pipeline_value or Decimal('0')
        
        # List of all fields that must always be arrays
        array_fields = [
            'leads_by_source', 'leads_by_industry', 'campaign_performance',
            'website_analytics', 'lead_generation_trend_12_months', 'lead_generation_trend',
            'revenue_trend', 'monthly_revenue_vs_previous_year', 'pipeline_distribution',
            'revenue_by_lead_source', 'revenue_by_industry', 'average_deal_size_trend',
            'team_performance_summary', 'time_series_data', 'pipeline_data',
            'sales_team_data', 'top_deals', 'recent_activities', 'lead_source_data', 'sales_activity_data'
        ]
        
        for field in array_fields:
            value = getattr(data, field, None)
            if not isinstance(value, list):
                setattr(data, field, [])
        
        return data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch analytics data: {str(e)}") 