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
    console.log('🔍 DEBUG: loadComponent called with filePath:', filePath);
    console.log('🔍 DEBUG: Available modules count:', Object.keys(modules).length);
    console.log('🔍 DEBUG: First few available modules:', Object.keys(modules).slice(0, 5));
    
    try {
        // filePath is expected to be like '@admin/components/common/UserForm.jsx'
        const alias = filePath.split('/')[0]; // e.g., @admin
        const componentPath = filePath.replace(alias, ''); // e.g., /components/common/UserForm.jsx
        
        console.log('🔍 DEBUG: Alias:', alias);
        console.log('🔍 DEBUG: Component path:', componentPath);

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
        
        console.log('🔍 DEBUG: Full path resolved to:', fullPath);
        console.log('🔍 DEBUG: Available modules:', Object.keys(modules));
        
        // Check if the module exists
        if (!modules[fullPath]) {
            console.error(`Module not found: ${fullPath}`);
            console.error(`Available modules:`, Object.keys(modules));
            return null;
        }
        
        console.log('🔍 DEBUG: Module found, creating lazy component');
        return lazy(() => {
            try {
                return modules[fullPath]().catch(error => {
                    console.error(`Error loading component ${fullPath}:`, error);
                    throw error;
                });
            } catch (error) {
                console.error(`Error in lazy loading for ${fullPath}:`, error);
                throw error;
            }
        });
    } catch (error) {
        console.error(`Error in loadComponent for ${filePath}:`, error);
        return null;
    }
}; 