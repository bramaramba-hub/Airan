import { useState, useEffect, useMemo } from 'react'
import { Plus, Edit, Trash2, X, Search, Filter, ArrowUpDown, FileDown } from 'lucide-react'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { PERMISSION } from '@/utils/permissionUtils'
import { getMenuPermissions } from '@/utils/jwtUtils'
import { dynamicGet, dynamicCreate, dynamicUpdate, dynamicDelete } from '@/services/dynamicApi'

function TenantForm() {
  const [tenants, setTenants] = useState([])
  const [filteredTenants, setFilteredTenants] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [tenantToDelete, setTenantToDelete] = useState(null)
  const [currentTenant, setCurrentTenant] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [selectedTenants, setSelectedTenants] = useState([])
  const [isBulkInactivateModalOpen, setIsBulkInactivateModalOpen] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    database_name: '',
    subscription_type: '',
    color_dark: '#00401F',
    color_light: '#F5FAF5',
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
      
      // Set menu data for tenants endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'tenants'
      }))
      const tenantsResponse = await dynamicGet()

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      setTenants(tenantsResponse.data)
      setFilteredTenants(tenantsResponse.data)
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
    let result = tenants
    
    // Apply search
    if (searchTerm) {
      result = result.filter(tenant =>
        tenant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tenant.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tenant.database_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tenant.subscription_type.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }
    
    // Apply status filter
    if (filterStatus !== 'all') {
      result = result.filter(tenant => 
        filterStatus === 'active' ? tenant.is_active : !tenant.is_active
      )
    }
    
    // Apply sorting
    if (sortConfig.key) {
      result = [...result].sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? -1 : 1
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? 1 : -1
        }
        return 0
      })
    }
    
    setFilteredTenants(result)
  }, [tenants, searchTerm, filterStatus, sortConfig])

  const handleSort = (key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const handleExportToExcel = () => {
    const exportData = filteredTenants.map(tenant => ({
      Name: tenant.name,
      Code: tenant.code,
      'Database Name': tenant.database_name,
      'Subscription Type': tenant.subscription_type,
      Status: tenant.is_active ? 'Active' : 'Inactive',
      'Dark Color': tenant.color_dark,
      'Light Color': tenant.color_light
    }))

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Tenants')
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(data, 'tenants.xlsx')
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
      
      // Set menu data for tenants endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'tenants'
      }))

      if (currentTenant) {
        await dynamicUpdate(currentTenant.id, formData)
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
      setCurrentTenant(null)
      setFormData({
        name: '',
        code: '',
        database_name: '',
        subscription_type: '',
        color_dark: '#00401F',
        color_light: '#F5FAF5',
        is_active: true
      })
      fetchData()
    } catch (err) {
      console.error('Error saving tenant:', err)
      setError(err.response?.data?.detail || 'Failed to save tenant')
    }
  }

  const handleEdit = (tenant) => {
    setCurrentTenant(tenant)
    setFormData({
      name: tenant.name,
      code: tenant.code,
      database_name: tenant.database_name,
      subscription_type: tenant.subscription_type,
      color_dark: tenant.color_dark,
      color_light: tenant.color_light,
      is_active: tenant.is_active
    })
    setIsModalOpen(true)
  }

  const handleDeleteClick = (tenant) => {
    setTenantToDelete(tenant)
    setIsDeleteModalOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!tenantToDelete) return
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for tenants endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'tenants'
      }))

      await dynamicDelete(tenantToDelete.id)

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setIsDeleteModalOpen(false)
      setTenantToDelete(null)
      setError(null)
    } catch (err) {
      console.error('Error deleting tenant:', err)
      setError(err.response?.data?.detail || 'Failed to delete tenant')
    }
  }

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setTenantToDelete(null);
    setError(null);
  };

  const handleBulkInactivate = async () => {
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for tenants endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'tenants'
      }))

      // Instead of deleting, we inactivate the selected tenants
      await Promise.all(selectedTenants.map(id => {
        const tenant = tenants.find(t => t.id === id)
        return dynamicUpdate(id, { ...tenant, is_active: false })
      }))

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setSelectedTenants([])
      setIsBulkInactivateModalOpen(false)
      setError(null)
    } catch (err) {
      console.error('Error inactivating tenants:', err)
      setError(err.response?.data?.detail || 'Failed to inactivate selected tenants')
    }
  }

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedTenants(filteredTenants.map(tenant => tenant.id))
    } else {
      setSelectedTenants([])
    }
  }

  const handleSelect = (id, e) => {
    e.stopPropagation()
    setSelectedTenants(prev => {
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
          <h1 className="text-2xl font-semibold text-gray-900">Tenants</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your organization tenants
          </p>
        </div>
        <div className="flex space-x-3">
          {/* Only show bulk delete if delete permission exists */}
          {canDelete && selectedTenants.length > 0 && (
            <button
              onClick={() => setIsBulkInactivateModalOpen(true)}
              className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 flex items-center"
            >
              <Trash2 className="h-5 w-5 mr-2" />
              Inactivate Selected ({selectedTenants.length})
            </button>
          )}
          {/* Export is available to all who can view */}
          <button
            onClick={handleExportToExcel}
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
              Add Tenant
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
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search tenants..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <Search className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
                  <th scope="col" className="w-12 px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                        checked={selectedTenants.length === filteredTenants.length && filteredTenants.length > 0}
                        onChange={handleSelectAll}
                      />
                    </div>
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
                  onClick={() => handleSort('database_name')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Database</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('subscription_type')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Subscription</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('is_active')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Status</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredTenants.map((tenant) => (
                <tr
                  key={tenant.id}
                  onClick={() => {
                    setCurrentTenant(tenant)
                    setFormData({
                      name: tenant.name,
                      code: tenant.code,
                      database_name: tenant.database_name,
                      subscription_type: tenant.subscription_type,
                      color_dark: tenant.color_dark,
                      color_light: tenant.color_light,
                      is_active: tenant.is_active
                    })
                    setIsModalOpen(true)
                  }}
                  className="hover:bg-gray-50 cursor-pointer"
                >
                  {/* Only show checkbox column if delete permission exists */}
                  {canDelete && (
                    <td className="w-12 px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                        checked={selectedTenants.includes(tenant.id)}
                        onChange={(e) => handleSelect(tenant.id, e)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </td>
                  )}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 rounded-full" style={{ backgroundColor: tenant.color_dark }}></div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{tenant.name}</div>
                        <div className="text-sm text-gray-500">{tenant.subscription_type}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{tenant.code}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{tenant.database_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{tenant.subscription_type}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      tenant.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {tenant.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Inactivate Confirmation Modal */}
      {isBulkInactivateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
          <div className="bg-white rounded-lg max-w-md w-full p-6" style={{ position: 'relative', zIndex: 10000 }}>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Inactivate Tenants</h2>
            <p className="text-gray-500 mb-4">
              Are you sure you want to inactivate {selectedTenants.length} selected tenants? This will affect all associated users and data.
            </p>
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
              <div className="flex">
                <div className="ml-3">
                  <p className="text-sm text-yellow-700">
                    Warning: Inactivating these tenants will:
                  </p>
                  <ul className="mt-2 text-sm text-yellow-700 list-disc list-inside">
                    <li>Prevent all users of these tenants from logging in</li>
                    <li>Keep all existing data and relationships</li>
                    <li>Maintain all module access settings</li>
                    <li>Allow reactivation through the edit form if needed</li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setIsBulkInactivateModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkInactivate}
                className="px-4 py-2 text-sm font-medium text-white bg-yellow-600 border border-transparent rounded-md hover:bg-yellow-700"
              >
                Inactivate Selected
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
          <div className="bg-white rounded-lg max-w-md w-full p-6" style={{ position: 'relative', zIndex: 10000 }}>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Inactivate Tenant</h2>
            <p className="text-gray-500 mb-4">
              Are you sure you want to inactivate this tenant? This will affect all associated users and data.
            </p>
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
              <div className="flex">
                <div className="ml-3">
                  <p className="text-sm text-yellow-700">
                    Warning: Inactivating this tenant will:
                  </p>
                  <ul className="mt-2 text-sm text-yellow-700 list-disc list-inside">
                    <li>Prevent all users of this tenant from logging in</li>
                    <li>Keep all existing data and relationships</li>
                    <li>Maintain all module access settings</li>
                    <li>Allow reactivation through the edit form if needed</li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={handleDeleteCancel}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700"
              >
                Inactivate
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
                {currentTenant ? 'Edit Tenant' : 'Add Tenant'}
              </h2>
              <button
                onClick={() => {
                  setIsModalOpen(false)
                  setCurrentTenant(null)
                  setFormData({
                    name: '',
                    code: '',
                    database_name: '',
                    subscription_type: '',
                    color_dark: '#00401F',
                    color_light: '#F5FAF5',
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
                  disabled={currentTenant && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentTenant && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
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
                  disabled={currentTenant && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentTenant && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Database Name</label>
                <input
                  type="text"
                  name="database_name"
                  value={formData.database_name}
                  onChange={handleInputChange}
                  disabled={currentTenant && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentTenant && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Subscription Type</label>
                <select
                  name="subscription_type"
                  value={formData.subscription_type}
                  onChange={handleInputChange}
                  disabled={currentTenant && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentTenant && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                >
                  <option value="">Select type</option>
                  <option value="basic">Basic</option>
                  <option value="professional">Professional</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Dark Color</label>
                  <input
                    type="color"
                    name="color_dark"
                    value={formData.color_dark}
                    onChange={handleInputChange}
                    disabled={currentTenant && !canUpdate}
                    className={`mt-1 block w-full h-10 ${
                      currentTenant && !canUpdate ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Light Color</label>
                  <input
                    type="color"
                    name="color_light"
                    value={formData.color_light}
                    onChange={handleInputChange}
                    disabled={currentTenant && !canUpdate}
                    className={`mt-1 block w-full h-10 ${
                      currentTenant && !canUpdate ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  />
                </div>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleInputChange}
                  disabled={currentTenant && !canUpdate}
                  className={`h-4 w-4 border-gray-300 rounded ${
                    currentTenant && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                  }`}
                />
                <label className="ml-2 block text-sm text-gray-900">
                  Active
                </label>
                <p className="ml-6 text-sm text-gray-500">
                  When inactive, this tenant and its users will not be able to access the system
                </p>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false)
                    setCurrentTenant(null)
                    setFormData({
                      name: '',
                      code: '',
                      database_name: '',
                      subscription_type: '',
                      color_dark: '#00401F',
                      color_light: '#F5FAF5',
                      is_active: true
                    })
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                {/* Only show submit button if create/update permission exists */}
                {((!currentTenant && canCreate) || (currentTenant && canUpdate)) && (
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                  >
                    {currentTenant ? 'Update' : 'Create'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default TenantForm 