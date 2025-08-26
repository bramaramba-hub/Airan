import { config } from '@/config'

function Welcome() {
  return (
    <div className="flex items-center justify-center h-full bg-gray-50">
      <div className="text-center p-8 bg-white rounded-lg shadow-lg max-w-2xl w-full m-4">
        <img 
          src={config.logo} 
          alt="Logo" 
          className="h-20 w-20 mx-auto mb-6"
        />
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Welcome to {config.appName}
        </h1>
        <p className="text-lg text-gray-600 mb-6">
          Please use the menu on the left to navigate through the system.
        </p>
        <div className="text-sm text-gray-500">
          Select any menu item from the sidebar to get started.
        </div>
      </div>
    </div>
  )
}

export default Welcome 