-- Add team_lead_id field to crm_team table
-- This allows mapping team leaders from sys_users table
-- The company_id field will automatically store the tenant_id of the signed-in user
-- Run this script in your PostgreSQL database

-- Add team_lead_id column with foreign key reference to sys_users
ALTER TABLE crm_team 
ADD COLUMN IF NOT EXISTS team_lead_id INTEGER REFERENCES sys_users(id);

-- Create index for better performance on team_lead_id lookups
CREATE INDEX IF NOT EXISTS idx_crm_team_team_lead_id ON crm_team(team_lead_id);

-- Add other missing columns that the model expects
ALTER TABLE crm_team 
ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES sys_tenants(id),
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS create_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS write_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS create_uid INTEGER REFERENCES sys_users(id),
ADD COLUMN IF NOT EXISTS write_uid INTEGER REFERENCES sys_users(id);

-- Create additional indexes for performance
CREATE INDEX IF NOT EXISTS idx_crm_team_company_id ON crm_team(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_team_active ON crm_team(active);
CREATE INDEX IF NOT EXISTS idx_crm_team_create_date ON crm_team(create_date);

-- Update existing teams to have default values if they don't have them
UPDATE crm_team 
SET 
    active = COALESCE(active, true),
    create_date = COALESCE(create_date, NOW()),
    write_date = COALESCE(write_date, NOW()),
    create_uid = COALESCE(create_uid, 1),  -- Default to admin user
    write_uid = COALESCE(write_uid, 1)     -- Default to admin user
WHERE active IS NULL OR create_date IS NULL OR write_date IS NULL OR create_uid IS NULL OR write_uid IS NULL;

-- Display the updated table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'crm_team' 
ORDER BY ordinal_position;

-- Display current teams with their structure
SELECT 
    id,
    name,
    team_lead_id,
    company_id,
    active,
    create_date,
    write_date,
    create_uid,
    write_uid
FROM crm_team 
ORDER BY id;

-- Show available users that can be assigned as team leaders
SELECT 
    u.id,
    u.username,
    u.email,
    u.first_name,
    u.last_name,
    t.name as tenant_name
FROM sys_users u
JOIN sys_tenants t ON u.tenant_id = t.id
WHERE u.active = true
ORDER BY u.username; 