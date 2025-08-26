-- Add new fields to CRM Team Members table
-- This script adds the missing fields for the enhanced team member functionality
-- Run this script in your PostgreSQL database

-- Add new fields to crm_team_members table
ALTER TABLE crm_team_members 
ADD COLUMN IF NOT EXISTS skip_auto_assignment BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS leads_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS max_leads INTEGER DEFAULT 30,
ADD COLUMN IF NOT EXISTS domain_rules TEXT DEFAULT '[]';

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_crm_team_members_skip_auto_assignment ON crm_team_members(skip_auto_assignment);
CREATE INDEX IF NOT EXISTS idx_crm_team_members_leads_count ON crm_team_members(leads_count);
CREATE INDEX IF NOT EXISTS idx_crm_team_members_max_leads ON crm_team_members(max_leads);

-- Update existing records to have default values
UPDATE crm_team_members 
SET 
    skip_auto_assignment = COALESCE(skip_auto_assignment, false),
    leads_count = COALESCE(leads_count, 0),
    max_leads = COALESCE(max_leads, 30),
    domain_rules = COALESCE(domain_rules, '[]')
WHERE skip_auto_assignment IS NULL OR leads_count IS NULL 
   OR max_leads IS NULL OR domain_rules IS NULL;

-- Display the updated table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'crm_team_members' 
ORDER BY ordinal_position;

-- Display sample data with new fields
SELECT 
    tm.id,
    tm.team_id,
    tm.user_id,
    tm.company_id,
    tm.active,
    tm.skip_auto_assignment,
    tm.leads_count,
    tm.max_leads,
    tm.domain_rules,
    tm.create_date,
    tm.write_date,
    t.name as team_name,
    u.username as user_name,
    c.name as company_name
FROM crm_team_members tm
LEFT JOIN crm_team t ON tm.team_id = t.id
LEFT JOIN sys_users u ON tm.user_id = u.id
LEFT JOIN sys_tenants c ON tm.company_id = c.id
ORDER BY tm.id; 