import { useState, useEffect, useMemo } from 'react'
import { Plus, Edit, Trash2, X, Search, Filter, ArrowUpDown, FileDown, Eye, EyeOff } from 'lucide-react'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { PERMISSION } from '@/utils/permissionUtils'
import { dynamicApi } from '@/services/dynamicApi'
import { getMenuPermissions } from '@/utils/jwtUtils'
import { toast } from 'react-hot-toast'

function UserForm() {
  const [users, setUsers] = useState([])
  const [filteredUsers, setFilteredUsers] = useState([])
  const [tenants, setTenants] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterTenant, setFilterTenant] = useState('all')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [selectedUsers, setSelectedUsers] = useState([])
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    tenant_id: '',
    preferred_language: 'en',
    is_active: true,
    force_password_change: false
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
    
    setLoading(true);
    try {
      const [usersResponse, tenantsResponse] = await Promise.all([
        dynamicApi.getAll('admin/users'),
        dynamicApi.getAll('admin/tenants')
      ]);

      setUsers(usersResponse.data || []);
      setFilteredUsers(usersResponse.data || []);
      setTenants(tenantsResponse.data || []);
      setError(null);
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
    let result = users

    // Apply search
    if (searchTerm) {
      result = result.filter(user =>
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tenants.find(t => t.id === user.tenant_id)?.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Apply status filter
    if (filterStatus !== 'all') {
      result = result.filter(user => 
        filterStatus === 'active' ? user.is_active : !user.is_active
      )
    }

    // Apply tenant filter
    if (filterTenant !== 'all') {
      result = result.filter(user => user.tenant_id === parseInt(filterTenant))
    }

    // Apply sorting
    if (sortConfig.key) {
      result = [...result].sort((a, b) => {
        let aValue = a[sortConfig.key]
        let bValue = b[sortConfig.key]

        // Handle special cases for tenant name
        if (sortConfig.key === 'tenant') {
          aValue = tenants.find(t => t.id === a.tenant_id)?.name || ''
          bValue = tenants.find(t => t.id === b.tenant_id)?.name || ''
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1
        }
        return 0
      })
    }

    setFilteredUsers(result)
  }, [users, searchTerm, filterStatus, filterTenant, sortConfig, tenants])

  const handleSort = (key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const handleExportToExcel = () => {
    const exportData = filteredUsers.map(user => ({
      Username: user.username,
      Email: user.email,
      'Tenant': tenants.find(t => t.id === user.tenant_id)?.name || 'N/A',
      'Preferred Language': user.preferred_language,
      Status: user.is_active ? 'Active' : 'Inactive'
    }))

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Users')
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(data, 'users.xlsx')
  }

  const handleInputChange = (e) => {
    const { name, type, checked, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : name === 'tenant_id' ? parseInt(value, 10) : value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (currentUser) {
        // If updating, only include password if it's been changed
        const updateData = { ...formData }
        if (!updateData.password) {
          delete updateData.password
        }
        await dynamicApi.update('admin/users', currentUser.id, updateData)
      } else {
        await dynamicApi.create('admin/users', formData)
      }

      setIsModalOpen(false)
      setCurrentUser(null)
      setFormData({
        username: '',
        email: '',
        password: '',
        tenant_id: '',
        preferred_language: 'en',
        is_active: true,
        force_password_change: false
      })
      fetchData()
    } catch (err) {
      console.error('Error saving user:', err)
      setError(err.response?.data?.detail || 'Failed to save user')
    }
  }

  const handleDeleteClick = (user) => {
    if (!user) return;
    setUserToDelete(user);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;
    try {
      await dynamicApi.delete('admin/users', userToDelete.id);
      toast.success('User deleted successfully!');
      setIsDeleteModalOpen(false);
      setUserToDelete(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete user');
    }
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setUserToDelete(null);
    setError(null);
  };

  // Add bulk delete functionality
  const handleBulkDelete = async () => {
    if (selectedUsers.length === 0) return;
    try {
      await dynamicApi.bulkDelete('admin/users', selectedUsers);
      toast.success(`${selectedUsers.length} users deleted successfully!`);
      setIsBulkDeleteModalOpen(false);
      setSelectedUsers([])
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete users');
    }
  }

  // Add select all functionality
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedUsers(filteredUsers.map(user => user.id))
    } else {
      setSelectedUsers([])
    }
  }

  // Add individual select functionality
  const handleSelect = (id) => {
    setSelectedUsers(prev => {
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
          <h1 className="text-2xl font-semibold text-gray-900">Users</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your organization users
          </p>
        </div>
        <div className="flex space-x-3">
          {canDelete && selectedUsers.length > 0 && (
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center"
            >
              <Trash2 className="h-5 w-5 mr-2" />
              Delete Selected ({selectedUsers.length})
            </button>
          )}
          <button
            onClick={handleExportToExcel}
            className="px-4 py-2 bg-white text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 flex items-center"
          >
            <FileDown className="h-5 w-5 mr-2" />
            Export
          </button>
          {canCreate && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-theme-primary text-white px-4 py-2 rounded-lg flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add User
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
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <Search className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
                <select
                  value={filterTenant}
                  onChange={(e) => setFilterTenant(e.target.value)}
                  className="border border-gray-300 rounded-md py-2 pl-3 pr-8 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Tenants</option>
                  {tenants.map(tenant => (
                    <option key={tenant.id} value={tenant.id}>{tenant.name}</option>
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
                    checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                    onChange={handleSelectAll}
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  />
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('username')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Username</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('email')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Email</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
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
                  onClick={() => handleSort('preferred_language')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Language</span>
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <tr
                  key={user.id}
                  onClick={() => {
                    setCurrentUser(user)
                    setFormData({
                      username: user.username,
                      email: user.email,
                      password: '',
                      tenant_id: user.tenant_id.toString(),
                      preferred_language: user.preferred_language,
                      is_active: user.is_active,
                      force_password_change: false
                    })
                    setIsModalOpen(true)
                  }}
                  className="hover:bg-gray-50 cursor-pointer"
                >
                  <td className="px-6 py-4 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                    {(canUpdate || canDelete) && (
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(user.id)}
                        onChange={() => handleSelect(user.id)}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                      />
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.username}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {tenants.find(t => t.id === user.tenant_id)?.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.preferred_language}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {user.is_active ? 'Active' : 'Inactive'}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <h2 className="text-lg font-bold mb-4">Confirm Bulk Deletion</h2>
            <p>Are you sure you want to delete {selectedUsers.length} selected users?</p>
            <div className="mt-6 flex justify-end space-x-4">
              <button
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkDelete}
                className="bg-red-600 text-white px-4 py-2 rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <h2 className="text-lg font-bold mb-4">Confirm Deletion</h2>
            <p>Are you sure you want to delete user "{userToDelete?.username}"?</p>
            <div className="mt-6 flex justify-end space-x-4">
              <button
                onClick={handleDeleteCancel}
                className="px-4 py-2 rounded-lg border border-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="bg-red-600 text-white px-4 py-2 rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Form Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-lg">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{currentUser ? 'Edit User' : 'Add New User'}</h2>
              <button onClick={() => {
                setIsModalOpen(false)
                setCurrentUser(null)
              }}>
                <X className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div>
                <label className="block text-sm font-medium text-gray-700">Username</label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  disabled={currentUser && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentUser && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={currentUser && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentUser && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  {currentUser ? 'New Password (leave blank to keep current)' : 'Password'}
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  disabled={currentUser && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentUser && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                  required={!currentUser}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Tenant</label>
                <select
                  name="tenant_id"
                  value={formData.tenant_id}
                  onChange={handleInputChange}
                  disabled={currentUser && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentUser && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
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
                <label className="block text-sm font-medium text-gray-700">Preferred Language</label>
                <select
                  name="preferred_language"
                  value={formData.preferred_language}
                  onChange={handleInputChange}
                  disabled={currentUser && !canUpdate}
                  className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                    currentUser && !canUpdate ? 'bg-gray-100 text-gray-500' : ''
                  }`}
                >
                  <option value="en">English</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                  <option value="de">German</option>
                </select>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleInputChange}
                  disabled={currentUser && !canUpdate}
                  className={`h-4 w-4 border-gray-300 rounded ${
                    currentUser && !canUpdate ? 'text-gray-400 cursor-not-allowed' : 'text-indigo-600 focus:ring-indigo-500'
                  }`}
                />
                <label className="ml-2 block text-sm text-gray-900">
                  Active
                </label>
                <p className="ml-6 text-sm text-gray-500">
                  When inactive, this user will not be able to log in
                </p>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="force_password_change"
                  checked={formData.force_password_change || false}
                  onChange={e => setFormData(prev => ({ ...prev, force_password_change: e.target.checked }))}
                  className="h-4 w-4 border-gray-300 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <label className="ml-2 block text-sm text-gray-900">
                  Force Password Change
                </label>
              </div>
              <div className="flex justify-end space-x-4 mt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-theme-primary text-white px-4 py-2 rounded-lg"
                >
                  {currentUser ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default UserForm 