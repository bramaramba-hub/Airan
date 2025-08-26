import { useState, useEffect, useMemo } from 'react'
import { Plus, Edit, Trash2, X, Search, Filter, ArrowUpDown, FileDown } from 'lucide-react'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { dynamicGet, dynamicCreate, dynamicUpdate, dynamicDelete } from '@/services/dynamicApi'
import { PERMISSION } from '@/utils/permissionUtils'
import { getMenuPermissions } from '@/utils/jwtUtils'

function SubscriptionForm() {
  const [subscriptions, setSubscriptions] = useState([])
  const [filteredSubscriptions, setFilteredSubscriptions] = useState([])
  const [tenants, setTenants] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [subscriptionToDelete, setSubscriptionToDelete] = useState(null)
  const [currentSubscription, setCurrentSubscription] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterPlanType, setFilterPlanType] = useState('all')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [selectedSubscriptions, setSelectedSubscriptions] = useState([])
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [formData, setFormData] = useState({
    tenant_id: '',
    plan_type: '',
    features: {},
    start_date: '',
    expires_at: ''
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
      
      // Set menu data for subscriptions endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'subscriptions'
      }))
      const subscriptionsResponse = await dynamicGet()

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

      setSubscriptions(subscriptionsResponse.data)
      setFilteredSubscriptions(subscriptionsResponse.data)
      setTenants(tenantsResponse.data)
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
    let result = subscriptions
    
    // Search
    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase()
      result = result.filter(subscription => {
        const tenant = tenants.find(t => t.id === subscription.tenant_id)
        return (
          tenant?.name.toLowerCase().includes(lowerSearchTerm) ||
          tenant?.code.toLowerCase().includes(lowerSearchTerm) ||
          subscription.plan_type.toLowerCase().includes(lowerSearchTerm)
        )
      })
    }

    // Filter by status
    if (filterStatus !== 'all') {
      const now = new Date()
      result = result.filter(subscription => {
        const isActive = subscription.expires_at ? new Date(subscription.expires_at) > now : true
        return filterStatus === 'active' ? isActive : !isActive
      })
    }

    // Filter by plan type
    if (filterPlanType !== 'all') {
      result = result.filter(subscription => 
        subscription.plan_type === filterPlanType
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

        // Special handling for dates
        if (sortConfig.key === 'start_date' || sortConfig.key === 'expires_at') {
          aValue = a[sortConfig.key] ? new Date(a[sortConfig.key]).getTime() : 0
          bValue = b[sortConfig.key] ? new Date(b[sortConfig.key]).getTime() : 0
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
    }

    setFilteredSubscriptions(result)
  }, [searchTerm, filterStatus, filterPlanType, sortConfig, subscriptions, tenants])

  const handleSort = (key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const handleExport = () => {
    const exportData = filteredSubscriptions.map(subscription => {
      const tenant = tenants.find(t => t.id === subscription.tenant_id)
      const now = new Date()
      const expiryDate = subscription.expires_at ? new Date(subscription.expires_at) : null
      const isActive = expiryDate ? expiryDate > now : true

      return {
        'Tenant Name': tenant?.name || '',
        'Tenant Code': tenant?.code || '',
        'Plan Type': subscription.plan_type,
        'Start Date': subscription.start_date ? new Date(subscription.start_date).toLocaleDateString() : '-',
        'Expiry Date': subscription.expires_at ? new Date(subscription.expires_at).toLocaleDateString() : '-',
        'Status': isActive ? 'Active' : 'Expired',
        'Multi-user Support': subscription.features?.multi_user ? 'Yes' : 'No',
        'API Access': subscription.features?.api_access ? 'Yes' : 'No',
        'Advanced Analytics': subscription.features?.advanced_analytics ? 'Yes' : 'No',
        'Custom Branding': subscription.features?.custom_branding ? 'Yes' : 'No',
        'Created At': new Date(subscription.created_at).toLocaleString(),
        'Updated At': new Date(subscription.updated_at).toLocaleString()
      }
    })

    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.json_to_sheet(exportData)
    XLSX.utils.book_append_sheet(wb, ws, 'Subscriptions')
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(data, 'subscriptions.xlsx')
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleFeaturesChange = (e) => {
    const { name, checked } = e.target
    setFormData(prev => ({
      ...prev,
      features: {
        ...prev.features,
        [name]: checked
      }
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for subscriptions endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'subscriptions'
      }))

      // Format dates as full ISO strings if present, else undefined
      const formatDateTime = (dateStr) => {
        if (!dateStr) return undefined
        // Add T00:00:00 to ensure full ISO string
        return `${dateStr}T00:00:00`
      }
      const payload = {
        ...formData,
        start_date: formatDateTime(formData.start_date),
        expires_at: formatDateTime(formData.expires_at)
      }

      if (currentSubscription) {
        await dynamicUpdate(currentSubscription.id, payload)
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
      setCurrentSubscription(null)
      setFormData({
        tenant_id: '',
        plan_type: '',
        features: {},
        start_date: '',
        expires_at: ''
      })
      fetchData()
    } catch (err) {
      console.error('Error saving subscription:', err)
      setError(err.response?.data?.detail || 'Failed to save subscription')
    }
  }

  const handleEdit = (subscription) => {
    setCurrentSubscription(subscription)
    setFormData({
      tenant_id: subscription.tenant_id.toString(),
      plan_type: subscription.plan_type,
      features: subscription.features || {},
      start_date: subscription.start_date ? new Date(subscription.start_date).toISOString().split('T')[0] : '',
      expires_at: subscription.expires_at ? new Date(subscription.expires_at).toISOString().split('T')[0] : ''
    })
    setIsModalOpen(true)
  }

  const handleDeleteClick = (subscription) => {
    if (!subscription) return;
    setSubscriptionToDelete(subscription);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!subscriptionToDelete) return
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for subscriptions endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'subscriptions'
      }))

      await dynamicDelete(subscriptionToDelete.id)

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setIsDeleteModalOpen(false)
      setSubscriptionToDelete(null)
      setError(null)
    } catch (err) {
      console.error('Error deleting subscription:', err)
      setError(err.response?.data?.detail || 'Failed to delete subscription')
    }
  }

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setSubscriptionToDelete(null);
    setError(null);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString()
  }

  const handleBulkDelete = async () => {
    try {
      // Store the current menu data
      const currentMenuData = sessionStorage.getItem('menuData')
      
      // Set menu data for subscriptions endpoint
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: 'subscriptions'
      }))

      await Promise.all(selectedSubscriptions.map(id => dynamicDelete(id)))

      // Restore the original menu data
      if (currentMenuData) {
        sessionStorage.setItem('menuData', currentMenuData)
      } else {
        sessionStorage.removeItem('menuData')
      }

      await fetchData()
      setSelectedSubscriptions([])
      setIsBulkDeleteModalOpen(false)
      setError(null)
    } catch (err) {
      console.error('Error deleting subscriptions:', err)
      setError(err.response?.data?.detail || 'Failed to delete selected subscriptions')
    }
  }

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedSubscriptions(filteredSubscriptions.map(subscription => subscription.id))
    } else {
      setSelectedSubscriptions([])
    }
  }

  const handleSelect = (id, e) => {
    e.stopPropagation()
    setSelectedSubscriptions(prev => {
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
          <h1 className="text-2xl font-semibold text-gray-900">Subscriptions</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your organization subscriptions
          </p>
        </div>
        <div className="flex space-x-3">
          {/* Only show bulk delete if delete permission exists */}
          {canDelete && selectedSubscriptions.length > 0 && (
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 flex items-center"
            >
              <Trash2 className="h-5 w-5 mr-2" />
              Inactivate Selected ({selectedSubscriptions.length})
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
              Add Subscription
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
                  placeholder="Search subscriptions..."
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
                  value={filterPlanType}
                  onChange={(e) => setFilterPlanType(e.target.value)}
                  className="border border-gray-300 rounded-md py-2 pl-3 pr-8 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Plans</option>
                  <option value="basic">Basic</option>
                  <option value="professional">Professional</option>
                  <option value="enterprise">Enterprise</option>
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
                      checked={selectedSubscriptions.length === filteredSubscriptions.length && filteredSubscriptions.length > 0}
                      onChange={handleSelectAll}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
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
                  onClick={() => handleSort('plan_type')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Plan Type</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('start_date')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Start Date</span>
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
              {filteredSubscriptions.map((subscription) => {
                const tenant = tenants.find(t => t.id === subscription.tenant_id)
                const now = new Date()
                const expiryDate = subscription.expires_at ? new Date(subscription.expires_at) : null
                const isActive = expiryDate ? expiryDate > now : true

                return (
                  <tr
                    key={subscription.id}
                    onClick={() => handleEdit(subscription)}
                    className="hover:bg-gray-50 cursor-pointer"
                  >
                    {/* Only show checkbox column if delete permission exists */}
                    {canDelete && (
                      <td className="px-6 py-4 whitespace-nowrap" onClick={(e) => handleSelect(subscription.id, e)}>
                        <input
                          type="checkbox"
                          checked={selectedSubscriptions.includes(subscription.id)}
                          onChange={() => {}}
                          className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                        />
                      </td>
                    )}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="text-sm font-medium text-gray-900">{tenant?.name || '-'}</div>
                        <div className="text-sm text-gray-500 ml-2">({tenant?.code || '-'})</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {subscription.plan_type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(subscription.start_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(subscription.expires_at)}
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
                {currentSubscription ? 'Edit Subscription' : 'Add Subscription'}
              </h2>
              <button
                onClick={() => {
                  setIsModalOpen(false)
                  setCurrentSubscription(null)
                  setFormData({
                    tenant_id: '',
                    plan_type: '',
                    features: {},
                    start_date: '',
                    expires_at: ''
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
                  disabled={currentSubscription && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentSubscription && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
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
                <label className="block text-sm font-medium text-gray-700">Plan Type</label>
                <select
                  name="plan_type"
                  value={formData.plan_type}
                  onChange={handleInputChange}
                  disabled={currentSubscription && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentSubscription && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                >
                  <option value="">Select plan</option>
                  <option value="basic">Basic</option>
                  <option value="professional">Professional</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Start Date</label>
                <input
                  type="date"
                  name="start_date"
                  value={formData.start_date}
                  onChange={handleInputChange}
                  disabled={currentSubscription && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentSubscription && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Expiry Date</label>
                <input
                  type="date"
                  name="expires_at"
                  value={formData.expires_at}
                  onChange={handleInputChange}
                  disabled={currentSubscription && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentSubscription && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Features</label>
                <div className="space-y-2">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      name="multi_user"
                      checked={formData.features?.multi_user || false}
                      onChange={handleFeaturesChange}
                      disabled={currentSubscription && !canUpdate}
                      className={`h-4 w-4 border-gray-300 rounded ${
                        currentSubscription && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                      }`}
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Multi-user Support
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      name="api_access"
                      checked={formData.features?.api_access || false}
                      onChange={handleFeaturesChange}
                      disabled={currentSubscription && !canUpdate}
                      className={`h-4 w-4 border-gray-300 rounded ${
                        currentSubscription && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                      }`}
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      API Access
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      name="advanced_analytics"
                      checked={formData.features?.advanced_analytics || false}
                      onChange={handleFeaturesChange}
                      disabled={currentSubscription && !canUpdate}
                      className={`h-4 w-4 border-gray-300 rounded ${
                        currentSubscription && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                      }`}
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Advanced Analytics
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      name="custom_branding"
                      checked={formData.features?.custom_branding || false}
                      onChange={handleFeaturesChange}
                      disabled={currentSubscription && !canUpdate}
                      className={`h-4 w-4 border-gray-300 rounded ${
                        currentSubscription && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                      }`}
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Custom Branding
                    </label>
                  </div>
                </div>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false)
                    setCurrentSubscription(null)
                    setFormData({
                      tenant_id: '',
                      plan_type: '',
                      features: {},
                      start_date: '',
                      expires_at: ''
                    })
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                {/* Only show submit button if create/update permission exists */}
                {((!currentSubscription && canCreate) || (currentSubscription && canUpdate)) && (
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                  >
                    {currentSubscription ? 'Update' : 'Create'}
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
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete Subscriptions</h2>
            <p className="text-gray-500 mb-4">
              Are you sure you want to delete {selectedSubscriptions.length} selected subscriptions? This action cannot be undone.
            </p>
            <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
              <div className="flex">
                <div className="ml-3">
                  <p className="text-sm text-red-700">
                    Warning: Deleting these subscriptions will:
                  </p>
                  <ul className="mt-2 text-sm text-red-700 list-disc list-inside">
                    <li>Remove all subscription data permanently</li>
                    <li>Affect tenant access to premium features</li>
                    <li>Require manual setup if needed again</li>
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
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Delete Subscription</h2>
            <p className="text-gray-500 mb-6">Are you sure you want to delete this subscription?</p>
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

export default SubscriptionForm 