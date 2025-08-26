import axios from 'axios';

// Create axios instance with default config
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to handle auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', {
      config: error.config,
      response: error.response,
      data: error.response?.data,
      status: error.response?.status,
      url: error.config?.url,
      method: error.config?.method
    });

    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Authentication endpoints
export const auth = {
  login: (credentials) => api.post('/admin/auth/login', credentials),
  logout: () => api.post('/admin/auth/logout'),
};

// Password management
export const changePassword = (data) => api.post('/admin/auth/change-password', data);
export const requestPasswordReset = (data) => api.post('/admin/request-password-reset', data);
export const resetPassword = (data) => api.post('/admin/reset-password', data);

// Session management - Get user menu for navigation
export const getUserMenu = () => api.get('/admin/menu-items/user-menu');

export default api; 