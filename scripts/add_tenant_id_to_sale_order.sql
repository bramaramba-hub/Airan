-- Add tenant_id column to sale_order table for multi-tenancy
-- This script adds tenant_id to sale_order table to enable tenant-based filtering

-- Step 1: Add tenant_id column
ALTER TABLE public.sale_order
ADD COLUMN tenant_id INTEGER REFERENCES public.sys_tenants(id);

-- Step 2: Create index for better performance
CREATE INDEX sale_order_tenant_id_index ON public.sale_order(tenant_id);

-- Step 3: Update existing records to set tenant_id based on user_id
-- This assumes that users belong to tenants and we can derive tenant_id from user_id
UPDATE public.sale_order
SET tenant_id = (
    SELECT u.tenant_id
    FROM public.sys_users u
    WHERE u.id = sale_order.user_id
)
WHERE sale_order.tenant_id IS NULL
AND sale_order.user_id IS NOT NULL;

-- Step 4: For records without user_id, set to a default tenant (tenant_id = 1)
-- You may want to adjust this based on your business logic
UPDATE public.sale_order
SET tenant_id = 1
WHERE sale_order.tenant_id IS NULL;

-- Step 5: Verify the changes
SELECT 'Sale Order Tenant Distribution:' as info;
SELECT tenant_id, COUNT(*) as record_count
FROM public.sale_order
GROUP BY tenant_id
ORDER BY tenant_id;

-- Step 6: Show sample records with tenant_id
SELECT 'Sample Sale Orders with Tenant ID:' as info;
SELECT id, name, partner_id, user_id, tenant_id, state, amount_total
FROM public.sale_order
LIMIT 10; 