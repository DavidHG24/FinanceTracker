// Centralized client-side config for API and asset URLs

// Example: VITE_API_URL can be 'http://localhost:5000/api' or a full URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

// Compute origin without trailing '/api'
export const API_ORIGIN = API_BASE_URL.replace(/\/?api\/?$/, '')

// Public uploads URL served by backend server.js at app.use('/uploads', express.static('uploads'))
export const UPLOADS_URL = `${API_ORIGIN}/uploads`

export default {
  API_BASE_URL,
  API_ORIGIN,
  UPLOADS_URL,
}


