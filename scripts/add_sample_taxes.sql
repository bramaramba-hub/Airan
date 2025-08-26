-- Add sample tax data to account_tax table
-- This script adds common tax rates for sales quotations

INSERT INTO account_tax (
    company_id,
    sequence,
    tax_group_id,
    country_id,
    name,
    type_tax_use,
    tax_scope,
    amount_type,
    description,
    tax_exigibility,
    amount,
    active,
    price_include,
    include_base_amount,
    is_base_affected,
    analytic,
    create_date,
    write_date,
    real_amount
) VALUES 
-- No Tax (0%)
(1, 1, 1, 1, 'No Tax', 'sale', 'consu', 'percent', 'No tax applied', 'on_invoice', 0.00, true, false, false, false, false, NOW(), NOW(), 0.00),

-- Standard Tax Rates
(1, 2, 1, 1, '5% Tax', 'sale', 'consu', 'percent', '5% sales tax', 'on_invoice', 5.00, true, false, false, false, false, NOW(), NOW(), 5.00),
(1, 3, 1, 1, '10% Tax', 'sale', 'consu', 'percent', '10% sales tax', 'on_invoice', 10.00, true, false, false, false, false, NOW(), NOW(), 10.00),
(1, 4, 1, 1, '15% Tax', 'sale', 'consu', 'percent', '15% sales tax', 'on_invoice', 15.00, true, false, false, false, false, NOW(), NOW(), 15.00),
(1, 5, 1, 1, '20% Tax', 'sale', 'consu', 'percent', '20% sales tax', 'on_invoice', 20.00, true, false, false, false, false, NOW(), NOW(), 20.00),
(1, 6, 1, 1, '25% Tax', 'sale', 'consu', 'percent', '25% sales tax', 'on_invoice', 25.00, true, false, false, false, false, NOW(), NOW(), 25.00),

-- VAT Rates (common in many countries)
(1, 7, 1, 1, 'VAT 7%', 'sale', 'consu', 'percent', 'Value Added Tax 7%', 'on_invoice', 7.00, true, false, false, false, false, NOW(), NOW(), 7.00),
(1, 8, 1, 1, 'VAT 12%', 'sale', 'consu', 'percent', 'Value Added Tax 12%', 'on_invoice', 12.00, true, false, false, false, false, NOW(), NOW(), 12.00),
(1, 9, 1, 1, 'VAT 18%', 'sale', 'consu', 'percent', 'Value Added Tax 18%', 'on_invoice', 18.00, true, false, false, false, false, NOW(), NOW(), 18.00),

-- GST Rates (common in some countries)
(1, 10, 1, 1, 'GST 5%', 'sale', 'consu', 'percent', 'Goods and Services Tax 5%', 'on_invoice', 5.00, true, false, false, false, false, NOW(), NOW(), 5.00),
(1, 11, 1, 1, 'GST 12%', 'sale', 'consu', 'percent', 'Goods and Services Tax 12%', 'on_invoice', 12.00, true, false, false, false, false, NOW(), NOW(), 12.00),
(1, 12, 1, 1, 'GST 18%', 'sale', 'consu', 'percent', 'Goods and Services Tax 18%', 'on_invoice', 18.00, true, false, false, false, false, NOW(), NOW(), 18.00),
(1, 13, 1, 1, 'GST 28%', 'sale', 'consu', 'percent', 'Goods and Services Tax 28%', 'on_invoice', 28.00, true, false, false, false, false, NOW(), NOW(), 28.00)

ON CONFLICT (name, company_id, type_tax_use, tax_scope) DO NOTHING; 