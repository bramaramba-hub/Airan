import axios from 'axios';
import api from './api'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

// Create axios instance with default config
const apiInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor
apiInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    // Add x-menu-id header if available
    try {
      const menuData = sessionStorage.getItem('menuData')
      if (menuData) {
        const parsed = JSON.parse(menuData)
        if (parsed.id) {
          config.headers['x-menu-id'] = parsed.id
        }
      }
    } catch (e) {
      // Ignore errors
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
apiInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', {
      config: error.config,
      response: error.response,
      data: error.response?.data,
      status: error.response?.status,
      url: error.config?.url,
      method: error.config?.method
    })

    if (error.response?.status === 401) {
      localStorage.clear()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Get current menu data from session storage
const getCurrentMenuData = () => {
  try {
    const menuData = sessionStorage.getItem('menuData')
    return menuData ? JSON.parse(menuData) : null
  } catch (error) {
    console.error('Error getting menu data from session:', error)
    return null
  }
}

/**
 * A dynamic API service for performing CRUD operations.
 * It uses a base endpoint provided at runtime, making it reusable
 * for any data model that follows a standard RESTful pattern.
 */
export const dynamicApi = {
  /**
   * Fetches a list of records.
   * @param {string} endpoint - The base API endpoint (e.g., '/crm/branches').
   * @param {object} [params] - Optional query parameters for filtering, pagination, etc.
   * @returns {Promise<object>} The API response data.
   */
  getAll: (endpoint, params) => {
    if (!endpoint) throw new Error('Endpoint is required for getAll')
    return apiInstance.get(endpoint, { params })
  },

  /**
   * Fetches a single record by its ID.
   * @param {string} endpoint - The base API endpoint.
   * @param {string|number} id - The ID of the record.
   * @returns {Promise<object>} The API response data.
   */
  getById: (endpoint, id) => {
    if (!endpoint) throw new Error('Endpoint is required for getById')
    return apiInstance.get(`${endpoint}/${id}`)
  },

  /**
   * Generic GET method for any endpoint.
   * @param {string} endpoint - The full API endpoint.
   * @param {object} [params] - Optional query parameters.
   * @returns {Promise<object>} The API response data.
   */
  get: (endpoint, params) => {
    if (!endpoint) throw new Error('Endpoint is required for get')
    return apiInstance.get(endpoint, { params })
  },

  /**
   * Creates a new record.
   * @param {string} endpoint - The base API endpoint.
   * @param {object} data - The data for the new record.
   * @returns {Promise<object>} The API response data.
   */
  create: (endpoint, data) => {
    if (!endpoint) throw new Error('Endpoint is required for create')
    return apiInstance.post(endpoint, data)
  },

  /**
   * Updates an existing record.
   * @param {string} endpoint - The base API endpoint.
   * @param {string|number} id - The ID of the record to update.
   * @param {object} data - The updated data.
   * @returns {Promise<object>} The API response data.
   */
  update: (endpoint, id, data) => {
    if (!endpoint) throw new Error('Endpoint is required for update')
    return apiInstance.put(`${endpoint}/${id}`, data)
  },

  /**
   * Deletes a single record by its ID.
   * @param {string} endpoint - The base API endpoint.
   * @param {string|number} id - The ID of the record to delete.
   * @returns {Promise<object>} The API response data.
   */
  delete: (endpoint, id) => {
    if (!endpoint) throw new Error('Endpoint is required for delete')
    return apiInstance.delete(`${endpoint}/${id}`)
  },
  
  /**
   * Deletes multiple records in a single request.
   * @param {string} endpoint - The base API endpoint.
   * @param {number[]} ids - An array of record IDs to delete.
   * @returns {Promise<object>} The API response data.
   */
  bulkDelete: (endpoint, ids) => {
    if (!endpoint) throw new Error('Endpoint is required for bulkDelete')
    // Use POST for bulk delete to match backend
    return apiInstance.post(`${endpoint}/bulk/delete`, ids)
  },

  bulkCreate: (endpoint, data) => {
    if (!endpoint) throw new Error('Endpoint is required for bulkCreate');
    return apiInstance.post(endpoint, data);
  },
}

// Backward compatibility functions for existing code
// These functions read the endpoint from sessionStorage

const getModuleFromPath = () => {
  const pathParts = window.location.pathname.split('/');
  // Correctly parse the module from URL like /crm/branches or /admin/users
  if (pathParts.length > 1 && pathParts[1]) {
    return pathParts[1]; // returns 'crm' or 'admin'
  }
  // Fallback for top-level pages
  return 'admin';
};

const getEndpoint = (menuData) => {
  if (!menuData || !menuData.api_endpoint) {
    // Return a default or throw an error, depends on desired handling for missing data
    throw new Error("Cannot construct endpoint without menuData containing an api_endpoint.");
  }

  let endpoint = menuData.api_endpoint;

  // If endpoint is already a full path (like /crm/branches), use it directly.
  if (endpoint.startsWith('/')) {
    // Optional: remove /api/ prefix if it ever gets included by mistake
    if (endpoint.startsWith('/api/')) {
      return endpoint.substring(4);
    }
    return endpoint;
  }

  // Otherwise, construct the path using the module code from the menu data.
  const module = menuData.module_code || 'admin'; // Fallback to 'admin'
  return `/${module}/${endpoint}`;
};

/**
 * @deprecated Use dynamicApi.getAll(endpoint, params) instead
 */
export const dynamicGet = async (params = {}) => {
  const menuData = JSON.parse(sessionStorage.getItem('menuData') || '{}')
  const endpoint = getEndpoint(menuData);
  return dynamicApi.getAll(endpoint, params)
}

/**
 * @deprecated Use dynamicApi.create(endpoint, data) instead
 */
export const dynamicCreate = async (data) => {
  const menuData = JSON.parse(sessionStorage.getItem('menuData') || '{}')
  const endpoint = getEndpoint(menuData);
  return dynamicApi.create(endpoint, data)
}

/**
 * @deprecated Use dynamicApi.update(endpoint, id, data) instead
 */
export const dynamicUpdate = async (id, data) => {
  const menuData = JSON.parse(sessionStorage.getItem('menuData') || '{}')
  const endpoint = getEndpoint(menuData);
  return dynamicApi.update(endpoint, id, data)
}

/**
 * @deprecated Use dynamicApi.delete(endpoint, id) instead
 */
export const dynamicDelete = async (id) => {
  const menuData = JSON.parse(sessionStorage.getItem('menuData') || '{}')
  const endpoint = getEndpoint(menuData);
  return dynamicApi.delete(endpoint, id)
}

export default dynamicApi 