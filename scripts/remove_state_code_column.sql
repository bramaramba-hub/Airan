-- SQL script to remove the code column from res_states table
-- This script removes the state code dependency from the database

-- Remove the code column from res_states table
ALTER TABLE res_states DROP COLUMN IF EXISTS code;

-- Add a comment to document the change
COMMENT ON TABLE res_states IS 'States table without code column - updated to use only name and country_id';

-- Verify the change
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'res_states' 
ORDER BY ordinal_position; 