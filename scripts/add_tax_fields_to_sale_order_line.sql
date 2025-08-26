-- Add tax fields to sale_order_line table
-- This script adds the missing tax-related columns to store tax information

-- Step 1: Add tax_id column (reference to tax table)
ALTER TABLE sale_order_line 
ADD COLUMN tax_id INTEGER;

-- Step 2: Add tax_amount column (the actual tax amount)
ALTER TABLE sale_order_line 
ADD COLUMN tax_amount NUMERIC(10,2);

-- Step 3: Add tax_percentage column (the tax percentage)
ALTER TABLE sale_order_line 
ADD COLUMN tax_percentage NUMERIC(5,2);

-- Step 4: Add index for tax_id for better performance
CREATE INDEX idx_sale_order_line_tax_id ON sale_order_line(tax_id);

-- Step 5: Add foreign key constraint to tax table (if tax table exists)
-- Uncomment the following line if you have a tax table and want to enforce referential integrity
-- ALTER TABLE sale_order_line ADD CONSTRAINT fk_sale_order_line_tax_id FOREIGN KEY (tax_id) REFERENCES account_tax(id);

-- Verification queries (run these to verify the changes)
-- SELECT column_name, data_type, is_nullable 
-- FROM information_schema.columns 
-- WHERE table_name = 'sale_order_line' AND column_name IN ('tax_id', 'tax_amount', 'tax_percentage');

-- SELECT indexname, indexdef 
-- FROM pg_indexes 
-- WHERE tablename = 'sale_order_line' AND indexname = 'idx_sale_order_line_tax_id'; 