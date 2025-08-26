import { lazy } from 'react';

// Dynamically import all .jsx files in common folders under modules
const modules = import.meta.glob([
  '/modules/admin/src/components/**/*.jsx',
  '/modules/crm/src/components/**/*.jsx',
  '/modules/email_marketing/src/components/**/*.jsx',
  '/modules/masters/src/components/**/*.jsx',
  '/shared/emailTemplate/src/components/**/*.jsx',
]);

export const loadComponent = (filePath) => {
    // filePath is expected to be like '@admin/components/common/UserForm.jsx'
    const alias = filePath.split('/')[0]; // e.g., @admin
    const componentPath = filePath.replace(alias, ''); // e.g., /components/common/UserForm.jsx

    let fullPath = '';
    if (alias === '@admin') {
        fullPath = `/modules/admin/src${componentPath}`;
    } else if (alias === '@crm') {
        fullPath = `/modules/crm/src${componentPath}`;
    } else if (alias === '@email_marketing') {
        fullPath = `/modules/email_marketing/src${componentPath}`;
    } else if (alias === '@masters') {
        fullPath = `/modules/masters/src${componentPath}`;
	} else if (alias === '@emailTemplate') {
        fullPath = `/shared/emailTemplate/src${componentPath}`;	
    } else {
        console.error(`Unknown alias: ${alias}`);
        return null;
    }
    
    return lazy(() => modules[fullPath]());
}; 