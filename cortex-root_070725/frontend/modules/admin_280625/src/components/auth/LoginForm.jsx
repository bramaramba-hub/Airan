import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { auth } from '@/services/api'
import { useTheme } from '@/contexts/ThemeContext'
import '@/styles/theme.css'
import PasswordChangeModal from './PasswordChangeModal'

function LoginForm() {
  const navigate = useNavigate()
  const { updateColors } = useTheme()
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  })
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showPasswordChangeModal, setShowPasswordChangeModal] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // Clear error when user starts typing
    if (error) setError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const response = await auth.login({ username: formData.username, password: formData.password })
      const { data } = response
      
      // Parse the JWT token to get roles and permissions
      const tokenParts = data.access_token.split('.')
      const payload = JSON.parse(atob(tokenParts[1]))
      
      // Store data in localStorage
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('user', JSON.stringify(data.user))
      localStorage.setItem('tenant', JSON.stringify(data.tenant))
      localStorage.setItem('menu_items', JSON.stringify(data.menu_items))
      localStorage.setItem('roles', JSON.stringify(payload.roles || []))
      
      // Log the permissions data to console
      console.log('=== User Role Permissions ===')
      console.log('User:', data.user.username)
      
      if (payload.role_permissions && Object.keys(payload.role_permissions).length > 0) {
        Object.entries(payload.role_permissions).forEach(([roleId, menuPermissions]) => {
          console.log(`\nRole ID: ${roleId}`)
          console.log('Menu Permissions:')
          menuPermissions.forEach(perm => {
            console.log(`  Menu ID: ${perm.menu_id} - Permissions Value: ${perm.permissions} - API Endpoint: ${perm.api_endpoint}`)
          })
        })
      } else {
        console.log('No permissions found')
      }
      console.log('========================')
      
      // Update theme colors based on tenant settings
      updateColors(data.tenant.color_dark, data.tenant.color_light)
      
      if (data.force_password_change) {
        setShowPasswordChangeModal(true)
        return
      }
      
      // Always navigate to the welcome screen
      navigate('/')
    } catch (err) {
      console.error('Login error:', err)
      // Enhanced error handling
      if (err.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        setError(err.response.data?.detail || 'Invalid username or password')
      } else if (err.request) {
        // The request was made but no response was received
        setError('No response from server. Please check your connection.')
      } else {
        // Something happened in setting up the request that triggered an Error
        setError('An unexpected error occurred. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div 
      className="min-h-screen flex items-center bg-cover bg-center bg-no-repeat"
      style={{ 
        backgroundImage: `url('/login_background_image.jpeg')`,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        backgroundBlendMode: 'overlay'
      }}
    >
      <div className="max-w-md space-y-8 bg-white/90 backdrop-blur-sm p-8 rounded-lg shadow-xl ml-20">
        <div className="flex flex-col items-center">
          <img 
            src="/logo.jpeg" 
            alt="Logo" 
            className="h-20 w-20 object-contain rounded-full border-4 border-theme-primary"
          />
          <h2 className="mt-6 text-center text-3xl font-extrabold text-theme-primary">
            Sign in to your account
          </h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label htmlFor="username" className="sr-only">Username</label>
              <input
                id="username"
                name="username"
                type="text"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-theme-primary focus:border-theme-primary focus:z-10 sm:text-sm bg-white/80"
                placeholder="Username"
                value={formData.username}
                onChange={handleChange}
                disabled={loading}
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-theme-primary focus:border-theme-primary focus:z-10 sm:text-sm bg-white/80"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                disabled={loading}
              />
            </div>
          </div>

          {error && (
            <div className="text-red-500 text-sm text-center bg-red-50 p-3 rounded border border-red-200">
              {error}
            </div>
          )}

          <div>
            <button
              type="submit"
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-theme-primary hover:bg-theme-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-theme-primary transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </div>
        </form>
        <div className="mt-4 text-center">
          <a href="/forgot-password" className="text-theme-primary hover:underline">Forgot Password?</a>
        </div>
      </div>
      {showPasswordChangeModal && (
        <PasswordChangeModal onClose={() => setShowPasswordChangeModal(false)} />
      )}
    </div>
  )
}

export default LoginForm 