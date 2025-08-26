-- Add CRM Team Members Table
-- This script creates the crm_team_members table to manage team members
-- Run this script in your PostgreSQL database

-- Create crm_team_members table
CREATE TABLE IF NOT EXISTS crm_team_members (
    id SERIAL PRIMARY KEY,
    team_id INTEGER NOT NULL REFERENCES crm_team(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES sys_users(id) ON DELETE CASCADE,
    company_id INTEGER NOT NULL REFERENCES sys_tenants(id),
    active BOOLEAN DEFAULT TRUE,
    create_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    write_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    create_uid INTEGER REFERENCES sys_users(id),
    write_uid INTEGER REFERENCES sys_users(id),
    
    -- Ensure unique team-user combination
    UNIQUE(team_id, user_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_crm_team_members_team_id ON crm_team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_crm_team_members_user_id ON crm_team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_crm_team_members_company_id ON crm_team_members(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_team_members_active ON crm_team_members(active);

-- Add some sample data (optional - remove if not needed)
-- INSERT INTO crm_team_members (team_id, user_id, company_id, create_uid, write_uid) 
-- VALUES 
--     (1, 1, 1, 1, 1),
--     (1, 2, 1, 1, 1),
--     (1, 3, 1, 1, 1);

-- Display the table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'crm_team_members' 
ORDER BY ordinal_position;

-- Display sample data (if any)
SELECT 
    tm.id,
    tm.team_id,
    tm.user_id,
    tm.company_id,
    tm.active,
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