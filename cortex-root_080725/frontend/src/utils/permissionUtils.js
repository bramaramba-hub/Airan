// Permission values - using individual bits
export const PERMISSION = {
  VIEW: 1,    // Binary: 0001
  CREATE: 2,  // Binary: 0010
  UPDATE: 4,  // Binary: 0100
  DELETE: 8   // Binary: 1000
};

// Get current menu ID from session context
const getCurrentMenuId = () => {
  try {
    // Get menu data from session storage
    const menuData = sessionStorage.getItem('menuData');
    if (!menuData) return null;
    
    const menu = JSON.parse(menuData);
    return menu.id;
  } catch (error) {
    console.error('Error getting current menu ID:', error);
    return null;
  }
};

// Get permission value for the current menu
export const getPermissionValue = () => {
  try {
    // Get the current menu ID
    const menuId = getCurrentMenuId();
    if (!menuId) return 0;

    // Get the token from localStorage
    const token = localStorage.getItem('token');
    if (!token) return 0;

    // Decode the JWT token
    const tokenParts = token.split('.');
    const payload = JSON.parse(atob(tokenParts[1]));
    
    // Get role_permissions from the token
    const rolePermissions = payload.role_permissions || {};
    
    // Find permissions for the current menu
    for (const rolePerms of Object.values(rolePermissions)) {
      const menuPerm = rolePerms.find(p => p.menu_id === menuId);
      if (menuPerm) {
        console.log('Found permission value:', menuPerm.permissions);
        return Number(menuPerm.permissions);
      }
    }
    return 0;
  } catch (error) {
    console.error('Error getting permission value:', error);
    return 0;
  }
};

// Permission check functions
export const hasViewPermission = () => {
  const permValue = getPermissionValue();
  console.log('View permission check:', { permValue, required: PERMISSION.VIEW });
  return (permValue & PERMISSION.VIEW) === PERMISSION.VIEW;
};

export const hasCreatePermission = () => {
  const permValue = getPermissionValue();
  console.log('Create permission check:', { permValue, required: PERMISSION.CREATE });
  return (permValue & PERMISSION.CREATE) === PERMISSION.CREATE;
};

export const hasUpdatePermission = () => {
  const permValue = getPermissionValue();
  console.log('Update permission check:', { permValue, required: PERMISSION.UPDATE });
  return (permValue & PERMISSION.UPDATE) === PERMISSION.UPDATE;
};

export const hasDeletePermission = () => {
  const permValue = getPermissionValue();
  console.log('Delete permission check:', { permValue, required: PERMISSION.DELETE });
  return (permValue & PERMISSION.DELETE) === PERMISSION.DELETE;
};

// Utility to check any specific permission value
export const hasPermission = (requiredPermission) => {
  const permValue = getPermissionValue();
  return permValue >= requiredPermission;
}; 