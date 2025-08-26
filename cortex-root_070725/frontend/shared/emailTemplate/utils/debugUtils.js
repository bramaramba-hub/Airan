// Debug utilities for email template module

// Global error handler to catch unhandled errors
export const setupGlobalErrorHandler = () => {
    console.log('DebugUtils: Setting up global error handler');
    
    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
        console.error('DebugUtils: Unhandled promise rejection:', event.reason);
        console.error('DebugUtils: Promise:', event.promise);
        console.error('DebugUtils: Stack trace:', event.reason?.stack);
    });

    // Handle uncaught errors
    window.addEventListener('error', (event) => {
        console.error('DebugUtils: Uncaught error:', event.error);
        console.error('DebugUtils: Error message:', event.message);
        console.error('DebugUtils: File:', event.filename);
        console.error('DebugUtils: Line:', event.lineno);
        console.error('DebugUtils: Column:', event.colno);
        console.error('DebugUtils: Stack trace:', event.error?.stack);
    });
};

// Validate API response structure
export const validateApiResponse = (response, endpoint) => {
    console.log(`DebugUtils: Validating API response for ${endpoint}:`, response);
    
    if (!response) {
        console.error(`DebugUtils: ${endpoint} - Response is null or undefined`);
        return false;
    }
    
    if (typeof response !== 'object') {
        console.error(`DebugUtils: ${endpoint} - Response is not an object:`, typeof response);
        return false;
    }
    
    if (!response.hasOwnProperty('data')) {
        console.error(`DebugUtils: ${endpoint} - Response missing 'data' property`);
        return false;
    }
    
    return true;
};

// Validate array data
export const validateArrayData = (data, name) => {
    console.log(`DebugUtils: Validating array data for ${name}:`, data);
    
    if (!Array.isArray(data)) {
        console.error(`DebugUtils: ${name} is not an array:`, typeof data, data);
        return false;
    }
    
    console.log(`DebugUtils: ${name} is valid array with ${data.length} items`);
    return true;
};

// Validate object data
export const validateObjectData = (data, name) => {
    console.log(`DebugUtils: Validating object data for ${name}:`, data);
    
    if (!data || typeof data !== 'object') {
        console.error(`DebugUtils: ${name} is not a valid object:`, typeof data, data);
        return false;
    }
    
    if (Array.isArray(data)) {
        console.error(`DebugUtils: ${name} is an array, expected object`);
        return false;
    }
    
    console.log(`DebugUtils: ${name} is valid object`);
    return true;
};

// Check for common issues that might cause ME[r] error
export const checkForCommonIssues = () => {
    console.log('DebugUtils: Checking for common issues...');
    
    // Check if Ant Design is properly loaded
    if (typeof window !== 'undefined') {
        if (!window.antd) {
            console.warn('DebugUtils: Ant Design not found in window object');
        }
        
        // Check for conflicting libraries
        if (window.ME) {
            console.error('DebugUtils: Found ME object in window - this might be the source of the error!');
            console.error('DebugUtils: ME object:', window.ME);
        }
        
        // Check for other potential conflicts
        const potentialConflicts = ['ME', 'M', 'E', 'mergeTags', 'merge'];
        potentialConflicts.forEach(key => {
            if (window[key] && typeof window[key] === 'function') {
                console.warn(`DebugUtils: Found function ${key} in window object:`, window[key]);
            }
        });
    }
    
    // Check React version
    if (typeof React !== 'undefined') {
        console.log('DebugUtils: React version:', React.version);
    }
    
    // Check for any global variables that might conflict
    console.log('DebugUtils: Global variables check completed');
};

// Log component lifecycle for debugging
export const logComponentLifecycle = (componentName, phase, data = null) => {
    console.log(`DebugUtils: [${componentName}] ${phase}`, data || '');
};

// Monitor state changes
export const monitorStateChange = (componentName, stateName, oldValue, newValue) => {
    console.log(`DebugUtils: [${componentName}] State change - ${stateName}:`, {
        old: oldValue,
        new: newValue,
        changed: oldValue !== newValue
    });
};

// Check for circular references in objects
export const checkCircularReferences = (obj, name = 'object') => {
    const seen = new WeakSet();
    
    const check = (obj, path = '') => {
        if (obj && typeof obj === 'object') {
            if (seen.has(obj)) {
                console.error(`DebugUtils: Circular reference detected in ${name} at path: ${path}`);
                return true;
            }
            seen.add(obj);
            
            for (const key in obj) {
                if (obj.hasOwnProperty(key)) {
                    const newPath = path ? `${path}.${key}` : key;
                    if (check(obj[key], newPath)) {
                        return true;
                    }
                }
            }
        }
        return false;
    };
    
    return check(obj);
};

// Initialize debug utilities
export const initializeDebugUtils = () => {
    console.log('DebugUtils: Initializing debug utilities...');
    setupGlobalErrorHandler();
    checkForCommonIssues();
    console.log('DebugUtils: Debug utilities initialized');
};

export default {
    setupGlobalErrorHandler,
    validateApiResponse,
    validateArrayData,
    validateObjectData,
    checkForCommonIssues,
    logComponentLifecycle,
    monitorStateChange,
    checkCircularReferences,
    initializeDebugUtils
}; 