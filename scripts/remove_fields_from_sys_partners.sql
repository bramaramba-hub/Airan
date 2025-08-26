-- SQL Script to remove use_only_supplied_product and approval_status fields from sys_partners table
-- Run this if you have already created the table and need to remove these fields

-- Remove the use_only_supplied_product column
ALTER TABLE sys_partners DROP COLUMN IF EXISTS use_only_supplied_product;

-- Remove the approval_status column
ALTER TABLE sys_partners DROP COLUMN IF EXISTS approval_status;

-- Update comments
COMMENT ON COLUMN sys_partners.status IS 'Partner status: active, inactive, suspended, etc.';

-- Verify the changes
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'sys_partners' 
ORDER BY ordinal_position; 