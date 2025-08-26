-- Add team_id column to sale_order table
-- This script adds the team_id field to store sales team information

-- Add the team_id column
ALTER TABLE sale_order ADD COLUMN team_id INTEGER;

-- Add foreign key constraint
ALTER TABLE sale_order ADD CONSTRAINT fk_sale_order_team_id 
    FOREIGN KEY (team_id) REFERENCES crm_team(id);

-- Add index for better performance
CREATE INDEX idx_sale_order_team_id ON sale_order(team_id);

-- Add comment for documentation
COMMENT ON COLUMN sale_order.team_id IS 'Reference to the sales team assigned to this quotation/order'; 