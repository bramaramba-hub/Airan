-- Fix sale_order partner_id NOT NULL constraint issue
-- This script handles the case where partner_id cannot be NULL

-- Step 1: Check what orphaned partner_ids we have
SELECT 'Orphaned partner_ids in sale_order:' as info;
SELECT DISTINCT so.partner_id, COUNT(*) as record_count
FROM public.sale_order so
LEFT JOIN public.sys_partners sp ON so.partner_id = sp.id
WHERE so.partner_id IS NOT NULL AND sp.id IS NULL
GROUP BY so.partner_id
ORDER BY so.partner_id;

-- Step 2: Get information about these partners from res_partner (if it exists)
SELECT 'Partner info from res_partner:' as info;
SELECT rp.id, rp.name, rp.email, rp.phone, rp.is_company
FROM public.res_partner rp
WHERE rp.id IN (
    SELECT DISTINCT so.partner_id
    FROM public.sale_order so
    LEFT JOIN public.sys_partners sp ON so.partner_id = sp.id
    WHERE so.partner_id IS NOT NULL AND sp.id IS NULL
)
ORDER BY rp.id;

-- Step 3: Create placeholder partners in sys_partners for orphaned IDs
-- This preserves the sale_order data while fixing the foreign key issue

-- First, let's create a function to safely insert placeholder partners
CREATE OR REPLACE FUNCTION create_placeholder_partner(partner_id INT, partner_name TEXT)
RETURNS VOID AS $$
BEGIN
    INSERT INTO public.sys_partners (
        id, name, company_name, email, phone, mobile, 
        street, street2, city, state, zip, country,
        is_company, active, tenant_id, created_by, created_date
    ) VALUES (
        partner_id, 
        COALESCE(partner_name, 'Legacy Partner ' || partner_id), 
        COALESCE(partner_name, 'Legacy Partner ' || partner_id), 
        'legacy' || partner_id || '@example.com', 
        '', '', 
        '', '', '', '', '', '',
        false, true, 1, 1, NOW()
    ) ON CONFLICT (id) DO NOTHING;
END;
$$ LANGUAGE plpgsql;

-- Step 4: Create placeholder partners for each orphaned ID
-- You can run this for each orphaned partner_id found in Step 1
-- Example for partner_id = 10:
SELECT create_placeholder_partner(10, 'Legacy Partner 10');

-- If you have multiple orphaned IDs, run this for each one:
-- SELECT create_placeholder_partner(11, 'Legacy Partner 11');
-- SELECT create_placeholder_partner(12, 'Legacy Partner 12');
-- etc.

-- Step 5: Verify the placeholder partners were created
SELECT 'Created placeholder partners:' as info;
SELECT id, name, company_name, email 
FROM public.sys_partners 
WHERE email LIKE 'legacy%@example.com'
ORDER BY id;

-- Step 6: Now you can safely run the foreign key updates
-- Drop existing foreign key constraints
ALTER TABLE public.sale_order DROP CONSTRAINT IF EXISTS sale_order_partner_id_fkey;
ALTER TABLE public.sale_order DROP CONSTRAINT IF EXISTS sale_order_partner_invoice_id_fkey;
ALTER TABLE public.sale_order DROP CONSTRAINT IF EXISTS sale_order_partner_shipping_id_fkey;
ALTER TABLE public.sale_order DROP CONSTRAINT IF EXISTS sale_order_user_id_fkey;
ALTER TABLE public.sale_order DROP CONSTRAINT IF EXISTS sale_order_create_uid_fkey;
ALTER TABLE public.sale_order DROP CONSTRAINT IF EXISTS sale_order_write_uid_fkey;

-- Add new foreign key constraints pointing to sys_partners and sys_users
ALTER TABLE public.sale_order ADD CONSTRAINT sale_order_partner_id_fkey 
    FOREIGN KEY (partner_id) REFERENCES public.sys_partners(id) ON DELETE RESTRICT;

ALTER TABLE public.sale_order ADD CONSTRAINT sale_order_partner_invoice_id_fkey 
    FOREIGN KEY (partner_invoice_id) REFERENCES public.sys_partners(id) ON DELETE RESTRICT;

ALTER TABLE public.sale_order ADD CONSTRAINT sale_order_partner_shipping_id_fkey 
    FOREIGN KEY (partner_shipping_id) REFERENCES public.sys_partners(id) ON DELETE RESTRICT;

ALTER TABLE public.sale_order ADD CONSTRAINT sale_order_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES public.sys_users(id) ON DELETE SET NULL;

ALTER TABLE public.sale_order ADD CONSTRAINT sale_order_create_uid_fkey 
    FOREIGN KEY (create_uid) REFERENCES public.sys_users(id) ON DELETE SET NULL;

ALTER TABLE public.sale_order ADD CONSTRAINT sale_order_write_uid_fkey 
    FOREIGN KEY (write_uid) REFERENCES public.sys_users(id) ON DELETE SET NULL;

-- Update indexes
DROP INDEX IF EXISTS sale_order_partner_id_index;
DROP INDEX IF EXISTS sale_order_user_id_index;

CREATE INDEX sale_order_partner_id_index ON public.sale_order USING btree (partner_id);
CREATE INDEX sale_order_user_id_index ON public.sale_order USING btree (user_id);

-- Step 7: Verify the changes
SELECT 'Final foreign key constraints:' as info;
SELECT conname, confrelid::regclass 
FROM pg_constraint 
WHERE conrelid = 'public.sale_order'::regclass;

-- Step 8: Clean up the function
DROP FUNCTION IF EXISTS create_placeholder_partner(INT, TEXT); 