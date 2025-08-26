-- Update crm_team table to add new fields for enhanced team management
-- Run this script in your PostgreSQL database

-- Add new columns to crm_team table
ALTER TABLE crm_team 
ADD COLUMN IF NOT EXISTS team_lead_id INTEGER REFERENCES sys_users(id),
ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES sys_tenants(id),
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS create_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS write_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS create_uid INTEGER REFERENCES sys_users(id),
ADD COLUMN IF NOT EXISTS write_uid INTEGER REFERENCES sys_users(id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_crm_team_team_lead_id ON crm_team(team_lead_id);
CREATE INDEX IF NOT EXISTS idx_crm_team_company_id ON crm_team(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_team_active ON crm_team(active);
CREATE INDEX IF NOT EXISTS idx_crm_team_create_date ON crm_team(create_date);

-- Add some sample data if table is empty
INSERT INTO crm_team (name, team_lead_id, company_id, active, create_date, write_date)
SELECT 
    '{"en_US": "Sales Team A"}'::jsonb,
    u.id,
    t.id,
    true,
    NOW(),
    NOW()
FROM sys_users u, sys_tenants t
WHERE u.username = 'admin' AND t.name = 'Default Company'
AND NOT EXISTS (SELECT 1 FROM crm_team LIMIT 1)
LIMIT 1;

-- Insert second sample team
INSERT INTO crm_team (name, team_lead_id, company_id, active, create_date, write_date)
SELECT 
    '{"en_US": "Sales Team B"}'::jsonb,
    u.id,
    t.id,
    true,
    NOW(),
    NOW()
FROM sys_users u, sys_tenants t
WHERE u.username = 'admin' AND t.name = 'Default Company'
AND (SELECT COUNT(*) FROM crm_team) = 1
LIMIT 1;

-- Update existing teams to have default values if they don't have them
UPDATE crm_team 
SET 
    active = COALESCE(active, true),
    create_date = COALESCE(create_date, NOW()),
    write_date = COALESCE(write_date, NOW())
WHERE active IS NULL OR create_date IS NULL OR write_date IS NULL;

-- Display the updated table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'crm_team' 
ORDER BY ordinal_position;

-- Display sample data
SELECT 
    id,
    name,
    team_lead_id,
    company_id,
    active,
    create_date,
    write_date
FROM crm_team 
ORDER BY id; 