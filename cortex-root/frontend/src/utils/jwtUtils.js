// Cache for decoded JWT
let decodedTokenCache = null;
let lastToken = null;

// Get decoded JWT payload with caching
export const getDecodedToken = () => {
  const token = localStorage.getItem('token');
  
  // Return cached decoded token if token hasn't changed
  if (token && token === lastToken && decodedTokenCache) {
    return decodedTokenCache;
  }

  // Reset cache if no token
  if (!token) {
    lastToken = null;
    decodedTokenCache = null;
    return null;
  }

  try {
    // Decode and cache new token
    const tokenParts = token.split('.');
    const payload = JSON.parse(atob(tokenParts[1]));
    lastToken = token;
    decodedTokenCache = payload;
    return payload;
  } catch (error) {
    console.error('Error decoding JWT:', error);
    return null;
  }
};

// Get menu permissions for specific menu ID
export const getMenuPermissions = (menuId) => {
  const decoded = getDecodedToken();
  if (!decoded?.role_permissions) return null;

  // Search through all role permissions
  for (const rolePerms of Object.values(decoded.role_permissions)) {
    const menuPerm = rolePerms.find(p => p.menu_id === menuId);
    if (menuPerm) {
      return {
        permissions: menuPerm.permissions,
        api_endpoint: menuPerm.api_endpoint,
        file_path: menuPerm.file_path
      };
    }
  }
  return null;
};

// Clear JWT cache (call this on logout)
export const clearJWTCache = () => {
  decodedTokenCache = null;
  lastToken = null;
}; 