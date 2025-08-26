import { useState, useEffect } from 'react'
import { Outlet, useNavigate, Link, useLocation } from 'react-router-dom'
import { Menu } from '@headlessui/react'
import { useTheme } from '@/contexts/ThemeContext'
import { config } from '@/config'
import { getMenuData, storeMenuData } from '@/utils/menuUtils'
import '@/styles/theme.css'
import * as LucideIcons from 'lucide-react'
import {
  LayoutDashboard,
  Building,
  Users,
  Grid,
  Shield,
  Menu as MenuIcon,
  UserCheck,
  Lock,
  CreditCard,
  Key,
  LogOut,
  ChevronDown,
  Settings,
  Building2,
  ChevronRight,
  CircleDot
} from 'lucide-react'

// Map of icon names to icon components
const iconMap = {
  'LayoutDashboard': LayoutDashboard,
  'Building': Building,
  'Users': Users,
  'Grid': Grid,
  'Shield': Shield,
  'Menu': MenuIcon,
  'UserCheck': UserCheck,
  'Lock': Lock,
  'CreditCard': CreditCard,
  'Key': Key,
  'Settings': Settings,
  'Building2': Building2,
  'DefaultIcon': CircleDot
}

function SidebarMenuItem({ item, isSidebarOpen, location, expandedMenus, toggleMenu, handleMenuClick, getIconComponent, level = 0 }) {
  const hasChildren = item.children && item.children.length > 0;
  return (
    <div key={item.id} className={level === 0 ? 'mb-2' : ''}>
      <div
        className={`flex items-center px-4 py-2 text-sm font-medium cursor-pointer select-none ${
          (hasChildren && item.children.some(child => location.pathname === child.route)) || location.pathname === item.route
            ? 'bg-theme-primary-light text-white'
            : 'hover:bg-theme-primary-light hover:text-white'
        }`}
        onClick={() => hasChildren ? toggleMenu(item.id) : handleMenuClick(item.id)}
        style={{ paddingLeft: `${level * 16 + 16}px` }}
      >
        {getIconComponent(item.icon)}
        {isSidebarOpen && (
          <>
            <span className="ml-3 truncate flex-grow">{item.title}</span>
            {hasChildren && (
              <ChevronRight
                className={`h-4 w-4 transition-transform duration-200 ${
                  expandedMenus[item.id] ? 'transform rotate-90' : ''
                }`}
              />
            )}
          </>
        )}
      </div>
      {hasChildren && isSidebarOpen && expandedMenus[item.id] && (
        <div className="overflow-hidden transition-all duration-200">
          {item.children.map(child => (
            <SidebarMenuItem
              key={child.id}
              item={child}
              isSidebarOpen={isSidebarOpen}
              location={location}
              expandedMenus={expandedMenus}
              toggleMenu={toggleMenu}
              handleMenuClick={handleMenuClick}
              getIconComponent={getIconComponent}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Add a recursive function to find a menu item by id in the menu tree
function findMenuItemById(items, id) {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.children) {
      const found = findMenuItemById(item.children, id);
      if (found) return found;
    }
  }
  return null;
}

function filterMenuTree(items, searchTerm) {
  if (!searchTerm) return items;
  const lower = searchTerm.toLowerCase();
  const filtered = [];
  for (const item of items) {
    let children = [];
    if (item.children) {
      children = filterMenuTree(item.children, searchTerm);
    }
    const isLeaf = !item.children || item.children.length === 0;
    const titleMatch = item.title && item.title.toLowerCase().includes(lower);
    // Only include this item if:
    // - it's a leaf and matches, or
    // - it has matching children
    if ((isLeaf && titleMatch) || (children && children.length > 0)) {
      filtered.push({ ...item, children });
    }
  }
  return filtered;
}

// Helper to find the breadcrumb path for the current route
function findBreadcrumbPath(items, pathname) {
  for (const item of items) {
    if (item.route === pathname) {
      return [item];
    }
    if (item.children) {
      const childPath = findBreadcrumbPath(item.children, pathname);
      if (childPath.length) {
        return [item, ...childPath];
      }
    }
  }
  return [];
}

// Helper to get all parent IDs that should be expanded for the filtered menu
function getExpandedParentIds(items) {
  let ids = [];
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      ids.push(item.id);
      ids = ids.concat(getExpandedParentIds(item.children));
    }
  }
  return ids;
}

function MainLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [expandedMenus, setExpandedMenus] = useState({})
  const [menuItems, setMenuItems] = useState([])
  const { darkColor, lightColor, isDarkMode } = useTheme()
  const token = localStorage.getItem('token')
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchMenu = async () => {
      // Don't fetch menu if we're not authenticated
      if (!token) {
        navigate('/login', { replace: true })
        return
      }

      try {
        const menuData = await getMenuData()
        console.log('Menu data received:', menuData)
        
        // Initialize expanded state for all parent menus
        const initialExpandedState = {}
        menuData.forEach(item => {
          if (item.children && item.children.length > 0) {
            initialExpandedState[item.id] = true
          }
        })
        setExpandedMenus(initialExpandedState)
        setMenuItems(menuData)
      } catch (error) {
        console.error('Error fetching menu:', error)
        // If we get a 401, redirect to login
        if (error.response?.status === 401) {
          navigate('/login', { replace: true })
        }
      }
    }

    fetchMenu()
  }, [location.pathname, navigate, token])

  useEffect(() => {
    if (searchTerm) {
      // Expand all parents in the filtered menu
      const filtered = filterMenuTree(menuItems, searchTerm);
      const expandedIds = getExpandedParentIds(filtered);
      const expandedState = {};
      expandedIds.forEach(id => { expandedState[id] = true; });
      setExpandedMenus(expandedState);
    } else {
      // Restore default expanded state
      const initialExpandedState = {};
      menuItems.forEach(item => {
        if (item.children && item.children.length > 0) {
          initialExpandedState[item.id] = true;
        }
      });
      setExpandedMenus(initialExpandedState);
    }
  }, [searchTerm, menuItems]);

  const toggleMenu = (menuId) => {
    setExpandedMenus(prev => ({
      ...prev,
      [menuId]: !prev[menuId]
    }))
  }

  const getUserData = () => {
    try {
      const userData = localStorage.getItem('user')
      return userData ? JSON.parse(userData) : {}
    } catch (error) {
      console.error('Error parsing user data:', error)
      return {}
    }
  }

  const getTenantData = () => {
    try {
      const tenantData = localStorage.getItem('tenant')
      return tenantData ? JSON.parse(tenantData) : {}
    } catch (error) {
      console.error('Error parsing tenant data:', error)
      return {}
    }
  }

  const user = getUserData()
  const tenant = getTenantData()

  const handleLogout = () => {
    localStorage.clear()
    navigate('/login')
  }

  // Get icon component from icon name string
  const getIconComponent = (iconName) => {
    if (!iconName) {
      const IconComponent = LucideIcons.CircleDot;
      return <IconComponent className="h-5 w-5 flex-shrink-0" />;
    }
    
    // Try the original name first
    if (LucideIcons[iconName]) {
      const IconComponent = LucideIcons[iconName];
      return <IconComponent className="h-5 w-5 flex-shrink-0" />;
    }
    
    // Convert kebab-case to PascalCase (e.g., "file-user" -> "FileUser")
    const pascalCase = iconName
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join('');
    
    if (LucideIcons[pascalCase]) {
      const IconComponent = LucideIcons[pascalCase];
      return <IconComponent className="h-5 w-5 flex-shrink-0" />;
    }
    
    // Try simple PascalCase conversion (for single words)
    const simplePascalCase = iconName.charAt(0).toUpperCase() + iconName.slice(1);
    if (LucideIcons[simplePascalCase]) {
      const IconComponent = LucideIcons[simplePascalCase];
      return <IconComponent className="h-5 w-5 flex-shrink-0" />;
    }
    
    // Fallback to default icon
    const IconComponent = LucideIcons.CircleDot;
    return <IconComponent className="h-5 w-5 flex-shrink-0" />;
  }

  // Modify the Link click handler for menu items
  const handleMenuClick = (menuId) => {
    // Store menu data in session storage using the utility
    if (storeMenuData(menuId)) {
      // Find the menu item to get its route (search recursively)
      const menuItem = findMenuItemById(menuItems, menuId);
      if (menuItem && menuItem.route) {
        navigate(menuItem.route);
      } else {
        console.warn('Menu item not found for id:', menuId);
      }
    }
  };

  const filteredMenuItems = filterMenuTree(menuItems, searchTerm);
  const breadcrumbPath = findBreadcrumbPath(menuItems, location.pathname);

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark' : ''}`}>
      <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
        {/* Sidebar */}
        <aside
          className={`${
            isSidebarOpen ? 'w-64' : 'w-20'
          } bg-theme-primary text-white transition-all duration-300 ease-in-out flex flex-col`}
        >
          <div className={`p-4 flex items-center ${isSidebarOpen ? 'justify-start' : 'justify-center'}`}>
            <img 
              src={config.logo} 
              alt="Logo" 
              className={`h-8 w-8 object-contain ${!isSidebarOpen && 'mx-auto'}`}
            />
            {isSidebarOpen && (
              <span className="ml-3 text-lg font-semibold whitespace-nowrap overflow-hidden text-ellipsis">
                {config.appName}
              </span>
            )}
          </div>
          {/* Search bar */}
          {isSidebarOpen && (
            <div className="px-4 pb-2">
              <input
                type="text"
                placeholder="Search menu..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}
          <nav className="mt-4 flex-1 overflow-y-auto">
            {filteredMenuItems.map((item) => (
              <SidebarMenuItem
                key={item.id}
                item={item}
                isSidebarOpen={isSidebarOpen}
                location={location}
                expandedMenus={expandedMenus}
                toggleMenu={toggleMenu}
                handleMenuClick={handleMenuClick}
                getIconComponent={getIconComponent}
              />
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <div className="flex-1 overflow-auto">
          {/* Top bar */}
          <header className="bg-white dark:bg-gray-800 shadow">
            <div className="px-4 sm:px-6">
              <div className="flex items-center justify-between h-16">
                <button
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  className="text-theme-primary hover:text-theme-primary-light"
                >
                  <LucideIcons.Menu className="h-6 w-6" />
                </button>

                <Menu as="div" className="relative">
                  <Menu.Button className="flex items-center space-x-4">
                    <span>{user.username}</span>
                    <span className="text-sm text-gray-500">{tenant.name}</span>
                    <ChevronDown className="h-4 w-4" />
                  </Menu.Button>

                  <Menu.Items className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1">
                    <Menu.Item>
                      {({ active }) => (
                        <button
                          onClick={handleLogout}
                          className={`${
                            active ? 'bg-gray-100' : ''
                          } flex w-full items-center px-4 py-2 text-sm text-theme-primary`}
                        >
                          <LucideIcons.LogOut className="h-4 w-4 mr-2" />
                          Sign out
                        </button>
                      )}
                    </Menu.Item>
                  </Menu.Items>
                </Menu>
              </div>
            </div>
          </header>

          {/* Breadcrumbs */}
          <nav className="bg-white px-4 py-2 border-b border-gray-200" aria-label="Breadcrumb">
            <ol className="flex items-center space-x-2 text-sm text-gray-500">
              <li>
                <Link to="/" className="hover:underline text-theme-primary">Home</Link>
              </li>
              {breadcrumbPath.map((item, idx) => (
                <li key={item.id} className="flex items-center">
                  <span className="mx-2">/</span>
                  {idx < breadcrumbPath.length - 1 ? (
                    <Link to={item.route} className="hover:underline text-theme-primary">{item.title}</Link>
                  ) : (
                    <span className="text-gray-700 font-semibold">{item.title}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>

          {/* Page content */}
          <main className="p-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

export default MainLayout 