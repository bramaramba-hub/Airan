import { useState, useEffect, useMemo } from 'react'
import { Plus, Edit, Trash2, X, Search, Filter, ArrowUpDown, FileDown } from 'lucide-react'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { PERMISSION } from '@/utils/permissionUtils'
import { getMenuPermissions } from '@/utils/jwtUtils'
import { dynamicGet, dynamicCreate, dynamicUpdate, dynamicDelete } from '@/services/dynamicApi'

function RolePermissionForm() {
  const [rolePermissions, setRolePermissions] = useState([])
  const [filteredRolePermissions, setFilteredRolePermissions] = useState([])
  const [roles, setRoles] = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [permissionToDelete, setPermissionToDelete] = useState(null)
  const [currentRolePermission, setCurrentRolePermission] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterModule, setFilterModule] = useState('all')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [selectedPermissions, setSelectedPermissions] = useState([])
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [formData, setFormData] = useState({
    role_id: '',
    menu_id: '',
    can_view: false,
    can_create: false,
    can_edit: false,
    can_delete: false
  })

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
    if (!menuId || !canView) return
    
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      const menuPermissions = getMenuPermissions(menuId)
      
      // Fetch role permissions
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'role-permissions'
      }))
      const rolePermissionsResponse = await dynamicGet()

      // Fetch roles
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'roles'
      }))
      const rolesResponse = await dynamicGet()

      // Fetch menu items
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'menu-items'
      }))
      const menuItemsResponse = await dynamicGet()

      // Fetch modules
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'modules'
      }))
      const modulesResponse = await dynamicGet()

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      setRolePermissions(rolePermissionsResponse.data)
      setFilteredRolePermissions(rolePermissionsResponse.data)
      setRoles(rolesResponse.data)
      setMenuItems(menuItemsResponse.data)
      setModules(modulesResponse.data)
      setError(null)
    } catch (err) {
      console.error('Error fetching data:', err)
      setError(err.response?.data?.detail || 'Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [menuId, canView])

  // Search and filter functionality
  useEffect(() => {
    let result = rolePermissions
    
    // Search
    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase()
      result = result.filter(permission => {
        const role = roles.find(r => r.id === permission.role_id)
        const menuItem = menuItems.find(m => m.id === permission.menu_id)
        const module = modules.find(m => m.id === menuItem?.module_id)
        
        return (
          role?.name.toLowerCase().includes(lowerSearchTerm) ||
          role?.code.toLowerCase().includes(lowerSearchTerm) ||
          menuItem?.title.toLowerCase().includes(lowerSearchTerm) ||
          module?.name.toLowerCase().includes(lowerSearchTerm)
        )
      })
    }

    // Filter by status
    if (filterStatus !== 'all') {
      result = result.filter(permission => 
        filterStatus === 'active' ? permission.is_active : !permission.is_active
      )
    }

    // Filter by module
    if (filterModule !== 'all') {
      result = result.filter(permission => {
        const menuItem = menuItems.find(m => m.id === permission.menu_id)
        return menuItem?.module_id === parseInt(filterModule)
      })
    }

    // Sort
    if (sortConfig.key) {
      result = [...result].sort((a, b) => {
        let aValue = a[sortConfig.key]
        let bValue = b[sortConfig.key]

        // Special handling for role_id
        if (sortConfig.key === 'role_id') {
          aValue = roles.find(r => r.id === a.role_id)?.name || ''
          bValue = roles.find(r => r.id === b.role_id)?.name || ''
        }

        // Special handling for menu_id
        if (sortConfig.key === 'menu_id') {
          aValue = menuItems.find(m => m.id === a.menu_id)?.title || ''
          bValue = menuItems.find(m => m.id === b.menu_id)?.title || ''
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
    }

    setFilteredRolePermissions(result)
  }, [searchTerm, filterStatus, filterModule, sortConfig, rolePermissions, roles, menuItems, modules])

  const handleSort = (key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const handleInputChange = (e) => {
    const { name, type, checked, value } = e.target
    setFormData(prev => {
      const newData = {
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }

      // If role_id changes, find the role's module_id
      if (name === 'role_id' && value) {
        const selectedRole = roles.find(r => r.id.toString() === value)
        if (selectedRole) {
          // Reset menu_id since we're changing roles
          newData.menu_id = ''
        }
      }

      return newData
    })
  }

  const getFilteredMenuItems = () => {
    if (!formData.role_id) return []
    
    const selectedRole = roles.find(r => r.id.toString() === formData.role_id)
    if (!selectedRole) return []

    return menuItems.filter(item => item.module_id === selectedRole.module_id)
  }

  const getModuleName = (roleId) => {
    const role = roles.find(r => r.id.toString() === roleId)
    if (!role) return 'Unknown Module'
    
    const module = modules.find(m => m.id === role.module_id)
    return module?.name || 'Unknown Module'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for role permissions endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'role-permissions'
      }))

      if (currentRolePermission) {
        await dynamicUpdate(currentRolePermission.id, formData)
      } else {
        await dynamicCreate(formData)
      }

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      setIsModalOpen(false)
      setCurrentRolePermission(null)
      setFormData({
        role_id: '',
        menu_id: '',
        can_view: false,
        can_create: false,
        can_edit: false,
        can_delete: false
      })
      fetchData()
    } catch (err) {
      console.error('Error saving role permission:', err)
      setError(err.response?.data?.detail || 'Failed to save role permission')
    }
  }

  const handleEdit = (rolePermission) => {
    setCurrentRolePermission(rolePermission)
    setFormData({
      role_id: rolePermission.role_id.toString(),
      menu_id: rolePermission.menu_id.toString(),
      can_view: rolePermission.can_view,
      can_create: rolePermission.can_create,
      can_edit: rolePermission.can_edit,
      can_delete: rolePermission.can_delete
    })
    setIsModalOpen(true)
  }

  const handleDeleteClick = (permission) => {
    if (!permission) return;
    setPermissionToDelete(permission);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!permissionToDelete) return
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for role permissions endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'role-permissions'
      }))

      await dynamicDelete(permissionToDelete.id)

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setIsDeleteModalOpen(false)
      setPermissionToDelete(null)
      setError(null)
    } catch (err) {
      console.error('Error deleting role permission:', err)
      setError(err.response?.data?.detail || 'Failed to delete role permission')
    }
  }

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setPermissionToDelete(null);
    setError(null);
  };

  const handleExport = () => {
    const exportData = filteredRolePermissions.map(permission => {
      const role = roles.find(r => r.id === permission.role_id)
      const menuItem = menuItems.find(m => m.id === permission.menu_id)

      return {
        Role: role?.name || '',
        'Role Code': role?.code || '',
        'Menu Item': menuItem?.title || '',
        'Can View': permission.can_view ? 'Yes' : 'No',
        'Can Create': permission.can_create ? 'Yes' : 'No',
        'Can Edit': permission.can_edit ? 'Yes' : 'No',
        'Can Delete': permission.can_delete ? 'Yes' : 'No',
        Status: permission.is_active ? 'Active' : 'Inactive',
        'Created At': new Date(permission.created_at).toLocaleString(),
        'Updated At': new Date(permission.updated_at).toLocaleString()
      }
    })

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Role Permissions')
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(data, 'role-permissions.xlsx')
  }

  const handleBulkDelete = async () => {
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for role permissions endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'role-permissions'
      }))

      await Promise.all(selectedPermissions.map(id => dynamicDelete(id)))

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setSelectedPermissions([])
      setIsBulkDeleteModalOpen(false)
      setError(null)
    } catch (err) {
      console.error('Error deleting role permissions:', err)
      setError(err.response?.data?.detail || 'Failed to delete selected role permissions')
    }
  }

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedPermissions(filteredRolePermissions.map(permission => permission.id))
    } else {
      setSelectedPermissions([])
    }
  }

  const handleSelect = (id, e) => {
    e.stopPropagation()
    setSelectedPermissions(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id)
      } else {
        return [...prev, id]
      }
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  const selectedMenuItem = menuItems.find(m => m.id.toString() === formData.menu_id)

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Role Permissions</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage role permissions and access control
          </p>
        </div>
        <div className="flex space-x-3">
          {/* Only show bulk delete if delete permission exists */}
          {canDelete && selectedPermissions.length > 0 && (
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 flex items-center"
            >
              <Trash2 className="h-5 w-5 mr-2" />
              Inactivate Selected ({selectedPermissions.length})
            </button>
          )}
          {/* Export is available to all who can view */}
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center"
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
              Add Permission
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
                  placeholder="Search permissions..."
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
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {/* Only show checkbox column if delete permission exists */}
                {canDelete && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={selectedPermissions.length === filteredRolePermissions.length && filteredRolePermissions.length > 0}
                      onChange={handleSelectAll}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                  </th>
                )}
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('role_id')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Role</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('menu_id')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Menu Item</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Permissions</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRolePermissions.map((permission) => (
                <tr
                  key={permission.id}
                  onClick={() => {
                    setCurrentRolePermission(permission)
                    setFormData({
                      role_id: permission.role_id.toString(),
                      menu_id: permission.menu_id.toString(),
                      can_view: permission.can_view,
                      can_create: permission.can_create,
                      can_edit: permission.can_edit,
                      can_delete: permission.can_delete
                    })
                    setIsModalOpen(true)
                  }}
                  className="hover:bg-gray-50 cursor-pointer"
                >
                  {/* Only show checkbox column if delete permission exists */}
                  {canDelete && (
                    <td className="px-6 py-4 whitespace-nowrap" onClick={(e) => handleSelect(permission.id, e)}>
                      <input
                        type="checkbox"
                        checked={selectedPermissions.includes(permission.id)}
                        onChange={() => {}}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                      />
                    </td>
                  )}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {roles.find(r => r.id === permission.role_id)?.name}
                    </div>
                    <div className="text-sm text-gray-500">
                      {roles.find(r => r.id === permission.role_id)?.code}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {menuItems.find(m => m.id === permission.menu_id)?.title}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      {permission.can_view && (
                        <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                          View
                        </span>
                      )}
                      {permission.can_create && (
                        <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                          Create
                        </span>
                      )}
                      {permission.can_edit && (
                        <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
                          Edit
                        </span>
                      )}
                      {permission.can_delete && (
                        <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                          Delete
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      permission.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {permission.is_active ? 'Active' : 'Inactive'}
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
          <div className="bg-white rounded-lg max-w-lg w-full">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                {currentRolePermission ? 'Edit Permission' : 'Add Permission'}
              </h2>
              <button
                onClick={() => {
                  setIsModalOpen(false)
                  setCurrentRolePermission(null)
                  setFormData({
                    role_id: '',
                    menu_id: '',
                    can_view: false,
                    can_create: false,
                    can_edit: false,
                    can_delete: false
                  })
                }}
                className="text-gray-400 hover:text-gray-500"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Role</label>
                <select
                  name="role_id"
                  value={formData.role_id}
                  onChange={handleInputChange}
                  disabled={currentRolePermission && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentRolePermission && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                >
                  <option value="">Select role</option>
                  {roles.map(role => (
                    <option key={role.id} value={role.id}>
                      {role.name} ({role.code})
                    </option>
                  ))}
                </select>
              </div>
              
              {formData.role_id && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Module</label>
                  <input
                    type="text"
                    value={getModuleName(formData.role_id)}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-gray-50"
                    disabled
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700">Menu Item</label>
                <select
                  name="menu_id"
                  value={formData.menu_id}
                  onChange={handleInputChange}
                  disabled={(currentRolePermission && !canUpdate) || !formData.role_id}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentRolePermission && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                >
                  <option value="">Select menu item</option>
                  {getFilteredMenuItems().map(menuItem => (
                    <option key={menuItem.id} value={menuItem.id}>
                      {menuItem.title}
                    </option>
                  ))}
                </select>
                {!formData.role_id && (
                  <p className="mt-1 text-sm text-gray-500">
                    Please select a role first to see available menu items
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Permissions</label>
                <div className="space-y-2">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      name="can_view"
                      checked={formData.can_view}
                      onChange={handleInputChange}
                      disabled={currentRolePermission && !canUpdate}
                      className={`h-4 w-4 border-gray-300 rounded ${
                        currentRolePermission && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                      }`}
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      View
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      name="can_create"
                      checked={formData.can_create}
                      onChange={handleInputChange}
                      disabled={currentRolePermission && !canUpdate}
                      className={`h-4 w-4 border-gray-300 rounded ${
                        currentRolePermission && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                      }`}
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Create
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      name="can_edit"
                      checked={formData.can_edit}
                      onChange={handleInputChange}
                      disabled={currentRolePermission && !canUpdate}
                      className={`h-4 w-4 border-gray-300 rounded ${
                        currentRolePermission && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                      }`}
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Edit
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      name="can_delete"
                      checked={formData.can_delete}
                      onChange={handleInputChange}
                      disabled={currentRolePermission && !canUpdate}
                      className={`h-4 w-4 border-gray-300 rounded ${
                        currentRolePermission && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                      }`}
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Delete
                    </label>
                  </div>
                </div>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false)
                    setCurrentRolePermission(null)
                    setFormData({
                      role_id: '',
                      menu_id: '',
                      can_view: false,
                      can_create: false,
                      can_edit: false,
                      can_delete: false
                    })
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={currentRolePermission ? !canUpdate : !canCreate}
                  className={`px-4 py-2 rounded-md ${
                    currentRolePermission ? 
                      (canUpdate ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed') :
                      (canCreate ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed')
                  }`}
                >
                  {currentRolePermission ? 'Update' : 'Create'}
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
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete Permission</h2>
            <p className="text-gray-500 mb-6">
              Are you sure you want to delete this role permission? This action cannot be undone.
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
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete Role Permissions</h2>
            <p className="text-gray-500 mb-6">
              Are you sure you want to delete {selectedPermissions.length} selected role permissions? This action cannot be undone.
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
  )
}

export default RolePermissionForm 