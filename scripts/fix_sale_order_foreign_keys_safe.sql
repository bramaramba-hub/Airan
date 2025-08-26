-- Safe approach to update sale_order foreign key references
-- This script handles the case where data might not be migrated yet

-- Step 1: First, let's check what we're dealing with
-- Run these queries first to understand the data situation:

-- Check what partner_id values exist in sale_order
SELECT 'sale_order partner_ids' as table_name, partner_id, COUNT(*) as count 
FROM public.sale_order 
WHERE partner_id IS NOT NULL 
GROUP BY partner_id 
ORDER BY partner_id;

-- Check what IDs exist in sys_partners
SELECT 'sys_partners' as table_name, id, name 
FROM public.sys_partners 
ORDER BY id;

-- Check what IDs exist in res_partner (if it still exists)
SELECT 'res_partner' as table_name, id, name 
FROM public.res_partner 
ORDER BY id;

-- Step 2: Find orphaned records (sale_order records with partner_id that don't exist in sys_partners)
SELECT so.id as sale_order_id, so.partner_id, so.name as sale_order_name
FROM public.sale_order so
LEFT JOIN public.sys_partners sp ON so.partner_id = sp.id
WHERE so.partner_id IS NOT NULL AND sp.id IS NULL
ORDER BY so.partner_id;

-- Step 3: If you have orphaned records, you have two options:

-- OPTION A: Set orphaned partner_id to NULL (if you want to keep the sale_order records)
-- UPDATE public.sale_order 
-- SET partner_id = NULL 
-- WHERE partner_id IN (
--     SELECT so.partner_id 
--     FROM public.sale_order so
--     LEFT JOIN public.sys_partners sp ON so.partner_id = sp.id
--     WHERE so.partner_id IS NOT NULL AND sp.id IS NULL
-- );

-- OPTION B: Delete orphaned sale_order records (if you don't need them)
-- DELETE FROM public.sale_order 
-- WHERE partner_id IN (
--     SELECT so.partner_id 
--     FROM public.sale_order so
--     LEFT JOIN public.sys_partners sp ON so.partner_id = sp.id
--     WHERE so.partner_id IS NOT NULL AND sp.id IS NULL
-- );

-- Step 4: After handling orphaned records, then run the foreign key updates
-- (Only run this after you've handled the orphaned records above)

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

-- Step 5: Verify the changes
SELECT conname, confrelid::regclass 
FROM pg_constraint 
WHERE conrelid = 'public.sale_order'::regclass; 