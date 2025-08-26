import React, { useState, useEffect, useMemo } from 'react'
import { Plus, Edit, Trash2, X, Search, Filter, ArrowUpDown, FileDown } from 'lucide-react'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { PERMISSION } from '@/utils/permissionUtils'
import { getMenuPermissions } from '@/utils/jwtUtils'
import { dynamicGet, dynamicCreate, dynamicUpdate, dynamicDelete } from '@/services/dynamicApi'

function MenuItemForm() {
  const [menuItems, setMenuItems] = useState([])
  const [filteredMenuItems, setFilteredMenuItems] = useState([])
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [menuItemToDelete, setMenuItemToDelete] = useState(null)
  const [currentMenuItem, setCurrentMenuItem] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterParent, setFilterParent] = useState('all')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [selectedMenuItems, setSelectedMenuItems] = useState([])
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [formData, setFormData] = useState({
    code: '',
    module_id: '',
    parent_id: '',
    title: '',
    route: '',
    icon: '',
    sort_order: 0,
    parent_sort_order: 0,
    file_path: '',
    parent_menu_flag: false,
    is_active: true,
    sort_level: 0,
    order_sequence: 0,
    has_children: false,
    api_endpoint: ''
  })
  const [hasRenderError, setHasRenderError] = useState(false);
  const [renderError, setRenderError] = useState(null);

  // Get menu_id and permissions from session storage once
  useEffect(() => {
    const menuData = sessionStorage.getItem('menuData')
    if (menuData) {
      const menu = JSON.parse(menuData)
      setMenuId(menu.id)
    }
  }, [])

  // Get permissions from JWT - memoized to prevent recalculation
  const { canView, canCreate, canUpdate, canDelete } = useMemo(() => {
    const permissions = menuId ? getMenuPermissions(menuId)?.permissions || 0 : 0
    return {
      canView: Boolean(permissions & 1),
      canCreate: Boolean(permissions & 2),
      canUpdate: Boolean(permissions & 4),
      canDelete: Boolean(permissions & 8)
    }
  }, [menuId])

  // Show error if no view permission
  useEffect(() => {
    if (!canView) {
      setError('You do not have permission to view this form')
    }
  }, [canView])

  const fetchData = async () => {
    if (!menuId || !canView) {
      console.log('Skipping fetchData - menuId:', menuId, 'canView:', canView)
      return
    }
    
    try {
      console.log('Starting data fetch for menuId:', menuId)
      
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      console.log('Current menu data:', currentMenuData)
      
      const menuPermissions = getMenuPermissions(menuId)
      console.log('Menu permissions:', menuPermissions)
      
      // Set menu data for menu items endpoint
      const menuItemsData = {
        id: menuId,
        api_endpoint: 'menu-items'
      }
      console.log('Setting menu data for menu items:', menuItemsData)
      sessionStorage.setItem('menuData', JSON.stringify(menuItemsData))
      
      console.log('Fetching menu items...')
      const menuItemsResponse = await dynamicGet()
      console.log('Menu items response:', menuItemsResponse)

      // Set menu data for modules endpoint
      const modulesData = {
        id: menuId,
        api_endpoint: 'modules'
      }
      console.log('Setting menu data for modules:', modulesData)
      sessionStorage.setItem('menuData', JSON.stringify(modulesData))
      
      console.log('Fetching modules...')
      const modulesResponse = await dynamicGet()
      console.log('Modules response:', modulesResponse)

      // Restore the original menu data
      if (currentMenuData) {
        console.log('Restoring original menu data')
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        console.log('No original menu data to restore')
        sessionStorage.removeItem('menuData')
      }

      setMenuItems(menuItemsResponse.data)
      setFilteredMenuItems(menuItemsResponse.data)
      setModules(modulesResponse.data)
      setError(null)
    } catch (err) {
      console.error('Error fetching data:', err)
      const errorMessage = err.response?.data?.detail || err.message || 'Failed to fetch data'
      console.error('Detailed error:', {
        message: errorMessage,
        status: err.response?.status,
        data: err.response?.data,
        stack: err.stack
      })
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [menuId, canView])

  // Search and filter functionality
  useEffect(() => {
    let result = menuItems
    
    // Search
    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase()
      result = result.filter(item =>
        item.title.toLowerCase().includes(lowerSearchTerm) ||
        item.code.toLowerCase().includes(lowerSearchTerm) ||
        item.route?.toLowerCase().includes(lowerSearchTerm) ||
        modules.find(m => m.id === item.module_id)?.name.toLowerCase().includes(lowerSearchTerm)
      )
    }

    // Filter by status
    if (filterStatus !== 'all') {
      result = result.filter(item => 
        filterStatus === 'active' ? item.is_active : !item.is_active
      )
    }

    // Filter by parent/child
    if (filterParent !== 'all') {
      result = result.filter(item => 
        filterParent === 'parent' ? item.parent_menu_flag : !item.parent_menu_flag
      )
    }

    // Sort
    if (sortConfig.key) {
      result = [...result].sort((a, b) => {
        let aValue = a[sortConfig.key]
        let bValue = b[sortConfig.key]

        // Special handling for module_id
        if (sortConfig.key === 'module_id') {
          aValue = modules.find(m => m.id === a.module_id)?.name || ''
          bValue = modules.find(m => m.id === b.module_id)?.name || ''
        }

        // Special handling for parent_id
        if (sortConfig.key === 'parent_id') {
          aValue = menuItems.find(m => m.id === a.parent_id)?.title || ''
          bValue = menuItems.find(m => m.id === b.parent_id)?.title || ''
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
    }

    setFilteredMenuItems(result)
  }, [searchTerm, filterStatus, filterParent, sortConfig, menuItems, modules])

  const handleSort = (key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    let newValue
    
    if (type === 'checkbox') {
      newValue = checked
    } else if (type === 'number') {
      newValue = value === '' ? 0 : parseInt(value, 10)
    } else {
      newValue = value
    }
    
    setFormData(prev => {
      const updates = { [name]: newValue }
      
      // If toggling parent_menu_flag to true, clear route and file_path
      if (name === 'parent_menu_flag' && newValue === true) {
        updates.route = ''
        updates.file_path = ''
      }
      
      return { ...prev, ...updates }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      console.log('Starting menu item submission with data:', formData)
      
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      console.log('Current menu data:', currentMenuData)
      
      // Set menu data for menu items endpoint
      const menuData = {
        id: menuId,
        api_endpoint: 'menu-items'
      }
      console.log('Setting menu data for submission:', menuData)
      sessionStorage.setItem('menuData', JSON.stringify(menuData))

      // Fix: Ensure parent_id is null if empty string and module_id is an integer
      const finalFormData = {
        ...formData,
        parent_id: formData.parent_id === '' ? null : parseInt(formData.parent_id, 10),
        module_id: parseInt(formData.module_id, 10),
        api_endpoint: formData.api_endpoint
      }
      console.log('Final form data for submission:', finalFormData)

      let response
      if (currentMenuItem) {
        console.log('Updating existing menu item:', currentMenuItem.id)
        response = await dynamicUpdate(currentMenuItem.id, finalFormData)
      } else {
        console.log('Creating new menu item')
        response = await dynamicCreate(finalFormData)
      }
      console.log('API response:', response)

      // Restore the original menu data
      if (currentMenuData) {
        console.log('Restoring original menu data')
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        console.log('No original menu data to restore')
        sessionStorage.removeItem('menuData')
      }

      setIsModalOpen(false)
      setCurrentMenuItem(null)
      setFormData({
        code: '',
        module_id: '',
        parent_id: '',
        title: '',
        route: '',
        icon: '',
        sort_order: 0,
        parent_sort_order: 0,
        file_path: '',
        parent_menu_flag: false,
        is_active: true,
        sort_level: 0,
        order_sequence: 0,
        has_children: false,
        api_endpoint: ''
      })
      await fetchData()
    } catch (err) {
      console.error('Error saving menu item:', err)
      const errorMessage = err.response?.data?.detail || err.message || 'Failed to save menu item'
      console.error('Detailed error:', {
        message: errorMessage,
        status: err.response?.status,
        data: err.response?.data,
        stack: err.stack
      })
      setError(errorMessage)
    }
  }

  const handleEdit = (menuItem) => {
    setCurrentMenuItem(menuItem)
    setFormData({
      code: menuItem.code,
      module_id: menuItem.module_id,
      parent_id: menuItem.parent_id || '',
      title: menuItem.title,
      route: menuItem.route || '',
      icon: menuItem.icon || '',
      sort_order: menuItem.sort_order,
      parent_sort_order: menuItem.parent_sort_order,
      file_path: menuItem.file_path || '',
      parent_menu_flag: menuItem.parent_menu_flag,
      is_active: menuItem.is_active,
      sort_level: menuItem.sort_level || 0,
      order_sequence: menuItem.order_sequence || 0,
      has_children: menuItem.has_children || false,
      api_endpoint: menuItem.api_endpoint || ''
    })
    setIsModalOpen(true)
  }

  const handleDeleteClick = (menuItem) => {
    if (!menuItem) return;
    setMenuItemToDelete(menuItem);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!menuItemToDelete) return
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for menu items endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'menu-items'
      }))

      await dynamicDelete(menuItemToDelete.id)

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setIsDeleteModalOpen(false)
      setMenuItemToDelete(null)
      setError(null)
    } catch (err) {
      console.error('Error deleting menu item:', err)
      setError(err.response?.data?.detail || 'Failed to delete menu item')
    }
  }

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setMenuItemToDelete(null);
    setError(null);
  };

  const handleExport = () => {
    const exportData = filteredMenuItems.map(item => ({
      Title: item.title,
      Code: item.code,
      Module: modules.find(m => m.id === item.module_id)?.name || '',
      'Parent Menu': menuItems.find(m => m.id === item.parent_id)?.title || '-',
      Route: item.route || '-',
      'File Path': item.file_path || '-',
      Icon: item.icon || '-',
      'Sort Level': item.sort_level,
      'Order Sequence': item.order_sequence,
      'Has Children': item.has_children ? 'Yes' : 'No',
      Type: item.parent_menu_flag ? 'Parent Menu' : 'Menu Item',
      Status: item.is_active ? 'Active' : 'Inactive',
      'Created At': new Date(item.created_at).toLocaleString(),
      'Updated At': new Date(item.updated_at).toLocaleString()
    }))

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Menu Items')
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(data, 'menu-items.xlsx')
  }

  const getParentMenuItems = () => {
    return menuItems.filter(item => item.parent_menu_flag)
  }

  const handleBulkDelete = async () => {
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for menu items endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'menu-items'
      }))

      await Promise.all(selectedMenuItems.map(id => dynamicDelete(id)))

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setSelectedMenuItems([])
      setIsBulkDeleteModalOpen(false)
      setError(null)
    } catch (err) {
      console.error('Error deleting menu items:', err)
      setError(err.response?.data?.detail || 'Failed to delete selected menu items')
    }
  }

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedMenuItems(filteredMenuItems.map(item => item.id))
    } else {
      setSelectedMenuItems([])
    }
  }

  const handleSelect = (id, e) => {
    e.stopPropagation()
    setSelectedMenuItems(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id)
      } else {
        return [...prev, id]
      }
    })
  }

  let content;
  try {
  if (loading) {
      content = (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
      );
    } else {
      content = (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Menu Items</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage system menu items and their hierarchy
          </p>
        </div>
        <div className="flex space-x-3">
          {/* Only show bulk delete if delete permission exists */}
          {canDelete && selectedMenuItems.length > 0 && (
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center"
            >
              <Trash2 className="h-5 w-5 mr-2" />
              Delete Selected ({selectedMenuItems.length})
            </button>
          )}
          {/* Export is available to all who can view */}
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-white text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 flex items-center"
          >
            <FileDown className="h-5 w-5 mr-2" />
            Export
          </button>
          {/* Only show add button if create permission exists */}
          {canCreate && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center"
            >
              <Plus className="h-5 w-5 mr-2" />
              Add Menu Item
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-md">
          {error}
        </div>
      )}

      <div className="bg-white shadow rounded-lg">
        <div className="p-4 border-b border-gray-200">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search menu items..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <Search className="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Filter className="h-5 w-5 text-gray-400" />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="border border-gray-300 rounded-md py-2 pl-3 pr-8 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="flex items-center space-x-2">
                <Filter className="h-5 w-5 text-gray-400" />
                <select
                  value={filterParent}
                  onChange={(e) => setFilterParent(e.target.value)}
                  className="border border-gray-300 rounded-md py-2 pl-3 pr-8 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Types</option>
                  <option value="parent">Parent Menus</option>
                  <option value="child">Menu Items</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {/* Only show checkbox column if delete permission exists */}
                {canDelete && (
                  <th scope="col" className="w-12 px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                        checked={selectedMenuItems.length === filteredMenuItems.length && filteredMenuItems.length > 0}
                        onChange={handleSelectAll}
                      />
                    </div>
                  </th>
                )}
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('title')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Title</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('code')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Code/Type</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('module_id')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Module</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('parent_id')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Parent Menu</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                      onClick={() => handleSort('sort_level')}
                >
                  <div className="flex items-center space-x-1">
                        <span>Sort Level</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                      onClick={() => handleSort('order_sequence')}
                >
                  <div className="flex items-center space-x-1">
                        <span>Order Sequence</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">
                      Has Children
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">
                      Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredMenuItems.map((menuItem) => (
                <tr
                  key={menuItem.id}
                  onClick={() => handleEdit(menuItem)}
                  className="hover:bg-gray-50 cursor-pointer"
                >
                  {/* Only show checkbox column if delete permission exists */}
                  {canDelete && (
                    <td className="w-12 px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                        checked={selectedMenuItems.includes(menuItem.id)}
                        onChange={(e) => handleSelect(menuItem.id, e)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </td>
                  )}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{menuItem.title}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{menuItem.code}</div>
                    <div className="text-sm text-gray-500">
                      {menuItem.parent_menu_flag ? 'Parent Menu' : 'Menu Item'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {modules.find(m => m.id === menuItem.module_id)?.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {menuItem.parent_id ? menuItems.find(m => m.id === menuItem.parent_id)?.title : '-'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{menuItem.sort_level}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{menuItem.order_sequence}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{menuItem.has_children ? 'Yes' : 'No'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      menuItem.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {menuItem.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-lg w-full max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                {currentMenuItem ? 'Edit Menu Item' : 'Add Menu Item'}
              </h2>
              <button
                onClick={() => {
                  setIsModalOpen(false)
                  setCurrentMenuItem(null)
                  setFormData({
                    code: '',
                    module_id: '',
                    parent_id: '',
                    title: '',
                    route: '',
                    icon: '',
                    sort_order: 0,
                    parent_sort_order: 0,
                    file_path: '',
                    parent_menu_flag: false,
                        is_active: true,
                        sort_level: 0,
                        order_sequence: 0,
                        has_children: false,
                        api_endpoint: ''
                  })
                }}
                className="text-gray-400 hover:text-gray-500"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Title</label>
                    <input
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      readOnly={currentMenuItem && !canUpdate}
                      className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                        currentMenuItem && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                      }`}
                      required
                    />
                  </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Code</label>
                <input
                  type="text"
                  name="code"
                  value={formData.code}
                  onChange={handleInputChange}
                  readOnly={currentMenuItem && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentMenuItem && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                />
                <p className="mt-1 text-sm text-gray-500">
                  Unique identifier for the menu item. Cannot be changed once created.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Module</label>
                <select
                  name="module_id"
                      value={formData.module_id === '' ? '' : String(formData.module_id)}
                      onChange={e => {
                        const value = e.target.value === '' ? '' : Number(e.target.value);
                        setFormData(prev => ({ ...prev, module_id: value }));
                      }}
                  required
                >
                  <option value="">Select module</option>
                  {modules.map(module => (
                        <option key={module.id} value={module.id}>
                      {module.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Parent Menu</label>
                <select
                  name="parent_id"
                  value={formData.parent_id}
                  onChange={handleInputChange}
                  disabled={currentMenuItem && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentMenuItem && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                >
                  <option value="">No parent</option>
                  {getParentMenuItems().map(menuItem => (
                    <option key={menuItem.id} value={menuItem.id}>
                      {menuItem.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Icon</label>
                <input
                  type="text"
                  name="icon"
                  value={formData.icon}
                  onChange={handleInputChange}
                  readOnly={currentMenuItem && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentMenuItem && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                />
                <p className="mt-1 text-sm text-gray-500">
                  Enter a Lucide icon name (e.g., 'Users', 'Settings'). Leave empty or invalid to use default icon. Names are case-sensitive.
                </p>
              </div>
              <div className="mt-4">
                    <label htmlFor="sort_level" className="block text-sm font-medium text-gray-700">Sort Level</label>
                <input type="text" inputMode="numeric" pattern="[0-9]*" name="sort_level" id="sort_level" value={formData.sort_level} onChange={handleInputChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
              </div>
              <div className="mt-4">
                    <label htmlFor="order_sequence" className="block text-sm font-medium text-gray-700">Order Sequence</label>
                <input type="text" inputMode="numeric" pattern="[0-9]*" name="order_sequence" id="order_sequence" value={formData.order_sequence} onChange={handleInputChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
              </div>
              <div className="mt-4">
                    <label htmlFor="has_children" className="flex items-center">
                      <input
                        type="checkbox"
                        name="has_children"
                        id="has_children"
                        checked={formData.has_children}
                        onChange={handleInputChange}
                        className="rounded border-gray-300 text-indigo-600 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                      />
                      <span className="ml-2 text-sm text-gray-900">Has Children</span>
                    </label>
                  </div>
              <div className="mt-4">
                    <label htmlFor="parent_menu_flag" className="flex items-center">
                      <input
                        type="checkbox"
                        name="parent_menu_flag"
                        id="parent_menu_flag"
                        checked={formData.parent_menu_flag}
                        onChange={handleInputChange}
                        className="rounded border-gray-300 text-indigo-600 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                      />
                      <span className="ml-2 text-sm text-gray-900">Is Parent Menu</span>
                    </label>
                  </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleInputChange}
                  disabled={currentMenuItem && !canUpdate}
                  className={`h-4 w-4 border-gray-300 rounded ${
                    currentMenuItem && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                  }`}
                />
                <label className="ml-2 block text-sm text-gray-900">
                  Active
                </label>
                <p className="ml-6 text-sm text-gray-500">
                  When inactive, this menu item will be hidden from the menu
                </p>
              </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Route</label>
                    <input
                      type="text"
                      name="route"
                      value={formData.route}
                      onChange={handleInputChange}
                      disabled={formData.parent_menu_flag || (currentMenuItem && !canUpdate)}
                      className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                        formData.parent_menu_flag || (currentMenuItem && !canUpdate) ? 'bg-gray-100 text-gray-500' : ''
                      }`}
                    />
                    {formData.parent_menu_flag && (
                      <p className="mt-1 text-sm text-gray-500">
                        Route is not required for parent menus
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">API Endpoint</label>
                    <input
                      type="text"
                      name="api_endpoint"
                      value={formData.api_endpoint || ''}
                      onChange={handleInputChange}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">File Path</label>
                    <input
                      type="text"
                      name="file_path"
                      value={formData.file_path}
                      onChange={handleInputChange}
                      disabled={formData.parent_menu_flag || (currentMenuItem && !canUpdate)}
                      className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                        formData.parent_menu_flag || (currentMenuItem && !canUpdate) ? 'bg-gray-100 text-gray-500' : ''
                      }`}
                    />
                    {formData.parent_menu_flag && (
                      <p className="mt-1 text-sm text-gray-500">
                        File path is not required for parent menus
                      </p>
                    )}
                    <p className="mt-1 text-sm text-gray-500">
                      Path to the component file (e.g., 'common/UserForm.jsx')
                    </p>
                  </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false)
                    setCurrentMenuItem(null)
                    setFormData({
                      code: '',
                      module_id: '',
                      parent_id: '',
                      title: '',
                      route: '',
                      icon: '',
                      sort_order: 0,
                      parent_sort_order: 0,
                      file_path: '',
                      parent_menu_flag: false,
                          is_active: true,
                          sort_level: 0,
                          order_sequence: 0,
                          has_children: false,
                          api_endpoint: ''
                    })
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={currentMenuItem ? !canUpdate : !canCreate}
                  className={`px-4 py-2 rounded-md ${
                    currentMenuItem ? 
                      (canUpdate ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed') :
                      (canCreate ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed')
                  }`}
                >
                  {currentMenuItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
          <div className="bg-white rounded-lg max-w-md w-full p-6" style={{ position: 'relative', zIndex: 10000 }}>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete Menu Item</h2>
            <p className="text-gray-500 mb-6">
              Are you sure you want to permanently delete this menu item? This action cannot be undone and will remove all associated role permissions.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={handleDeleteCancel}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
          <div className="bg-white rounded-lg max-w-md w-full p-6" style={{ position: 'relative', zIndex: 10000 }}>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete Menu Items</h2>
            <p className="text-gray-500 mb-6">
              Are you sure you want to delete {selectedMenuItems.length} selected menu items? This action cannot be undone and will remove all associated role permissions.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Delete Selected
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
      );
    }
  } catch (err) {
    setHasRenderError(true);
    setRenderError(err);
    console.error('Render error in MenuItemForm:', err);
    content = null;
  }

  if (hasRenderError) {
    return (
      <div className="bg-red-100 text-red-800 p-4 rounded-md">
        <h2 className="text-lg font-bold">A rendering error occurred in MenuItemForm</h2>
        <pre className="whitespace-pre-wrap text-xs mt-2">{renderError && renderError.toString()}</pre>
        {renderError && renderError.stack && (
          <details className="mt-2">
            <summary>Stack Trace</summary>
            <pre className="whitespace-pre-wrap text-xs">{renderError.stack}</pre>
          </details>
        )}
      </div>
    );
  }

  return content;
}

export default MenuItemForm 