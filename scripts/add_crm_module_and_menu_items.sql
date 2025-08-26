-- Add CRM Module and Menu Items
-- This script adds the missing CRM module and menu items to fix the 403 Forbidden error

-- 1. Add CRM Module
INSERT INTO sys_modules (id, name, code, description, is_active, create_date, created_by, last_update_date, last_updated_by) 
VALUES (11, 'Customer Relationship Management', 'crm', 'CRM module for managing customers, leads, opportunities, and sales pipeline', 't', NOW(), 1, NOW(), 1)
ON CONFLICT (code) DO NOTHING;

-- 2. Add CRM Menu Items
-- Partners/Customers menu item
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, api_endpoint, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) 
VALUES (11, 'crm_partners', 11, 'NULL', 'Partners', '/crm/partners', 'partners', 'users', 1, '@crm/components/common/PartnerList.jsx', 'false', 't', NOW(), NOW(), 1, 1)
ON CONFLICT (code) DO NOTHING;

-- Leads menu item
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, api_endpoint, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) 
VALUES (12, 'crm_leads', 11, 'NULL', 'Leads', '/crm/leads', 'leads', 'user-plus', 2, '@crm/components/common/LeadList.jsx', 'false', 't', NOW(), NOW(), 1, 1)
ON CONFLICT (code) DO NOTHING;

-- Pipeline menu item
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, api_endpoint, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) 
VALUES (13, 'crm_pipeline', 11, 'NULL', 'Pipeline', '/crm/pipeline', 'leads', 'trending-up', 3, '@crm/components/common/Pipeline.jsx', 'false', 't', NOW(), NOW(), 1, 1)
ON CONFLICT (code) DO NOTHING;

-- Sales Orders menu item
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, api_endpoint, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) 
VALUES (14, 'crm_sale_orders', 11, 'NULL', 'Sales Orders', '/crm/sale-orders', 'sale_orders', 'shopping-cart', 4, '@crm/components/common/SaleOrderList.jsx', 'false', 't', NOW(), NOW(), 1, 1)
ON CONFLICT (code) DO NOTHING;

-- Teams menu item
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, api_endpoint, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) 
VALUES (15, 'crm_teams', 11, 'NULL', 'Teams', '/crm/teams', 'teams', 'users', 5, '@crm/components/common/TeamList.jsx', 'false', 't', NOW(), NOW(), 1, 1)
ON CONFLICT (code) DO NOTHING;

-- 3. Add User Role for CRM Module (for admin user)
INSERT INTO sys_user_roles (id, user_id, role_id, module_id, is_active, create_date, created_by, last_update_date, last_updated_by) 
VALUES (18, 1, 1, 11, 't', NOW(), 1, NOW(), 1)
ON CONFLICT (id) DO NOTHING;

-- 4. Add Role Permissions for CRM Menu Items
-- Partners permissions
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) 
VALUES (11, 1, 11, 't', 't', 't', 't', 't', NOW(), 1, NOW(), 1)
ON CONFLICT (id) DO NOTHING;

-- Leads permissions
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) 
VALUES (12, 1, 12, 't', 't', 't', 't', 't', NOW(), 1, NOW(), 1)
ON CONFLICT (id) DO NOTHING;

-- Pipeline permissions
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) 
VALUES (13, 1, 13, 't', 't', 't', 't', 't', NOW(), 1, NOW(), 1)
ON CONFLICT (id) DO NOTHING;

-- Sales Orders permissions
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) 
VALUES (14, 1, 14, 't', 't', 't', 't', 't', NOW(), 1, NOW(), 1)
ON CONFLICT (id) DO NOTHING;

-- Teams permissions
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) 
VALUES (15, 1, 15, 't', 't', 't', 't', 't', NOW(), 1, NOW(), 1)
ON CONFLICT (id) DO NOTHING;

-- 5. Add Tenant Access for CRM Module
INSERT INTO sys_tenant_access (id, tenant_id, module_id, active_licenses, is_active, created_at, created_by, last_updated_at, last_updated_by, used_licenses, unused_licenses) 
VALUES (2, 1, 11, 10, 't', NOW(), 1, NOW(), 1, 0, 10)
ON CONFLICT (id) DO NOTHING;

-- Verify the changes
SELECT 'CRM Module' as item, id, name, code FROM sys_modules WHERE code = 'crm';
SELECT 'CRM Menu Items' as item, id, code, title, api_endpoint FROM sys_menu_items WHERE module_id = 11;
SELECT 'CRM User Roles' as item, id, user_id, role_id, module_id FROM sys_user_roles WHERE module_id = 11;
SELECT 'CRM Role Permissions' as item, id, role_id, menu_id FROM sys_role_permissions WHERE menu_id IN (11, 12, 13, 14, 15);
SELECT 'CRM Tenant Access' as item, id, tenant_id, module_id FROM sys_tenant_access WHERE module_id = 11; 