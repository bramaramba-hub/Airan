import { getUserMenu } from '../services/api';

// Cache for menu data - this will store the complete menu structure from login
let menuDataCache = null;

// Get menu data with caching - only called once at login
export const getMenuData = async () => {
  if (menuDataCache) {
    return menuDataCache;
  }

  try {
    const response = await getUserMenu();
    menuDataCache = response.data;
    return menuDataCache;
  } catch (error) {
    console.error('Error fetching menu data:', error);
    return null;
  }
};

// Find menu item by ID from cached menu structure
export const findMenuItem = (menuId) => {
  if (!menuDataCache) return null;

  // Helper function to search through menu tree
  const searchMenuTree = (items, id) => {
    for (const item of items) {
      if (item.id === id) {
        return item;
      }
      if (item.children) {
        const found = searchMenuTree(item.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  return searchMenuTree(menuDataCache, menuId);
};

// Find menu item by path/route from cached menu structure
export const findMenuItemByPath = (path) => {
  if (!menuDataCache) return null;

  // Helper function to search through menu tree
  const searchMenuTree = (items, targetPath) => {
    for (const item of items) {
      if (item.route === targetPath) {
        return item;
      }
      if (item.children) {
        const found = searchMenuTree(item.children, targetPath);
        if (found) return found;
      }
    }
    return null;
  };

  return searchMenuTree(menuDataCache, path);
};

// Store menu data in session storage
export const storeMenuData = (menuId) => {
  const menuItem = findMenuItem(menuId);
  if (menuItem) {
    const menuData = {
      id: menuId,
      title: menuItem.title,
      route: menuItem.route
    };
    sessionStorage.setItem('menuData', JSON.stringify(menuData));
    return true;
  }
  return false;
};

// Clear menu cache (call this on logout)
export const clearMenuCache = () => {
  menuDataCache = null;
}; 