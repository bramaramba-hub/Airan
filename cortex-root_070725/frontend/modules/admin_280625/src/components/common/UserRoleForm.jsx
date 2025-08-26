import { useState, useEffect, useMemo } from 'react'
import { Plus, Edit, Trash2, X, Search, Filter, ArrowUpDown, FileDown } from 'lucide-react'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { PERMISSION } from '@/utils/permissionUtils'
import { dynamicGet, dynamicCreate, dynamicUpdate, dynamicDelete } from '@/services/dynamicApi'
import { getMenuPermissions } from '@/utils/jwtUtils'

function UserRoleForm() {
  const [userRoles, setUserRoles] = useState([])
  const [filteredUserRoles, setFilteredUserRoles] = useState([])
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [userRoleToDelete, setUserRoleToDelete] = useState(null)
  const [currentUserRole, setCurrentUserRole] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterModule, setFilterModule] = useState('all')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [selectedUserRoles, setSelectedUserRoles] = useState([])
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [formData, setFormData] = useState({
    user_id: '',
    role_id: '',
    module_id: '',
    is_active: true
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
      
      // Set menu data for user-roles endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'user-roles'
      }))
      const userRolesResponse = await dynamicGet()

      // Set menu data for users endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'users'
      }))
      const usersResponse = await dynamicGet()

      // Set menu data for roles endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'roles'
      }))
      const rolesResponse = await dynamicGet()

      // Set menu data for modules endpoint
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

      setUserRoles(userRolesResponse.data)
      setFilteredUserRoles(userRolesResponse.data)
      setUsers(usersResponse.data)
      setRoles(rolesResponse.data)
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
    let result = userRoles
    
    // Search
    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase()
      result = result.filter(userRole => {
        const user = users.find(u => u.id === userRole.user_id)
        const role = roles.find(r => r.id === userRole.role_id)
        const module = modules.find(m => m.id === userRole.module_id)
        
        return (
          user?.username.toLowerCase().includes(lowerSearchTerm) ||
          user?.email.toLowerCase().includes(lowerSearchTerm) ||
          role?.name.toLowerCase().includes(lowerSearchTerm) ||
          role?.code.toLowerCase().includes(lowerSearchTerm) ||
          module?.name.toLowerCase().includes(lowerSearchTerm)
        )
      })
    }

    // Filter by status
    if (filterStatus !== 'all') {
      result = result.filter(userRole => 
        filterStatus === 'active' ? userRole.is_active : !userRole.is_active
      )
    }

    // Filter by module
    if (filterModule !== 'all') {
      result = result.filter(userRole => 
        userRole.module_id === parseInt(filterModule)
      )
    }

    // Sort
    if (sortConfig.key) {
      result = [...result].sort((a, b) => {
        let aValue = a[sortConfig.key]
        let bValue = b[sortConfig.key]

        // Special handling for user_id
        if (sortConfig.key === 'user_id') {
          aValue = users.find(u => u.id === a.user_id)?.username || ''
          bValue = users.find(u => u.id === b.user_id)?.username || ''
        }

        // Special handling for role_id
        if (sortConfig.key === 'role_id') {
          aValue = roles.find(r => r.id === a.role_id)?.name || ''
          bValue = roles.find(r => r.id === b.role_id)?.name || ''
        }

        // Special handling for module_id
        if (sortConfig.key === 'module_id') {
          aValue = modules.find(m => m.id === a.module_id)?.name || ''
          bValue = modules.find(m => m.id === b.module_id)?.name || ''
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
    }

    setFilteredUserRoles(result)
  }, [searchTerm, filterStatus, filterModule, sortConfig, userRoles, users, roles, modules])

  const handleSort = (key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const handleInputChange = (e) => {
    const { name, type, checked, value } = e.target
    
    if (name === 'role_id') {
      if (value) {
        const selectedRole = roles.find(role => role.id === parseInt(value))
        if (selectedRole) {
          console.log('Selected role:', selectedRole)
          console.log('Role module_id:', selectedRole.module_id)
          setFormData(prev => {
            const newData = {
              ...prev,
              [name]: value,
              module_id: selectedRole.module_id.toString()
            }
            console.log('New form data after role selection:', newData)
            return newData
          })
        }
      } else {
        setFormData(prev => ({
          ...prev,
          [name]: '',
          module_id: ''
        }))
      }
    } else if (name === 'is_active') {
      setFormData(prev => ({
        ...prev,
        [name]: checked
      }))
    } else if (name !== 'module_id') { // Prevent direct changes to module_id
      setFormData(prev => ({
        ...prev,
        [name]: value
      }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for user-roles endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'user-roles'
      }))

      if (currentUserRole) {
        await dynamicUpdate(currentUserRole.id, formData)
      } else {
        // Remove id if present
        const { id, ...payload } = formData
        await dynamicCreate(payload)
      }

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      setIsModalOpen(false)
      setCurrentUserRole(null)
      setFormData({
        user_id: '',
        role_id: '',
        module_id: '',
        is_active: true
      })
      fetchData()
    } catch (err) {
      console.error('Error saving user role:', err)
      setError(err.response?.data?.detail || 'Failed to save user role')
    }
  }

  const handleDeleteClick = (userRole) => {
    if (!userRole || !canDelete) return;
    setUserRoleToDelete(userRole);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!userRoleToDelete || !canDelete) return

    const menuPermissions = getMenuPermissions(menuId)
    sessionStorage.setItem('menuData', JSON.stringify({
      id: menuId,
      api_endpoint: 'user-roles'
    }))

    try {
      await dynamicDelete(userRoleToDelete.id)

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData();
      setIsDeleteModalOpen(false);
      setUserRoleToDelete(null);
      setError(null);
    } catch (err) {
      console.error('Error deleting user role:', err);
      setError(err.response?.data?.detail || 'Failed to delete user role');
    }
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setUserRoleToDelete(null);
    setError(null);
  };

  const handleExport = () => {
    const exportData = filteredUserRoles.map(userRole => {
      const user = users.find(u => u.id === userRole.user_id)
      const role = roles.find(r => r.id === userRole.role_id)
      const module = modules.find(m => m.id === userRole.module_id)

      return {
        Username: user?.username || '',
        Email: user?.email || '',
        Role: role?.name || '',
        'Role Code': role?.code || '',
        Module: module?.name || '',
        Status: userRole.is_active ? 'Active' : 'Inactive',
        'Created At': new Date(userRole.created_at).toLocaleString(),
        'Updated At': new Date(userRole.updated_at).toLocaleString()
      }
    })

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'User Roles')
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(data, 'user-roles.xlsx')
  }

  const getFilteredRoles = () => {
    if (!formData.module_id) return roles
    return roles.filter(role => role.module_id === parseInt(formData.module_id))
  }

  const handleBulkDelete = async () => {
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for user-roles endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'user-roles'
      }))

      await Promise.all(selectedUserRoles.map(id => dynamicDelete(id)))

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setSelectedUserRoles([])
      setIsBulkDeleteModalOpen(false)
      setError(null)
    } catch (err) {
      console.error('Error deleting user roles:', err)
      setError(err.response?.data?.detail || 'Failed to delete selected user roles')
    }
  }

  const handleSelectAll = (e) => {
    if (!canDelete) return;
    if (e.target.checked) {
      setSelectedUserRoles(filteredUserRoles.map(userRole => userRole.id))
    } else {
      setSelectedUserRoles([])
    }
  }

  const handleSelect = (id, e) => {
    if (!canDelete) return;
    e.stopPropagation()
    setSelectedUserRoles(prev => {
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">User Roles</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage user roles and module access
          </p>
        </div>
                  <div className="flex space-x-3">
          {canDelete && selectedUserRoles.length > 0 && (
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center"
            >
              <Trash2 className="h-5 w-5 mr-2" />
              Delete Selected ({selectedUserRoles.length})
            </button>
          )}
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-white text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 flex items-center"
          >
            <FileDown className="h-5 w-5 mr-2" />
            Export
          </button>
          {canCreate && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center"
            >
              <Plus className="h-5 w-5 mr-2" />
              Add User Role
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
                  placeholder="Search user roles..."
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
                  value={filterModule}
                  onChange={(e) => setFilterModule(e.target.value)}
                  className="border border-gray-300 rounded-md py-2 pl-3 pr-8 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Modules</option>
                  {modules.map(module => (
                    <option key={module.id} value={module.id}>
                      {module.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <input
                    type="checkbox"
                    checked={selectedUserRoles.length === filteredUserRoles.length && filteredUserRoles.length > 0}
                    onChange={handleSelectAll}
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  />
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('user_id')}
                >
                  <div className="flex items-center space-x-1">
                    <span>User</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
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
                  onClick={() => handleSort('module_id')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Module</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUserRoles.map((userRole) => (
                <tr
                  key={userRole.id}
                  onClick={() => {
                    setCurrentUserRole(userRole)
                    setFormData({
                      user_id: userRole.user_id.toString(),
                      role_id: userRole.role_id.toString(),
                      module_id: userRole.module_id.toString(),
                      is_active: userRole.is_active
                    })
                    setIsModalOpen(true)
                  }}
                  className="hover:bg-gray-50 cursor-pointer"
                >
                  <td className="px-6 py-4 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedUserRoles.includes(userRole.id)}
                      onChange={(e) => handleSelect(userRole.id, e)}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {users.find(u => u.id === userRole.user_id)?.username}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {roles.find(r => r.id === userRole.role_id)?.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {modules.find(m => m.id === userRole.module_id)?.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      userRole.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {userRole.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Delete Confirmation Modal */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
          <div className="bg-white rounded-lg max-w-md w-full p-6" style={{ position: 'relative', zIndex: 10000 }}>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete User Roles</h2>
            <p className="text-gray-500 mb-6">
              Are you sure you want to delete {selectedUserRoles.length} selected user roles? This action cannot be undone.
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

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-lg w-full">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                {currentUserRole ? 'Edit User Role' : 'Add User Role'}
              </h2>
              <button
                onClick={() => {
                  setIsModalOpen(false)
                  setCurrentUserRole(null)
                  setFormData({
                    user_id: '',
                    role_id: '',
                    module_id: '',
                    is_active: true
                  })
                }}
                className="text-gray-400 hover:text-gray-500"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">User</label>
                <select
                  name="user_id"
                  value={formData.user_id}
                  onChange={handleInputChange}
                  disabled={currentUserRole && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentUserRole && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                >
                  <option value="">Select user</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>
                      {user.username} ({user.email})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Role</label>
                <select
                  name="role_id"
                  value={formData.role_id}
                  onChange={handleInputChange}
                  disabled={currentUserRole && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentUserRole && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                >
                  <option value="">Select role</option>
                  {getFilteredRoles().map(role => (
                    <option key={role.id} value={role.id}>
                      {role.name} ({modules.find(m => m.id === role.module_id)?.name})
                    </option>
                  ))}
                </select>
                {formData.role_id && (
                  <p className="mt-1 text-sm text-gray-500">
                    Module will be automatically set based on the selected role
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Module</label>
                <select
                  name="module_id"
                  value={formData.module_id}
                  onChange={handleInputChange}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    (currentUserRole && !canUpdate) || !!formData.role_id ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                  disabled={(currentUserRole && !canUpdate) || !!formData.role_id}
                >
                  <option value="">Select module</option>
                  {modules.map(module => (
                    <option key={module.id} value={module.id}>
                      {module.name}
                    </option>
                  ))}
                </select>
                {formData.role_id && (
                  <p className="mt-1 text-sm text-gray-500">
                    Module is automatically set based on the selected role
                  </p>
                )}
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleInputChange}
                  disabled={currentUserRole && !canUpdate}
                  className={`h-4 w-4 border-gray-300 rounded ${
                    currentUserRole && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                  }`}
                />
                <label className="ml-2 block text-sm text-gray-900">
                  Active
                </label>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false)
                    setCurrentUserRole(null)
                    setFormData({
                      user_id: '',
                      role_id: '',
                      module_id: '',
                      is_active: true
                    })
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                {/* Only show submit button if create/update permission exists */}
                {((!currentUserRole && canCreate) || (currentUserRole && canUpdate)) && (
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                  >
                    {currentUserRole ? 'Update' : 'Create'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
          <div className="bg-white rounded-lg max-w-md w-full p-6" style={{ position: 'relative', zIndex: 10000 }}>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete User Role</h2>
            <p className="text-gray-500 mb-6">
              Are you sure you want to delete this user role assignment?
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
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default UserRoleForm 