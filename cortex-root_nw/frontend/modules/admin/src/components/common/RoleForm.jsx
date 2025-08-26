import { useState, useEffect, useMemo } from 'react'
import { Plus, Edit, Trash2, X, Search, Filter, ArrowUpDown, FileDown } from 'lucide-react'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { PERMISSION } from '@/utils/permissionUtils'
import { getMenuPermissions } from '@/utils/jwtUtils'
import { dynamicGet, dynamicCreate, dynamicUpdate, dynamicDelete } from '@/services/dynamicApi'

function RoleForm() {
  const [roles, setRoles] = useState([])
  const [filteredRoles, setFilteredRoles] = useState([])
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [roleToDelete, setRoleToDelete] = useState(null)
  const [currentRole, setCurrentRole] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [selectedRoles, setSelectedRoles] = useState([])
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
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

      setRoles(rolesResponse.data)
      setFilteredRoles(rolesResponse.data)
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
    let result = roles
    
    // Search
    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase()
      result = result.filter(role =>
        role.name.toLowerCase().includes(lowerSearchTerm) ||
        role.code.toLowerCase().includes(lowerSearchTerm) ||
        role.description?.toLowerCase().includes(lowerSearchTerm) ||
        modules.find(m => m.id === role.module_id)?.name.toLowerCase().includes(lowerSearchTerm)
      )
    }

    // Filter by status
    if (filterStatus !== 'all') {
      result = result.filter(role => 
        filterStatus === 'active' ? role.is_active : !role.is_active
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

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
    }

    setFilteredRoles(result)
  }, [searchTerm, filterStatus, sortConfig, roles, modules])

  const handleSort = (key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const handleInputChange = (e) => {
    const { name, type, checked, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for roles endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'roles'
      }))

      if (currentRole) {
        await dynamicUpdate(currentRole.id, formData)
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
      setCurrentRole(null)
      setFormData({
        name: '',
        code: '',
        description: '',
        module_id: '',
        is_active: true
      })
      fetchData()
    } catch (err) {
      console.error('Error saving role:', err)
      setError(err.response?.data?.detail || 'Failed to save role')
    }
  }

  const handleEdit = (role) => {
    setCurrentRole(role)
    setFormData({
      name: role.name,
      code: role.code,
      description: role.description || '',
      module_id: role.module_id,
      is_active: role.is_active
    })
    setIsModalOpen(true)
  }

  const handleDeleteClick = (role) => {
    if (!role) return;
    setRoleToDelete(role);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!roleToDelete) return
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for roles endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'roles'
      }))

      await dynamicDelete(roleToDelete.id)

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setIsDeleteModalOpen(false)
      setRoleToDelete(null)
      setError(null)
    } catch (err) {
      console.error('Error deleting role:', err)
      setError(err.response?.data?.detail || 'Failed to delete role')
    }
  }

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setRoleToDelete(null);
    setError(null);
  };

  const handleExport = () => {
    const exportData = filteredRoles.map(role => ({
      Name: role.name,
      Code: role.code,
      Description: role.description || '',
      Module: modules.find(m => m.id === role.module_id)?.name || '',
      Status: role.is_active ? 'Active' : 'Inactive',
      'Created At': new Date(role.created_at).toLocaleString(),
      'Updated At': new Date(role.updated_at).toLocaleString()
    }))

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Roles')
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(data, 'roles.xlsx')
  }

  const handleBulkDelete = async () => {
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for roles endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'roles'
      }))

      await Promise.all(selectedRoles.map(id => dynamicDelete(id)))

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setSelectedRoles([])
      setIsBulkDeleteModalOpen(false)
      setError(null)
    } catch (err) {
      console.error('Error deleting roles:', err)
      setError(err.response?.data?.detail || 'Failed to delete selected roles')
    }
  }

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedRoles(filteredRoles.map(role => role.id))
    } else {
      setSelectedRoles([])
    }
  }

  const handleSelect = (id, e) => {
    e.stopPropagation()
    setSelectedRoles(prev => {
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
          <h1 className="text-2xl font-semibold text-gray-900">Roles</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your system roles
          </p>
        </div>
        <div className="flex space-x-3">
          {/* Only show bulk delete if delete permission exists */}
          {canDelete && selectedRoles.length > 0 && (
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 flex items-center"
            >
              <Trash2 className="h-5 w-5 mr-2" />
              Inactivate Selected ({selectedRoles.length})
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
              Add Role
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
                  placeholder="Search roles..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <Search className="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
              </div>
            </div>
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

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {/* Only show checkbox column if delete permission exists */}
                {canDelete && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={selectedRoles.length === filteredRoles.length && filteredRoles.length > 0}
                      onChange={handleSelectAll}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                  </th>
                )}
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Name</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('code')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Code</span>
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredRoles.map((role) => (
                <tr
                  key={role.id}
                  onClick={() => {
                    setCurrentRole(role)
                    setFormData({
                      name: role.name,
                      code: role.code,
                      description: role.description,
                      module_id: role.module_id,
                      is_active: role.is_active
                    })
                    setIsModalOpen(true)
                  }}
                  className="hover:bg-gray-50 cursor-pointer"
                >
                  {/* Only show checkbox column if delete permission exists */}
                  {canDelete && (
                    <td className="px-6 py-4 whitespace-nowrap" onClick={(e) => handleSelect(role.id, e)}>
                      <input
                        type="checkbox"
                        checked={selectedRoles.includes(role.id)}
                        onChange={() => {}}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                      />
                    </td>
                  )}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{role.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{role.code}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {modules.find(m => m.id === role.module_id)?.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{role.description}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      role.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {role.is_active ? 'Active' : 'Inactive'}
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
                {currentRole ? 'Edit Role' : 'Add Role'}
              </h2>
              <button
                onClick={() => {
                  setIsModalOpen(false)
                  setCurrentRole(null)
                  setFormData({
                    name: '',
                    code: '',
                    description: '',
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
                <label className="block text-sm font-medium text-gray-700">Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  readOnly={currentRole && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentRole && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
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
                  readOnly={currentRole && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentRole && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                />
                <p className="mt-1 text-sm text-gray-500">
                  Unique identifier for the role. Cannot be changed once created.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Module</label>
                <select
                  name="module_id"
                  value={formData.module_id}
                  onChange={handleInputChange}
                  disabled={currentRole && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentRole && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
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
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  readOnly={currentRole && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentRole && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                />
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleInputChange}
                  disabled={currentRole && !canUpdate}
                  className={`h-4 w-4 border-gray-300 rounded ${
                    currentRole && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                  }`}
                />
                <label className="ml-2 block text-sm text-gray-900">
                  Active
                </label>
                <p className="ml-6 text-sm text-gray-500">
                  When inactive, this role will be hidden from role assignments
                </p>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false)
                    setCurrentRole(null)
                    setFormData({
                      name: '',
                      code: '',
                      description: '',
                      module_id: '',
                      is_active: true
                    })
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={currentRole ? !canUpdate : !canCreate}
                  className={`px-4 py-2 rounded-md ${
                    currentRole ? 
                      (canUpdate ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed') :
                      (canCreate ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed')
                  }`}
                >
                  {currentRole ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
          <div className="bg-white rounded-lg max-w-md w-full p-6" style={{ position: 'relative', zIndex: 10000 }}>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete Roles</h2>
            <p className="text-gray-500 mb-6">
              Are you sure you want to delete {selectedRoles.length} selected roles? This action cannot be undone and will remove all associated user roles and permissions.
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

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
          <div className="bg-white rounded-lg max-w-md w-full p-6" style={{ position: 'relative', zIndex: 10000 }}>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete Role</h2>
            <p className="text-gray-500 mb-6">
              Are you sure you want to permanently delete this role? This action cannot be undone and will remove all associated user roles and permissions.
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
    </div>
  )
}

export default RoleForm 