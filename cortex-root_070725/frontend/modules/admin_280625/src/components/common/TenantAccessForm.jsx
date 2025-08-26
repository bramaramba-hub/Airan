import { useState, useEffect, useMemo } from 'react'
import { Plus, Edit, Trash2, X, Search, Filter, ArrowUpDown, FileDown } from 'lucide-react'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { PERMISSION } from '@/utils/permissionUtils'
import { getMenuPermissions } from '@/utils/jwtUtils'
import { dynamicGet, dynamicCreate, dynamicUpdate, dynamicDelete } from '@/services/dynamicApi'

function TenantAccessForm() {
  const [tenantAccesses, setTenantAccesses] = useState([])
  const [filteredTenantAccesses, setFilteredTenantAccesses] = useState([])
  const [tenants, setTenants] = useState([])
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [accessToDelete, setAccessToDelete] = useState(null)
  const [currentTenantAccess, setCurrentTenantAccess] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterModule, setFilterModule] = useState('all')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [selectedAccesses, setSelectedAccesses] = useState([])
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [formData, setFormData] = useState({
    tenant_id: '',
    module_id: '',
    expires_at: '',
    active_licenses: 0,
    used_licenses: 0,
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
      
      // Set menu data for tenant access endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'tenant-access'
      }))
      const tenantAccessResponse = await dynamicGet()

      // Set menu data for modules endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'modules'
      }))
      const modulesResponse = await dynamicGet()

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

      setTenantAccesses(tenantAccessResponse.data)
      setFilteredTenantAccesses(tenantAccessResponse.data)
      setTenants(tenantsResponse.data)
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

  // Search, filter and sort functionality
  useEffect(() => {
    let result = tenantAccesses
    
    // Search
    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase()
      result = result.filter(access => {
        const tenant = tenants.find(t => t.id === access.tenant_id)
        const module = modules.find(m => m.id === access.module_id)
        
        return (
          tenant?.name.toLowerCase().includes(lowerSearchTerm) ||
          tenant?.code.toLowerCase().includes(lowerSearchTerm) ||
          module?.name.toLowerCase().includes(lowerSearchTerm) ||
          module?.code.toLowerCase().includes(lowerSearchTerm)
        )
      })
    }

    // Filter by status
    if (filterStatus !== 'all') {
      const now = new Date()
      result = result.filter(access => {
        const isActive = access.expires_at ? new Date(access.expires_at) > now : true
        return filterStatus === 'active' ? isActive : !isActive
      })
    }

    // Filter by module
    if (filterModule !== 'all') {
      result = result.filter(access => 
        access.module_id === parseInt(filterModule)
      )
    }

    // Sort
    if (sortConfig.key) {
      result = [...result].sort((a, b) => {
        let aValue = a[sortConfig.key]
        let bValue = b[sortConfig.key]

        // Special handling for tenant_id
        if (sortConfig.key === 'tenant_id') {
          aValue = tenants.find(t => t.id === a.tenant_id)?.name || ''
          bValue = tenants.find(t => t.id === b.tenant_id)?.name || ''
        }

        // Special handling for module_id
        if (sortConfig.key === 'module_id') {
          aValue = modules.find(m => m.id === a.module_id)?.name || ''
          bValue = modules.find(m => m.id === b.module_id)?.name || ''
        }

        // Special handling for dates
        if (sortConfig.key === 'expires_at') {
          aValue = a.expires_at ? new Date(a.expires_at).getTime() : 0
          bValue = b.expires_at ? new Date(b.expires_at).getTime() : 0
        }

        // Special handling for licenses
        if (sortConfig.key === 'licenses') {
          aValue = a.active_licenses - a.used_licenses
          bValue = b.active_licenses - b.used_licenses
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
    }

    setFilteredTenantAccesses(result)
  }, [searchTerm, filterStatus, filterModule, sortConfig, tenantAccesses, tenants, modules])

  const handleSort = (key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: name.includes('licenses') ? parseInt(value) || 0 : value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for tenant access endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'tenant-access'
      }))

      // Format expires_at as full ISO string if present, else undefined
      const formatDateTime = (dateStr) => {
        if (!dateStr) return undefined
        return `${dateStr}T00:00:00`
      }
      const payload = {
        ...formData,
        expires_at: formatDateTime(formData.expires_at)
      }

      if (currentTenantAccess) {
        await dynamicUpdate(currentTenantAccess.id, payload)
      } else {
        await dynamicCreate(payload)
      }

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      setIsModalOpen(false)
      setCurrentTenantAccess(null)
      setFormData({
        tenant_id: '',
        module_id: '',
        expires_at: '',
        active_licenses: 0,
        used_licenses: 0,
        is_active: true
      })
      fetchData()
    } catch (err) {
      console.error('Error saving tenant access:', err)
      setError(err.response?.data?.detail || 'Failed to save tenant access')
    }
  }

  const handleEdit = (tenantAccess) => {
    setCurrentTenantAccess(tenantAccess)
    setFormData({
      tenant_id: tenantAccess.tenant_id.toString(),
      module_id: tenantAccess.module_id.toString(),
      expires_at: tenantAccess.expires_at ? new Date(tenantAccess.expires_at).toISOString().split('T')[0] : '',
      active_licenses: tenantAccess.active_licenses,
      used_licenses: tenantAccess.used_licenses,
      is_active: tenantAccess.is_active
    })
    setIsModalOpen(true)
  }

  const handleDeleteClick = (access) => {
    if (!access || !canDelete) return;
    setAccessToDelete(access);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!accessToDelete) return;
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for tenant access endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'tenant-access'
      }))

      await dynamicDelete(accessToDelete.id);

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData();
      setIsDeleteModalOpen(false);
      setAccessToDelete(null);
      setError(null);
    } catch (err) {
      console.error('Error deleting tenant access:', err);
      setError(err.response?.data?.detail || 'Failed to delete tenant access');
    }
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setAccessToDelete(null);
    setError(null);
  };

  const handleExport = () => {
    const exportData = filteredTenantAccesses.map(access => {
      const tenant = tenants.find(t => t.id === access.tenant_id)
      const module = modules.find(m => m.id === access.module_id)
      const now = new Date()
      const expiryDate = access.expires_at ? new Date(access.expires_at) : null
      const isActive = expiryDate ? expiryDate > now : true

      return {
        'Tenant Name': tenant?.name || '',
        'Tenant Code': tenant?.code || '',
        'Module Name': module?.name || '',
        'Module Code': module?.code || '',
        'Active Licenses': access.active_licenses,
        'Used Licenses': access.used_licenses,
        'Available Licenses': access.active_licenses - access.used_licenses,
        'Expiry Date': access.expires_at ? new Date(access.expires_at).toLocaleDateString() : '-',
        'Status': isActive ? 'Active' : 'Expired',
        'Created At': new Date(access.created_at).toLocaleString(),
        'Updated At': new Date(access.updated_at).toLocaleString()
      }
    })

    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.json_to_sheet(exportData)
    XLSX.utils.book_append_sheet(wb, ws, 'Tenant Access')
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(data, 'tenant-access.xlsx')
  }

  const formatDate = (dateString) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString()
  }

  const handleBulkDelete = async () => {
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for tenant access endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'tenant-access'
      }))

      await Promise.all(selectedAccesses.map(id => dynamicDelete(id)))

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setSelectedAccesses([])
      setIsBulkDeleteModalOpen(false)
      setError(null)
    } catch (err) {
      console.error('Error deleting tenant accesses:', err)
      setError(err.response?.data?.detail || 'Failed to delete selected tenant accesses')
    }
  }

  const handleSelectAll = (e) => {
    if (!canDelete) return;
    if (e.target.checked) {
      setSelectedAccesses(filteredTenantAccesses.map(access => access.id))
    } else {
      setSelectedAccesses([])
    }
  }

  const handleSelect = (id, e) => {
    if (!canDelete) return;
    e.stopPropagation()
    setSelectedAccesses(prev => {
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
          <h1 className="text-2xl font-semibold text-gray-900">Tenant Access</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage tenant access to modules
          </p>
        </div>
                  <div className="flex space-x-3">
            {canDelete && selectedAccesses.length > 0 && (
              <button
                onClick={() => setIsBulkDeleteModalOpen(true)}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center"
              >
                <Trash2 className="h-5 w-5 mr-2" />
                Delete Selected ({selectedAccesses.length})
              </button>
            )}
            <button
              onClick={handleExport}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center"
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
                Add Access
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
                  placeholder="Search tenant access..."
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
                  <option value="expired">Expired</option>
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
                {canDelete && (
                  <th scope="col" className="w-12 px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                        checked={selectedAccesses.length === filteredTenantAccesses.length && filteredTenantAccesses.length > 0}
                        onChange={handleSelectAll}
                      />
                    </div>
                  </th>
                )}
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('tenant_id')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Tenant</span>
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
                  onClick={() => handleSort('licenses')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Licenses</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('expires_at')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Expiry Date</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('expires_at')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Status</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredTenantAccesses.map((access) => {
                const tenant = tenants.find(t => t.id === access.tenant_id)
                const module = modules.find(m => m.id === access.module_id)
                const now = new Date()
                const expiryDate = access.expires_at ? new Date(access.expires_at) : null
                const isActive = expiryDate ? expiryDate > now : true

                return (
                                  <tr
                  key={access.id}
                  onClick={() => handleEdit(access)}
                  className="hover:bg-gray-50 cursor-pointer"
                  >
                    {canDelete && (
                      <td className="w-12 px-6 py-4 whitespace-nowrap">
                        <input
                          type="checkbox"
                          className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                          checked={selectedAccesses.includes(access.id)}
                          onChange={(e) => handleSelect(access.id, e)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </td>
                    )}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="text-sm font-medium text-gray-900">{tenant?.name || '-'}</div>
                        <div className="text-sm text-gray-500 ml-2">({tenant?.code || '-'})</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="text-sm font-medium text-gray-900">{module?.name || '-'}</div>
                        <div className="text-sm text-gray-500 ml-2">({module?.code || '-'})</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {access.active_licenses} / {access.used_licenses}
                      <span className="ml-2 text-xs">
                        ({access.active_licenses - access.used_licenses} available)
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(access.expires_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {isActive ? 'Active' : 'Expired'}
                      </span>
                    </td>
                  </tr>
                )
              })}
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
                {currentTenantAccess ? 'Edit Access' : 'Add Access'}
              </h2>
              <button
                onClick={() => {
                  setIsModalOpen(false)
                  setCurrentTenantAccess(null)
                  setFormData({
                    tenant_id: '',
                    module_id: '',
                    expires_at: '',
                    active_licenses: 0,
                    used_licenses: 0,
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
                <label className="block text-sm font-medium text-gray-700">Tenant</label>
                <select
                  name="tenant_id"
                  value={formData.tenant_id}
                  onChange={handleInputChange}
                  disabled={currentTenantAccess && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentTenantAccess && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                >
                  <option value="">Select tenant</option>
                  {tenants.map(tenant => (
                    <option key={tenant.id} value={tenant.id}>
                      {tenant.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Module</label>
                <select
                  name="module_id"
                  value={formData.module_id}
                  onChange={handleInputChange}
                  disabled={currentTenantAccess && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentTenantAccess && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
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
                <label className="block text-sm font-medium text-gray-700">Expiry Date</label>
                <input
                  type="date"
                  name="expires_at"
                  value={formData.expires_at}
                  onChange={handleInputChange}
                  disabled={currentTenantAccess && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentTenantAccess && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Active Licenses</label>
                <input
                  type="number"
                  name="active_licenses"
                  value={formData.active_licenses}
                  onChange={handleInputChange}
                  min="0"
                  disabled={currentTenantAccess && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentTenantAccess && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Used Licenses</label>
                <input
                  type="number"
                  name="used_licenses"
                  value={formData.used_licenses}
                  onChange={handleInputChange}
                  min="0"
                  max={formData.active_licenses}
                  disabled={currentTenantAccess && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentTenantAccess && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                />
                <p className="mt-1 text-sm text-gray-500">
                  Available licenses: {formData.active_licenses - formData.used_licenses}
                </p>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false)
                    setCurrentTenantAccess(null)
                    setFormData({
                      tenant_id: '',
                      module_id: '',
                      expires_at: '',
                      active_licenses: 0,
                      used_licenses: 0,
                      is_active: true
                    })
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                {/* Only show submit button if create/update permission exists */}
                {((!currentTenantAccess && canCreate) || (currentTenantAccess && canUpdate)) && (
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                  >
                    {currentTenantAccess ? 'Update' : 'Create'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
          <div className="bg-white rounded-lg max-w-md w-full p-6" style={{ position: 'relative', zIndex: 10000 }}>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete Tenant Access</h2>
            <p className="text-gray-500 mb-4">
              Are you sure you want to delete {selectedAccesses.length} selected tenant accesses? This action cannot be undone.
            </p>
            <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
              <div className="flex">
                <div className="ml-3">
                  <p className="text-sm text-red-700">
                    Warning: Deleting these tenant accesses will:
                  </p>
                  <ul className="mt-2 text-sm text-red-700 list-disc list-inside">
                    <li>Remove module access for affected tenants</li>
                    <li>Delete all associated license information</li>
                    <li>Require manual setup if access needs to be restored</li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700"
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
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete Tenant Access</h2>
            <p className="text-gray-500 mb-6">
              Are you sure you want to delete this tenant access? This will revoke the tenant's access to the specified module.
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

export default TenantAccessForm 