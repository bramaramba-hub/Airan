-- Schema and data export generated on Thu Jun  5 10:47:59 UTC 2025
CREATE TABLE public.sys_menu_items (
id integer NOT NULL DEFAULT nextval('sys_menu_items_id_seq'::regclass),
code character varying(50) NOT NULL,
module_id integer,
parent_code character varying(50),
title character varying(255) NOT NULL,
route character varying(255),
icon character varying(100),
sort_order integer DEFAULT 0,
file_path character varying(255),
parent_menu_flag boolean DEFAULT false,
is_active boolean DEFAULT true,
create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
last_update_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
created_by integer,
last_updated_by integer
);
ALTER TABLE public.sys_menu_items ADD CONSTRAINT sys_menu_items_pkey PRIMARY KEY (id);
ALTER TABLE public.sys_menu_items ADD CONSTRAINT sys_menu_items_code_key UNIQUE (code);
ALTER TABLE public.sys_menu_items ADD CONSTRAINT sys_menu_items_module_id_fkey FOREIGN KEY (module_id) REFERENCES sys_modules(id);
CREATE TABLE public.sys_modules (
id integer NOT NULL DEFAULT nextval('sys_modules_id_seq'::regclass),
name character varying(255) NOT NULL,
code character varying(50) NOT NULL,
description text,
is_active boolean DEFAULT true,
create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
created_by integer,
last_update_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
last_updated_by integer
);
ALTER TABLE public.sys_modules ADD CONSTRAINT sys_modules_pkey PRIMARY KEY (id);
ALTER TABLE public.sys_modules ADD CONSTRAINT sys_modules_code_key UNIQUE (code);
CREATE TABLE public.sys_role_permissions (
id integer NOT NULL DEFAULT nextval('sys_role_permissions_id_seq'::regclass),
role_id integer,
menu_id integer,
can_view boolean DEFAULT false,
can_create boolean DEFAULT false,
can_edit boolean DEFAULT false,
can_delete boolean DEFAULT false,
is_active boolean DEFAULT true,
create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
last_update_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
created_by integer,
last_updated_by integer
);
ALTER TABLE public.sys_role_permissions ADD CONSTRAINT sys_role_permissions_pkey PRIMARY KEY (id);
ALTER TABLE public.sys_role_permissions ADD CONSTRAINT sys_role_permissions_role_id_fkey FOREIGN KEY (role_id) REFERENCES sys_roles(id);
ALTER TABLE public.sys_role_permissions ADD CONSTRAINT sys_role_permissions_menu_id_fkey FOREIGN KEY (menu_id) REFERENCES sys_menu_items(id);
CREATE TABLE public.sys_roles (
id integer NOT NULL DEFAULT nextval('sys_roles_id_seq'::regclass),
name character varying(255) NOT NULL,
code character varying(50) NOT NULL,
tenant_id integer,
is_active boolean DEFAULT true,
create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
created_by integer,
last_update_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
last_updated_by integer,
description character varying(255),
module_id integer
);
ALTER TABLE public.sys_roles ADD CONSTRAINT sys_roles_pkey PRIMARY KEY (id);
ALTER TABLE public.sys_roles ADD CONSTRAINT sys_roles_code_tenant_id_key UNIQUE (code, tenant_id);
ALTER TABLE public.sys_roles ADD CONSTRAINT sys_roles_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES sys_tenants(id);
ALTER TABLE public.sys_roles ADD CONSTRAINT sys_roles_module_id_fkey FOREIGN KEY (module_id) REFERENCES sys_modules(id);
CREATE TABLE public.sys_subscriptions (
id integer NOT NULL DEFAULT nextval('sys_subscriptions_id_seq'::regclass),
tenant_id integer,
plan_type character varying(50) NOT NULL,
features jsonb,
start_date timestamp without time zone,
expires_at timestamp without time zone,
is_active boolean DEFAULT true,
create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
last_update_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
created_by integer,
last_updated_by integer
);
ALTER TABLE public.sys_subscriptions ADD CONSTRAINT sys_subscriptions_pkey PRIMARY KEY (id);
ALTER TABLE public.sys_subscriptions ADD CONSTRAINT sys_subscriptions_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES sys_tenants(id);
CREATE TABLE public.sys_tenant_access (
id integer NOT NULL DEFAULT nextval('sys_tenant_access_id_seq'::regclass),
tenant_id integer,
module_id integer,
active_licenses integer DEFAULT 0,
is_active boolean DEFAULT true,
created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
created_by integer,
last_updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
last_updated_by integer,
expires_at timestamp without time zone,
used_licenses integer DEFAULT 0,
unused_licenses integer DEFAULT 0
);
ALTER TABLE public.sys_tenant_access ADD CONSTRAINT sys_tenant_access_pkey PRIMARY KEY (id);
ALTER TABLE public.sys_tenant_access ADD CONSTRAINT sys_tenant_access_tenant_id_module_id_key UNIQUE (tenant_id, module_id);
ALTER TABLE public.sys_tenant_access ADD CONSTRAINT sys_tenant_access_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES sys_tenants(id);
ALTER TABLE public.sys_tenant_access ADD CONSTRAINT sys_tenant_access_module_id_fkey FOREIGN KEY (module_id) REFERENCES sys_modules(id);
CREATE TABLE public.sys_tenants (
id integer NOT NULL DEFAULT nextval('sys_tenants_id_seq'::regclass),
name character varying(255) NOT NULL,
code character varying(50) NOT NULL,
is_active boolean DEFAULT true,
create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
created_by integer,
last_update_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
last_updated_by integer,
database_name character varying(100) NOT NULL DEFAULT 'cortex_admin'::character varying,
subscription_type character varying(50),
color_dark character varying(7) DEFAULT '#00401F'::character varying,
color_light character varying(7) DEFAULT '#F5FAF5'::character varying,
login_screen_background_file character varying(255),
icon_file character varying(255)
);
ALTER TABLE public.sys_tenants ADD CONSTRAINT sys_tenants_pkey PRIMARY KEY (id);
ALTER TABLE public.sys_tenants ADD CONSTRAINT sys_tenants_code_key UNIQUE (code);
CREATE TABLE public.sys_user_roles (
id integer NOT NULL DEFAULT nextval('sys_user_roles_id_seq'::regclass),
user_id integer,
role_id integer,
is_active boolean DEFAULT true,
create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
created_by integer,
last_update_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
last_updated_by integer,
module_id integer
);
ALTER TABLE public.sys_user_roles ADD CONSTRAINT sys_user_roles_pkey PRIMARY KEY (id);
ALTER TABLE public.sys_user_roles ADD CONSTRAINT sys_user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES sys_users(id);
ALTER TABLE public.sys_user_roles ADD CONSTRAINT sys_user_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES sys_roles(id);
ALTER TABLE public.sys_user_roles ADD CONSTRAINT sys_user_roles_module_id_fkey FOREIGN KEY (module_id) REFERENCES sys_modules(id);
ALTER TABLE public.sys_user_roles ADD CONSTRAINT sys_user_roles_user_id_role_id_module_id_key UNIQUE (user_id, role_id, module_id);
CREATE TABLE public.sys_users (
id integer NOT NULL DEFAULT nextval('sys_users_id_seq'::regclass),
username character varying(50) NOT NULL,
email character varying(255) NOT NULL,
password_hash character varying(255) NOT NULL,
first_name character varying(100),
last_name character varying(100),
tenant_id integer,
is_active boolean DEFAULT true,
create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
created_by integer,
last_update_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
last_updated_by integer,
preferred_language character varying(10) DEFAULT 'en'::character varying
);
ALTER TABLE public.sys_users ADD CONSTRAINT sys_users_pkey PRIMARY KEY (id);
ALTER TABLE public.sys_users ADD CONSTRAINT sys_users_username_key UNIQUE (username);
ALTER TABLE public.sys_users ADD CONSTRAINT sys_users_email_key UNIQUE (email);
ALTER TABLE public.sys_users ADD CONSTRAINT sys_users_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES sys_tenants(id);
-- Data export
-- Data for sys_tenants
INSERT INTO sys_tenants (id, name, code, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (1, 'System Administrator', 'SYS_ADMIN', 't', '2025-06-05 01:14:58.699635', 1, '2025-06-05 01:14:58.699635', 1);
-- Data for sys_users
INSERT INTO sys_users (id, username, email, password_hash, first_name, last_name, tenant_id, is_active, create_date, created_by, last_update_date, last_updated_by, preferred_language) VALUES (1, 'admin', 'admin@cortex-erp.com', '$2b$12$Q0R4r9Jd93N7c5eue2Wq5.nnw6vq/gOVEG93z9ocAz46JqBavFEcW', 'System', 'Administrator', 1, 't', '2025-06-05 01:15:00.600057', 1, '2025-06-05 01:15:00.600057', 1, 'en');
-- Data for sys_roles
INSERT INTO sys_roles (id, name, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (1, 'System Administrator', 'System administrator with full access to all modules', 't', '2025-06-05 01:15:05.258965', 1, '2025-06-05 01:15:05.258965', 1);
-- Data for sys_user_roles
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (1, 1, 1, 't', '2025-06-05 01:15:09.519139', 1, '2025-06-05 01:15:09.519139', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (3, 1, 1, 't', '2025-06-05 07:18:10.201925', 1, '2025-06-05 07:18:10.201925', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (4, 1, 1, 't', '2025-06-05 07:18:10.201925', 1, '2025-06-05 07:18:10.201925', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (5, 1, 1, 't', '2025-06-05 07:18:10.201925', 1, '2025-06-05 07:18:10.201925', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (6, 1, , 't', '2025-06-05 09:04:20.651276', 1, '2025-06-05 09:04:20.651276', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (7, 1, , 't', '2025-06-05 09:04:20.651276', 1, '2025-06-05 09:04:20.651276', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (8, 1, , 't', '2025-06-05 09:04:20.651276', 1, '2025-06-05 09:04:20.651276', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (9, 1, , 't', '2025-06-05 09:04:20.651276', 1, '2025-06-05 09:04:20.651276', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (10, 1, , 't', '2025-06-05 09:04:20.651276', 1, '2025-06-05 09:04:20.651276', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (11, 1, , 't', '2025-06-05 09:04:20.651276', 1, '2025-06-05 09:04:20.651276', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (12, 1, 1, 't', '2025-06-05 09:28:29.363245', 1, '2025-06-05 09:28:29.363245', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (13, 1, 1, 't', '2025-06-05 09:28:29.363245', 1, '2025-06-05 09:28:29.363245', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (14, 1, 1, 't', '2025-06-05 09:28:29.363245', 1, '2025-06-05 09:28:29.363245', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (15, 1, 1, 't', '2025-06-05 09:28:29.363245', 1, '2025-06-05 09:28:29.363245', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (16, 1, 1, 't', '2025-06-05 09:28:29.363245', 1, '2025-06-05 09:28:29.363245', 1);
INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (17, 1, 1, 't', '2025-06-05 09:28:29.363245', 1, '2025-06-05 09:28:29.363245', 1);
-- Data for sys_modules
INSERT INTO sys_modules (id, name, code, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (1, 'System Administration', 'admin', 'System administration and configuration module', 't', '2025-06-05 01:15:03.799286', 1, '2025-06-05 01:15:03.799286', 1);
INSERT INTO sys_modules (id, name, code, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (2, 'Tenant Management', 'tenants', 'Tenant management and configuration', 't', '2025-06-05 07:17:13.949259', 1, '2025-06-05 07:17:13.949259', 1);
INSERT INTO sys_modules (id, name, code, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (3, 'Module Management', 'modules', 'Module management and configuration', 't', '2025-06-05 07:17:13.949259', 1, '2025-06-05 07:17:13.949259', 1);
INSERT INTO sys_modules (id, name, code, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (4, 'Subscription Management', 'subscriptions', 'Subscription management and billing', 't', '2025-06-05 07:17:13.949259', 1, '2025-06-05 07:17:13.949259', 1);
INSERT INTO sys_modules (id, name, code, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (5, 'Users', 'users', 'User Management Module', 't', '2025-06-05 14:28:48.523676', NULL, '2025-06-05 14:28:48.523676', NULL);
INSERT INTO sys_modules (id, name, code, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (6, 'Tenant Access', 'tenant_access', 'Tenant Access Management', 't', '2025-06-05 14:28:48.523676', NULL, '2025-06-05 14:28:48.523676', NULL);
INSERT INTO sys_modules (id, name, code, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (8, 'User Roles', 'user_roles', 'User Role Management', 't', '2025-06-05 14:28:48.523676', NULL, '2025-06-05 14:28:48.523676', NULL);
INSERT INTO sys_modules (id, name, code, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (9, 'Roles', 'roles', 'Role Management', 't', '2025-06-05 14:28:48.523676', NULL, '2025-06-05 14:28:48.523676', NULL);
INSERT INTO sys_modules (id, name, code, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (10, 'Role Permissions', 'role_permissions', 'Role Permission Management', 't', '2025-06-05 14:28:48.523676', NULL, '2025-06-05 14:28:48.523676', NULL);
-- Data for sys_menu_items
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (1, 'admin_dashboard', 1, 'NULL', 'Dashboard', '/dashboard', 'dashboard', 1, 'common/Dashboard.jsx', 'false', 't', '2025-06-05 09:33:26.7404', '2025-06-05 09:33:26.7404', NULL, NULL);
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (3, 'user_management', 5, 'NULL', 'User Management', '/users', 'users', 3, 'common/UserForm.jsx', 'false', 't', '2025-06-05 09:33:26.7404', '2025-06-05 09:33:26.7404', NULL, NULL);
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (5, 'role_management', 9, 'NULL', 'Role Management', '/roles', 'shield', 5, 'common/RoleForm.jsx', 'false', 't', '2025-06-05 09:33:26.7404', '2025-06-05 09:33:26.7404', NULL, NULL);
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (6, 'menu_management', 7, 'NULL', 'Menu Management', '/menu-items', 'menu', 6, 'common/MenuItemForm.jsx', 'false', 't', '2025-06-05 09:33:26.7404', '2025-06-05 09:33:26.7404', NULL, NULL);
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (7, 'user_role_management', 8, 'NULL', 'User Role Assignment', '/user-roles', 'user-check', 7, 'common/UserRoleForm.jsx', 'false', 't', '2025-06-05 09:33:26.7404', '2025-06-05 09:33:26.7404', NULL, NULL);
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (8, 'role_permission_management', 10, 'NULL', 'Role Permissions', '/role-permissions', 'lock', 8, 'common/RolePermissionForm.jsx', 'false', 't', '2025-06-05 09:33:26.7404', '2025-06-05 09:33:26.7404', NULL, NULL);
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (9, 'subscription_management', 4, 'NULL', 'Subscription Management', '/subscriptions', 'credit-card', 9, 'common/SubscriptionForm.jsx', 'false', 't', '2025-06-05 09:33:26.7404', '2025-06-05 09:33:26.7404', NULL, NULL);
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (10, 'tenant_access_management', 6, 'NULL', 'Tenant Access Control', '/tenant-access', 'key', 10, 'common/TenantAccessForm.jsx', 'false', 't', '2025-06-05 09:33:26.7404', '2025-06-05 09:33:26.7404', NULL, NULL);
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (2, 'tenant_management', 2, 'NULL', 'Tenant Management', '/tenants', 'building', 2, 'common/TenantForm.jsx', 'false', 't', '2025-06-05 09:33:26.7404', '2025-06-05 09:33:26.7404', NULL, NULL);
INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (4, 'module_management', 3, 'NULL', 'Module Management', '/modules', 'grid', 4, 'common/ModuleForm.jsx', 'false', 't', '2025-06-05 09:33:26.7404', '2025-06-05 09:33:26.7404', NULL, NULL);
-- Data for sys_role_permissions
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (1, 1, 1, 't', 't', 't', 't', 't', '2025-06-05 09:34:47.122032', NULL, '2025-06-05 09:34:47.122032', NULL);
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (2, 1, 2, 't', 't', 't', 't', 't', '2025-06-05 09:34:47.122032', NULL, '2025-06-05 09:34:47.122032', NULL);
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (3, 1, 3, 't', 't', 't', 't', 't', '2025-06-05 09:34:47.122032', NULL, '2025-06-05 09:34:47.122032', NULL);
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (4, 1, 4, 't', 't', 't', 't', 't', '2025-06-05 09:34:47.122032', NULL, '2025-06-05 09:34:47.122032', NULL);
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (5, 1, 5, 't', 't', 't', 't', 't', '2025-06-05 09:34:47.122032', NULL, '2025-06-05 09:34:47.122032', NULL);
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (6, 1, 6, 't', 't', 't', 't', 't', '2025-06-05 09:34:47.122032', NULL, '2025-06-05 09:34:47.122032', NULL);
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (7, 1, 7, 't', 't', 't', 't', 't', '2025-06-05 09:34:47.122032', NULL, '2025-06-05 09:34:47.122032', NULL);
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (8, 1, 8, 't', 't', 't', 't', 't', '2025-06-05 09:34:47.122032', NULL, '2025-06-05 09:34:47.122032', NULL);
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (9, 1, 9, 't', 't', 't', 't', 't', '2025-06-05 09:34:47.122032', NULL, '2025-06-05 09:34:47.122032', NULL);
INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (10, 1, 10, 't', 't', 't', 't', 't', '2025-06-05 09:34:47.122032', NULL, '2025-06-05 09:34:47.122032', NULL);
-- Data for sys_tenant_access
INSERT INTO sys_tenant_access (id, tenant_id, module_id, active_licenses, is_active, created_at, created_by, last_updated_at, last_updated_by, expires_at, used_licenses, unused_licenses) VALUES (1, 1, 1, 1, 't', '2025-06-05 01:15:07.482255', 1, '2025-06-05 01:15:07.482255', 1, 'NULL', 0, 0);
-- Data for sys_subscriptions
INSERT INTO sys_subscriptions (id, tenant_id, plan_type, features, start_date, expires_at, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (1, 1, 'enterprise', 'NULL', '2025-06-05 09:59:37.972892', '2026-06-05 09:59:37.972892', 't', '2025-06-05 09:59:37.972892', '2025-06-05 09:59:37.972892', 1, 1);
