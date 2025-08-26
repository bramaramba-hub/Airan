-- Check current state of Infra partner
SELECT 
    id,
    name,
    is_company,
    company_name,
    contact_name,
    email,
    phone,
    city
FROM sys_partners 
WHERE name = 'Infra';

-- Update Infra partner to be a company type
UPDATE sys_partners 
SET is_company = true,
    company_name = 'Infra'
WHERE name = 'Infra';

-- Verify the update
SELECT 
    id,
    name,
    is_company,
    company_name,
    contact_name,
    email,
    phone,
    city
FROM sys_partners 
WHERE name = 'Infra';

-- Check all partners to see their types
SELECT 
    id,
    name,
    is_company,
    company_name,
    contact_name,
    CASE 
        WHEN is_company = true THEN 'Company'
        WHEN is_company = false THEN 'Individual'
        ELSE 'Unknown'
    END as type
FROM sys_partners 
ORDER BY name; 