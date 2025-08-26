import { useState, useEffect, Suspense } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { dynamicApi } from '@/services/dynamicApi';
import { loadComponent } from '@/utils/componentLoader';
import ErrorBoundary from './ErrorBoundary';

// Loading spinner component
const LoadingSpinner = () => (
  <div className="flex items-center justify-center h-full">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
  </div>
);

// Error message component
const ErrorMessage = ({ message }) => (
  <div className="flex items-center justify-center h-full">
    <div className="text-red-600 text-center">
      <h2 className="text-xl font-semibold mb-2">Error</h2>
      <p>{message}</p>
    </div>
  </div>
);

function DynamicRoute() {
  console.log('🎬 DynamicRoute component rendered for path:', window.location.pathname);
  
  const [routeData, setRouteData] = useState({
    Component: null,
    menuItem: null,
  });
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const loadRouteComponent = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Get current path without leading slash
        let currentPath = location.pathname.replace(/^\//, '');
        
        // If path is empty (root), redirect to a default page
        if (currentPath === '') {
          currentPath = 'admin/welcome';
        }
        
        // Fetch menu items to find the matching route using dynamicApi
        const response = await dynamicApi.getAll('/admin/menu-items');
        const menuItem = response.data.find(item => 
          item.route?.replace(/^\//, '') === currentPath && !item.parent_menu_flag
        );

        if (!menuItem || !menuItem.file_path) {
          throw new Error(`No component found for route: ${currentPath}`);
        }

        // Load the component
        console.log('🔍 DEBUG: Loading component with file_path:', menuItem.file_path);
        const DynamicComponent = await loadComponent(menuItem.file_path);
        console.log('🔍 DEBUG: Component loaded:', DynamicComponent);
        console.log('🔍 DEBUG: Component name:', DynamicComponent?.name);
        setRouteData({ Component: DynamicComponent, menuItem: menuItem });
        setError(null);
      } catch (err) {
        console.error('Error loading component:', err);
        setError(err.message || 'Failed to load the requested page');
        setRouteData({ Component: null, menuItem: null });
      } finally {
        setIsLoading(false);
      }
    };

    loadRouteComponent();
  }, [location.pathname]);

  const { Component, menuItem } = routeData;

  if (error) {
    return <ErrorMessage message={error} />;
  }

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!Component) {
    return <ErrorMessage message="Component not found or failed to load" />;
  }

  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingSpinner />}>
        {process.env.NODE_ENV === 'development' && (
          <div style={{ 
            position: 'fixed', 
            top: '10px', 
            right: '10px', 
            backgroundColor: '#f0f0f0', 
            padding: '10px', 
            borderRadius: '4px', 
            fontSize: '12px', 
            zIndex: 9999,
            maxWidth: '300px',
            border: '1px solid #ccc'
          }}>
            <strong>Debug Info:</strong><br />
            Route: {location.pathname}<br />
            Component: {Component?.name || 'Unknown'}<br />
            Menu Item: {menuItem?.title || 'None'}
          </div>
        )}
        <Component menuItem={menuItem} />
      </Suspense>
    </ErrorBoundary>
  );
}

export default DynamicRoute; 