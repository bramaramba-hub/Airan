-- Add CRM Team Configuration Fields
-- This script adds the missing fields shown in the screenshots:
-- - Module checkboxes (Quotations, Pipeline, Leads)
-- - Assignment Rules (Domain, Assigned Leads Count, Skip auto assignment)
-- Run this script in your PostgreSQL database

-- Add module configuration fields
ALTER TABLE crm_team 
ADD COLUMN IF NOT EXISTS handle_quotations BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS handle_pipeline BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS handle_leads BOOLEAN DEFAULT TRUE;

-- Add assignment rules fields
ALTER TABLE crm_team 
ADD COLUMN IF NOT EXISTS assignment_domain TEXT DEFAULT 'Match all records',
ADD COLUMN IF NOT EXISTS assigned_leads_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_leads_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS skip_auto_assignment BOOLEAN DEFAULT FALSE;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_crm_team_handle_quotations ON crm_team(handle_quotations);
CREATE INDEX IF NOT EXISTS idx_crm_team_handle_pipeline ON crm_team(handle_pipeline);
CREATE INDEX IF NOT EXISTS idx_crm_team_handle_leads ON crm_team(handle_leads);
CREATE INDEX IF NOT EXISTS idx_crm_team_skip_auto_assignment ON crm_team(skip_auto_assignment);

-- Update existing teams to have default values
UPDATE crm_team 
SET 
    handle_quotations = COALESCE(handle_quotations, true),
    handle_pipeline = COALESCE(handle_pipeline, true),
    handle_leads = COALESCE(handle_leads, true),
    assignment_domain = COALESCE(assignment_domain, 'Match all records'),
    assigned_leads_count = COALESCE(assigned_leads_count, 0),
    total_leads_count = COALESCE(total_leads_count, 0),
    skip_auto_assignment = COALESCE(skip_auto_assignment, false)
WHERE handle_quotations IS NULL OR handle_pipeline IS NULL OR handle_leads IS NULL 
   OR assignment_domain IS NULL OR assigned_leads_count IS NULL 
   OR total_leads_count IS NULL OR skip_auto_assignment IS NULL;

-- Display the updated table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'crm_team' 
ORDER BY ordinal_position;

-- Display sample data with new fields
SELECT 
    id,
    name,
    team_lead_id,
    company_id,
    active,
    handle_quotations,
    handle_pipeline,
    handle_leads,
    assignment_domain,
    assigned_leads_count,
    total_leads_count,
    skip_auto_assignment,
    create_date,
    write_date
FROM crm_team 
ORDER BY id; 