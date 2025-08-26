import { Navigate, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { dynamicApi } from '@/services/dynamicApi'
import { getMenuPermissions } from '@/utils/jwtUtils'

// User-friendly error message component that works within the layout
const AccessDeniedMessage = () => (
  <div className="flex-1 p-8">
    <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-semibold text-gray-900 mb-4">Access Limited</h2>
      <p className="text-gray-600 mb-4">
        You do not have access to the Admin Dashboard. Please look into the menu sidebar to see what functions you have access to.
      </p>
      <div className="text-sm text-gray-500">
        If you believe this is an error, please contact your system administrator.
      </div>
    </div>
  </div>
)

function ProtectedRoute({ children }) {
  const location = useLocation()
  const [loading, setLoading] = useState(true)
  const [hasAccess, setHasAccess] = useState(false)
  const token = localStorage.getItem('token')
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const roles = JSON.parse(localStorage.getItem('roles') || '[]')

  useEffect(() => {
    const checkModuleAccess = async () => {
      if (!token || !user) {
        setLoading(false)
        return
      }

      try {
        // Get the module code from the current path
        const pathParts = location.pathname.split('/')
        if (pathParts.length < 2) {
          setHasAccess(true)
          setLoading(false)
          return
        }

        const pathKey = pathParts[1]

        // Get all modules to find the module ID using dynamicApi
        const response = await dynamicApi.getAll('/admin/modules')
        const modules = response.data

        // Get menu permissions from JWT
        const menuPermissions = Object.values(getMenuPermissions() || {})
        
        // Find menu item by route
        const menuItem = menuPermissions.find(item => {
          const route = `/${pathKey}`
          return item.file_path?.includes(pathKey) || item.api_endpoint === pathKey
        })

        if (!menuItem) {
          setHasAccess(true) // Allow access to non-menu routes
          setLoading(false)
          return
        }

        // Find the module using the menu item's module_id
        const module = modules.find(m => m.id === menuItem.module_id)

        if (!module) {
          console.error(`Module not found for menu item: ${menuItem.title}`)
          setHasAccess(false)
          setLoading(false)
          return
        }

        // Check if user has access to this module
        const hasModuleAccess = roles.some(role => role.module_id === module.id)

        setHasAccess(hasModuleAccess)
        setLoading(false)
      } catch (error) {
        console.error('Error checking module access:', error)
        setHasAccess(false)
        setLoading(false)
      }
    }

    checkModuleAccess()
  }, [location.pathname, token, user, roles])

  if (loading) {
    return <div>Loading...</div>
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />
  }

  if (!hasAccess) {
    return <Navigate to="/" replace />
  }

  return children
}

export default ProtectedRoute 