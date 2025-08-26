-- SQL Script to create sys_partners table
-- This table replaces res_partner and provides comprehensive partner management

-- Create sys_partners table
CREATE TABLE IF NOT EXISTS sys_partners (
    id SERIAL PRIMARY KEY,
    
    -- Basic Information
    name VARCHAR(255) NOT NULL,
    display_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    mobile VARCHAR(50),
    website VARCHAR(255),
    
    -- Company Information
    is_company BOOLEAN DEFAULT FALSE,
    company_name VARCHAR(255),
    trade_license_no VARCHAR(100),
    tax_identification_no VARCHAR(100),
    wht_number VARCHAR(100),
    
    -- Address Information
    street VARCHAR(255),
    street2 VARCHAR(255),
    city VARCHAR(100),
    state_id INTEGER,
    zip VARCHAR(20),
    country_id INTEGER,
    
    -- Status
    active BOOLEAN DEFAULT TRUE,
    status VARCHAR(50) DEFAULT 'active',
    
    -- Accounting Integration
    property_account_receivable_id INTEGER,
    property_account_payable_id INTEGER,
    
    -- Contact Information (for backward compatibility)
    contact_type VARCHAR(50) DEFAULT 'contact',
    contact_name VARCHAR(255),
    title VARCHAR(100),
    job_position VARCHAR(255),
    internal_notes TEXT,
    fax_no VARCHAR(50),
    
    -- Legacy fields for backward compatibility
    state VARCHAR(100),
    country VARCHAR(100),
    
    -- Audit Fields
    created_by INTEGER,
    updated_by INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_sys_partners_name ON sys_partners(name);
CREATE INDEX IF NOT EXISTS idx_sys_partners_email ON sys_partners(email);
CREATE INDEX IF NOT EXISTS idx_sys_partners_company_name ON sys_partners(company_name);
CREATE INDEX IF NOT EXISTS idx_sys_partners_active ON sys_partners(active);
CREATE INDEX IF NOT EXISTS idx_sys_partners_country_id ON sys_partners(country_id);
CREATE INDEX IF NOT EXISTS idx_sys_partners_state_id ON sys_partners(state_id);
CREATE INDEX IF NOT EXISTS idx_sys_partners_is_company ON sys_partners(is_company);

-- Create unique constraints
CREATE UNIQUE INDEX IF NOT EXISTS idx_sys_partners_email_unique ON sys_partners(email) WHERE email IS NOT NULL AND email != '';

-- Create table for partner bank accounts
CREATE TABLE IF NOT EXISTS sys_partner_bank_accounts (
    id SERIAL PRIMARY KEY,
    partner_id INTEGER NOT NULL REFERENCES sys_partners(id) ON DELETE CASCADE,
    bank_id INTEGER,
    sequence INTEGER DEFAULT 1,
    acc_number VARCHAR(100) NOT NULL,
    acc_holder_name VARCHAR(255),
    active BOOLEAN DEFAULT TRUE,
    allow_out_payment BOOLEAN DEFAULT FALSE,
    aba_routing VARCHAR(50),
    
    -- Audit Fields
    created_by INTEGER,
    updated_by INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for bank accounts
CREATE INDEX IF NOT EXISTS idx_sys_partner_bank_accounts_partner_id ON sys_partner_bank_accounts(partner_id);
CREATE INDEX IF NOT EXISTS idx_sys_partner_bank_accounts_bank_id ON sys_partner_bank_accounts(bank_id);
CREATE INDEX IF NOT EXISTS idx_sys_partner_bank_accounts_active ON sys_partner_bank_accounts(active);

-- Create table for partner contacts (multiple contacts per partner)
CREATE TABLE IF NOT EXISTS sys_partner_contacts (
    id SERIAL PRIMARY KEY,
    partner_id INTEGER NOT NULL REFERENCES sys_partners(id) ON DELETE CASCADE,
    contact_type VARCHAR(50) DEFAULT 'contact', -- contact, invoice_address, delivery_address, private_address, other_address
    contact_name VARCHAR(255),
    title VARCHAR(100),
    job_position VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    mobile VARCHAR(50),
    
    -- Address fields for address-type contacts
    street VARCHAR(255),
    street2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    zip VARCHAR(20),
    country VARCHAR(100),
    
    -- Status
    active BOOLEAN DEFAULT TRUE,
    is_primary BOOLEAN DEFAULT FALSE,
    
    -- Audit Fields
    created_by INTEGER,
    updated_by INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for contacts
CREATE INDEX IF NOT EXISTS idx_sys_partner_contacts_partner_id ON sys_partner_contacts(partner_id);
CREATE INDEX IF NOT EXISTS idx_sys_partner_contacts_contact_type ON sys_partner_contacts(contact_type);
CREATE INDEX IF NOT EXISTS idx_sys_partner_contacts_active ON sys_partner_contacts(active);
CREATE INDEX IF NOT EXISTS idx_sys_partner_contacts_is_primary ON sys_partner_contacts(is_primary);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to all tables
CREATE TRIGGER update_sys_partners_updated_at 
    BEFORE UPDATE ON sys_partners 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sys_partner_bank_accounts_updated_at 
    BEFORE UPDATE ON sys_partner_bank_accounts 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sys_partner_contacts_updated_at 
    BEFORE UPDATE ON sys_partner_contacts 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing
INSERT INTO sys_partners (
    name, display_name, email, phone, mobile, website, 
    is_company, company_name, street, city, state_id, zip, country_id,
    active, status, trade_license_no, tax_identification_no
) VALUES 
    ('John Doe', 'John Doe', 'john.doe@example.com', '+1234567890', '+1234567891', 'https://johndoe.com',
     FALSE, NULL, '123 Main St', 'New York', 1, '10001', 1,
     TRUE, 'active', NULL, NULL),
     
    ('Acme Corporation', 'Acme Corp', 'contact@acme.com', '+1987654321', '+1987654322', 'https://acme.com',
     TRUE, 'Acme Corporation', '456 Business Ave', 'Los Angeles', 2, '90210', 1,
     TRUE, 'active', 'TL123456', 'TAX789012');

-- Insert sample bank accounts
INSERT INTO sys_partner_bank_accounts (
    partner_id, bank_id, acc_number, acc_holder_name, active, allow_out_payment, aba_routing
) VALUES 
    (1, 1, '1234567890', 'John Doe', TRUE, TRUE, '021000021'),
    (2, 2, '0987654321', 'Acme Corporation', TRUE, TRUE, '021000021');

-- Insert sample contacts
INSERT INTO sys_partner_contacts (
    partner_id, contact_type, contact_name, title, job_position, email, phone, is_primary
) VALUES 
    (1, 'contact', 'John Doe', 'Mr.', 'Software Developer', 'john.doe@example.com', '+1234567890', TRUE),
    (2, 'contact', 'Jane Smith', 'Ms.', 'Sales Director', 'jane.smith@acme.com', '+1987654321', TRUE);

-- Add comments for documentation
COMMENT ON TABLE sys_partners IS 'Main partners/customers table for CRM system';
COMMENT ON TABLE sys_partner_bank_accounts IS 'Bank accounts associated with partners';
COMMENT ON TABLE sys_partner_contacts IS 'Multiple contacts per partner with different types';

COMMENT ON COLUMN sys_partners.is_company IS 'TRUE for companies, FALSE for individuals';
COMMENT ON COLUMN sys_partners.contact_type IS 'Type of contact: contact, invoice_address, delivery_address, private_address, other_address';
COMMENT ON COLUMN sys_partners.status IS 'Partner status: active, inactive, suspended, etc.';

-- Grant permissions (adjust as needed for your database setup)
-- GRANT SELECT, INSERT, UPDATE, DELETE ON sys_partners TO your_app_user;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON sys_partner_bank_accounts TO your_app_user;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON sys_partner_contacts TO your_app_user;
-- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO your_app_user; 