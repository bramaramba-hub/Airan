import { useState, useEffect } from 'react'
import { Users, Building, Grid, CreditCard } from 'lucide-react'
import { dynamicApi } from '@/services/dynamicApi'

function StatCard({ icon: Icon, title, value, description, error }) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center">
        <div className="p-3 rounded-full bg-indigo-100 text-indigo-600">
          <Icon className="h-6 w-6" />
        </div>
        <div className="ml-4">
          <h3 className="text-lg font-medium text-gray-900">{title}</h3>
          {error ? (
            <p className="text-sm text-red-600">Access restricted</p>
          ) : (
            <>
              <p className="text-3xl font-bold text-indigo-600">{value}</p>
              <p className="text-sm text-gray-500">{description}</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Dashboard() {
  const [stats, setStats] = useState({
    tenants: { value: 0, error: null },
    users: { value: 0, error: null },
    modules: { value: 0, error: null },
    activeSubscriptions: { value: 0, error: null },
    loading: true,
    error: null
  })

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Check if user has any roles
        const roles = JSON.parse(localStorage.getItem('roles') || '[]')
        if (roles.length === 0) {
          setStats(prev => ({
            ...prev,
            loading: false,
            error: 'No roles have been assigned to you. Please contact the System Administrator.'
          }))
          return
        }

        // Helper function to fetch data for each endpoint
        const fetchData = async (endpoint) => {
          try {
            const response = await dynamicApi.getAll(endpoint)
            return {
              value: response.data.items ? response.data.items.length : response.data.length || 0,
              error: null
            }
          } catch (error) {
            console.log(`Error fetching ${endpoint}:`, error)
            return {
              value: 0,
              error: 'Access restricted'
            }
          }
        }

        // Fetch all stats in parallel
        const [tenants, users, modules, subscriptions] = await Promise.all([
          fetchData('admin/tenants'),
          fetchData('admin/users'),
          fetchData('admin/modules'),
          fetchData('admin/subscriptions')
        ])

        // Calculate active subscriptions if we have access
        const activeSubscriptions = {
          value: subscriptions.error ? 0 : subscriptions.value,
          error: subscriptions.error
        }

        setStats({
          tenants,
          users,
          modules,
          activeSubscriptions,
          loading: false,
          error: null
        })
      } catch (error) {
        setStats(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load dashboard statistics'
        }))
      }
    }

    fetchStats()
  }, [])

  if (stats.loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (stats.error) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 w-full max-w-2xl">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                {stats.error}
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Overview of your system statistics
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={Building}
          title="Total Tenants"
          value={stats.tenants.value}
          description="Active organizations"
          error={stats.tenants.error}
        />
        <StatCard
          icon={Users}
          title="Total Users"
          value={stats.users.value}
          description="Registered users"
          error={stats.users.error}
        />
        <StatCard
          icon={Grid}
          title="Active Modules"
          value={stats.modules.value}
          description="System modules"
          error={stats.modules.error}
        />
        <StatCard
          icon={CreditCard}
          title="Active Subscriptions"
          value={stats.activeSubscriptions.value}
          description="Current subscriptions"
          error={stats.activeSubscriptions.error}
        />
      </div>
    </div>
  )
}

export default Dashboard 