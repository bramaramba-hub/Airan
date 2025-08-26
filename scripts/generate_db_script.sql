-- Generate table creation scripts
SELECT format(
    'CREATE TABLE %I.%I (
%s
);

%s
',
    table_schema,
    table_name,
    string_agg(
        '    ' || column_name || ' ' || data_type ||
        CASE WHEN character_maximum_length IS NOT NULL 
            THEN '(' || character_maximum_length || ')'
            ELSE ''
        END ||
        CASE WHEN is_nullable = 'NO' 
            THEN ' NOT NULL'
            ELSE ''
        END ||
        CASE WHEN column_default IS NOT NULL 
            THEN ' DEFAULT ' || column_default
            ELSE ''
        END,
        E',\n' ORDER BY ordinal_position
    ),
    COALESCE(
        (
            SELECT string_agg(
                format(
                    'ALTER TABLE %I.%I ADD CONSTRAINT %I %s;',
                    c.table_schema,
                    c.table_name,
                    conname,
                    pg_get_constraintdef(oid)
                ),
                E'\n'
            )
            FROM pg_constraint
            WHERE conrelid = format('%I.%I', c.table_schema, c.table_name)::regclass
            AND contype IN ('p', 'f', 'u')
        ),
        ''
    )
) as create_script
FROM information_schema.columns c
WHERE table_schema = 'public'
AND table_name LIKE 'sys_%'
GROUP BY table_schema, table_name
ORDER BY table_name;

\echo '\n-- Data export\n'

-- Export sys_tenants
\echo '\n-- Data for sys_tenants\n'
SELECT format(
    'INSERT INTO sys_tenants (id, name, code, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (%s, %L, %L, %L, %L, %s, %L, %s);',
    id,
    name,
    code,
    is_active,
    create_date,
    COALESCE(created_by::text, 'NULL'),
    last_update_date,
    COALESCE(last_updated_by::text, 'NULL')
)
FROM sys_tenants
WHERE is_active = true;

-- Export sys_users
\echo '\n-- Data for sys_users\n'
SELECT format(
    'INSERT INTO sys_users (id, username, email, password_hash, first_name, last_name, tenant_id, is_active, create_date, created_by, last_update_date, last_updated_by, preferred_language) VALUES (%s, %L, %L, %L, %L, %L, %s, %L, %L, %s, %L, %s, %L);',
    id,
    username,
    email,
    password_hash,
    first_name,
    last_name,
    COALESCE(tenant_id::text, 'NULL'),
    is_active,
    create_date,
    COALESCE(created_by::text, 'NULL'),
    last_update_date,
    COALESCE(last_updated_by::text, 'NULL'),
    preferred_language
)
FROM sys_users
WHERE is_active = true;

-- Export sys_roles
\echo '\n-- Data for sys_roles\n'
SELECT format(
    'INSERT INTO sys_roles (id, name, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (%s, %L, %L, %L, %L, %s, %L, %s);',
    id,
    name,
    description,
    is_active,
    create_date,
    COALESCE(created_by::text, 'NULL'),
    last_update_date,
    COALESCE(last_updated_by::text, 'NULL')
)
FROM sys_roles
WHERE is_active = true;

-- Export sys_user_roles
\echo '\n-- Data for sys_user_roles\n'
SELECT format(
    'INSERT INTO sys_user_roles (id, user_id, role_id, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (%s, %s, %s, %L, %L, %s, %L, %s);',
    id,
    user_id,
    role_id,
    is_active,
    create_date,
    COALESCE(created_by::text, 'NULL'),
    last_update_date,
    COALESCE(last_updated_by::text, 'NULL')
)
FROM sys_user_roles
WHERE is_active = true;

-- Export sys_modules
\echo '\n-- Data for sys_modules\n'
SELECT format(
    'INSERT INTO sys_modules (id, name, code, description, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (%s, %L, %L, %L, %L, %L, %s, %L, %s);',
    id,
    name,
    code,
    description,
    is_active,
    create_date,
    COALESCE(created_by::text, 'NULL'),
    last_update_date,
    COALESCE(last_updated_by::text, 'NULL')
)
FROM sys_modules
WHERE is_active = true;

-- Export sys_menu_items
\echo '\n-- Data for sys_menu_items\n'
SELECT format(
    'INSERT INTO sys_menu_items (id, code, module_id, parent_code, title, route, icon, sort_order, file_path, parent_menu_flag, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (%s, %L, %s, %L, %L, %L, %L, %s, %L, %L, %L, %L, %L, %s, %s);',
    id,
    code,
    COALESCE(module_id::text, 'NULL'),
    COALESCE(parent_code, 'NULL'),
    title,
    COALESCE(route, 'NULL'),
    COALESCE(icon, 'NULL'),
    COALESCE(sort_order::text, '0'),
    COALESCE(file_path, 'NULL'),
    COALESCE(parent_menu_flag::text, 'false'),
    is_active,
    create_date,
    last_update_date,
    COALESCE(created_by::text, 'NULL'),
    COALESCE(last_updated_by::text, 'NULL')
)
FROM sys_menu_items
WHERE is_active = true;

-- Export sys_role_permissions
\echo '\n-- Data for sys_role_permissions\n'
SELECT format(
    'INSERT INTO sys_role_permissions (id, role_id, menu_id, can_view, can_create, can_edit, can_delete, is_active, create_date, created_by, last_update_date, last_updated_by) VALUES (%s, %s, %s, %L, %L, %L, %L, %L, %L, %s, %L, %s);',
    id,
    role_id,
    menu_id,
    can_view,
    can_create,
    can_edit,
    can_delete,
    is_active,
    create_date,
    COALESCE(created_by::text, 'NULL'),
    last_update_date,
    COALESCE(last_updated_by::text, 'NULL')
)
FROM sys_role_permissions
WHERE is_active = true;

-- Export sys_tenant_access
\echo '\n-- Data for sys_tenant_access\n'
SELECT format(
    'INSERT INTO sys_tenant_access (id, tenant_id, module_id, active_licenses, is_active, created_at, created_by, last_updated_at, last_updated_by, expires_at, used_licenses, unused_licenses) VALUES (%s, %s, %s, %s, %L, %L, %s, %L, %s, %L, %s, %s);',
    id,
    tenant_id,
    module_id,
    COALESCE(active_licenses::text, '0'),
    is_active,
    created_at,
    COALESCE(created_by::text, 'NULL'),
    last_updated_at,
    COALESCE(last_updated_by::text, 'NULL'),
    COALESCE(expires_at::text, 'NULL'),
    COALESCE(used_licenses::text, '0'),
    COALESCE(unused_licenses::text, '0')
)
FROM sys_tenant_access
WHERE is_active = true;

-- Export sys_subscriptions
\echo '\n-- Data for sys_subscriptions\n'
SELECT format(
    'INSERT INTO sys_subscriptions (id, tenant_id, plan_type, features, start_date, expires_at, is_active, create_date, last_update_date, created_by, last_updated_by) VALUES (%s, %s, %L, %L, %L, %L, %L, %L, %L, %s, %s);',
    id,
    tenant_id,
    plan_type,
    COALESCE(features::text, 'NULL'),
    start_date,
    COALESCE(expires_at::text, 'NULL'),
    is_active,
    create_date,
    last_update_date,
    COALESCE(created_by::text, 'NULL'),
    COALESCE(last_updated_by::text, 'NULL')
)
FROM sys_subscriptions
WHERE is_active = true; 