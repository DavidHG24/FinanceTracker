import axios from 'axios'
import toast from 'react-hot-toast'

// Create axios instance
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  // Add retry configuration
  retry: 3,
  retryDelay: 1000,
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add loading state if needed
    if (config.showLoading !== false) {
      // Could dispatch loading action here
      console.log(`Making ${config.method?.toUpperCase()} request to ${config.url}`)
    }
    
    return config
  },
  (error) => {
    console.error('Request error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Hide loading state
    return response
  },
  async (error) => {
    const originalRequest = error.config

    // Handle different error scenarios
    if (error.response) {
      const { status, data } = error.response

      switch (status) {
        case 401:
          // Unauthorized - token expired or invalid
          if (!originalRequest._retry && originalRequest.url !== '/auth/refresh') {
            originalRequest._retry = true
            
            try {
              // Try to refresh token
              const refreshResponse = await api.post('/auth/refresh')
              const { token } = refreshResponse.data
              
              // Update token in headers
              api.defaults.headers.common['Authorization'] = `Bearer ${token}`
              originalRequest.headers['Authorization'] = `Bearer ${token}`
              
              // Retry original request
              return api(originalRequest)
            } catch (refreshError) {
              // Refresh failed, redirect to login
              console.error('Token refresh failed:', refreshError)
              
              // Clear auth data
              localStorage.removeItem('auth-storage')
              delete api.defaults.headers.common['Authorization']
              
              // Redirect to login page
              if (window.location.pathname !== '/login') {
                window.location.href = '/login'
              }
              
              toast.error('Session expired. Please login again.')
              return Promise.reject(refreshError)
            }
          }
          break

        case 403:
          // Forbidden
          toast.error('Access denied. You don\'t have permission for this action.')
          break

        case 404:
          // Not found
          if (originalRequest.showNotFoundError !== false) {
            toast.error('Requested resource not found.')
          }
          break

        case 422:
          // Validation errors
          if (data.errors && Array.isArray(data.errors)) {
            data.errors.forEach(err => {
              toast.error(err.msg || err.message || 'Validation error')
            })
          } else {
            toast.error(data.message || 'Validation failed')
          }
          break

        case 429:
          // Rate limit exceeded
          console.warn('Rate limit exceeded, retrying in 5 seconds...')
          toast.error('Too many requests. Please wait a moment and try again.')
          
          // Wait 5 seconds before allowing new requests
          await new Promise(resolve => setTimeout(resolve, 5000))
          break

        case 500:
          // Server error
          toast.error('Server error. Please try again later.')
          break

        default:
          // Other errors
          if (originalRequest.showGenericError !== false) {
            toast.error(data.message || 'An unexpected error occurred')
          }
      }
    } else if (error.request) {
      // Network error
      console.error('Network error:', error.request)
      toast.error('Network error. Please check your connection.')
    } else {
      // Other error
      console.error('Error:', error.message)
      toast.error('An unexpected error occurred')
    }

    return Promise.reject(error)
  }
)

// API helper functions
export const apiHelpers = {
  // Auth endpoints
  auth: {
    login: (credentials) => api.post('/auth/login', credentials),
    register: (userData) => api.post('/auth/register', userData),
    logout: () => api.post('/auth/logout'),
    refresh: () => api.post('/auth/refresh'),
    getProfile: () => api.get('/auth/me'),
    updateProfile: (updates) => api.put('/auth/profile', updates),
    changePassword: (passwords) => api.put('/auth/change-password', passwords),
  },

  // Transaction endpoints
  transactions: {
    getAll: (params) => api.get('/transactions', { params }),
    getById: (id) => api.get(`/transactions/${id}`),
    create: (transaction) => api.post('/transactions', transaction),
    update: (id, updates) => api.put(`/transactions/${id}`, updates),
    delete: (id) => api.delete(`/transactions/${id}`),
    bulkCreate: (transactions) => api.post('/transactions/bulk', { transactions }),
    getSummary: (params) => api.get('/transactions/summary/overview', { params }),
    search: (params) => api.get('/transactions/search', { params }),
  },

  // Analytics endpoints
  analytics: {
    getDashboard: () => api.get('/analytics/dashboard'),
    getSpendingTrends: (params) => api.get('/analytics/spending-trends', { params }),
    getCategoryBreakdown: (params) => api.get('/analytics/category-breakdown', { params }),
    getCashFlow: (params) => api.get('/analytics/cash-flow', { params }),
    getAccountBalances: () => api.get('/analytics/account-balances'),
    exportData: (params) => api.get('/analytics/export', { params }),
    debugCategories: () => api.get('/analytics/debug-categories'),
  },

  // AI endpoints
  ai: {
    categorizeTransaction: (data) => api.post('/ai/categorize', data),
    getInsights: (params) => api.post('/ai/insights', {}, { params }),
    getBudgetRecommendations: () => api.post('/ai/budget-recommendations'),
    askQuestion: (question) => api.post('/ai/ask', { question }),
    getAllTransactions: () => api.get('/ai/all-transactions'),
    getSavedResponses: (params) => api.get('/ai/saved-responses', { params }),
  },

  // Payable accounts endpoints
  payableAccounts: {
    getAll: (params) => api.get('/payable-accounts', { params }),
    create: (data) => api.post('/payable-accounts', data),
    update: (id, data) => api.put(`/payable-accounts/${id}`, data),
    delete: (id) => api.delete(`/payable-accounts/${id}`),
    addPayment: (id, data) => api.post(`/payable-accounts/${id}/payment`, data),
    getStats: () => api.get('/payable-accounts/stats')
  },
}

// Utility functions
export const createFormData = (data) => {
  const formData = new FormData()
  
  Object.keys(data).forEach(key => {
    const value = data[key]
    if (value instanceof File) {
      formData.append(key, value)
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => {
        if (typeof item === 'object') {
          formData.append(`${key}[${index}]`, JSON.stringify(item))
        } else {
          formData.append(`${key}[${index}]`, item)
        }
      })
    } else if (typeof value === 'object' && value !== null) {
      formData.append(key, JSON.stringify(value))
    } else if (value !== null && value !== undefined) {
      formData.append(key, value)
    }
  })
  
  return formData
}

export const downloadFile = async (url, filename) => {
  try {
    const response = await api.get(url, {
      responseType: 'blob',
      showGenericError: false,
    })
    
    const blob = new Blob([response.data])
    const link = document.createElement('a')
    link.href = window.URL.createObjectURL(blob)
    link.download = filename
    link.click()
    
    window.URL.revokeObjectURL(link.href)
    toast.success('File downloaded successfully')
  } catch (error) {
    console.error('Download error:', error)
    toast.error('Failed to download file')
  }
}

export default api 