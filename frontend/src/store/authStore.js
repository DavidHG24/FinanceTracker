import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import toast from 'react-hot-toast'
import api from '../lib/api'

const useAuthStore = create(
  persist(
    (set, get) => ({
      // State
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Actions
      setUser: (user) => {
        set({ user, isAuthenticated: true })
      },

      setToken: (token) => {
        set({ token })
        if (token) {
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
        } else {
          delete api.defaults.headers.common['Authorization']
        }
      },

      login: async (email, password) => {
        try {
          set({ isLoading: true, error: null })
          
          const response = await api.post('/auth/login', { email, password })
          const { token, user } = response.data
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })
          
          // Set token for future requests
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
          
          toast.success(`Welcome back, ${user.name}!`)
          return { success: true }
        } catch (error) {
          const message = error.response?.data?.message || 'Login failed'
          set({ error: message, isLoading: false })
          toast.error(message)
          return { success: false, error: message }
        }
      },

      register: async (name, email, password, profilePhoto = null) => {
        try {
          set({ isLoading: true, error: null })
          
          const response = await api.post('/auth/register', { name, email, password })
          const { token, user } = response.data
          
          // If profile photo was provided, upload it
          if (profilePhoto) {
            try {
              const formData = new FormData()
              formData.append('avatar', profilePhoto)
              
              await api.post('/auth/avatar', formData, {
                headers: {
                  'Content-Type': 'multipart/form-data'
                }
              })
            } catch (uploadError) {
              console.warn('Profile photo upload failed:', uploadError)
              // Don't fail registration if photo upload fails
            }
          }
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })
          
          // Set token for future requests
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
          
          toast.success(`Welcome, ${user.name}!`)
          return { success: true }
        } catch (error) {
          const message = error.response?.data?.message || 'Registration failed'
          set({ error: message, isLoading: false })
          toast.error(message)
          return { success: false, error: message }
        }
      },

      logout: async () => {
        try {
          // Call logout endpoint (optional)
          await api.post('/auth/logout')
        } catch (error) {
          // Ignore logout API errors
          console.warn('Logout API call failed:', error)
        } finally {
          // Clear auth state
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            error: null
          })
          
          // Clear token from API defaults
          delete api.defaults.headers.common['Authorization']
          
          toast.success('Logged out successfully')
        }
      },

      refreshToken: async () => {
        try {
          const response = await api.post('/auth/refresh')
          const { token } = response.data
          
          set({ token })
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
          
          return { success: true }
        } catch (error) {
          // If refresh fails, logout user
          get().logout()
          return { success: false }
        }
      },

      updateProfile: async (updates) => {
        try {
          set({ isLoading: true, error: null })
          
          const response = await api.put('/auth/profile', updates)
          const { user } = response.data
          
          set({
            user,
            isLoading: false,
            error: null
          })
          
          toast.success('Profile updated successfully')
          return { success: true }
        } catch (error) {
          const message = error.response?.data?.message || 'Profile update failed'
          set({ error: message, isLoading: false })
          toast.error(message)
          return { success: false, error: message }
        }
      },

      uploadAvatar: async (file) => {
        try {
          set({ isLoading: true, error: null })
          
          const formData = new FormData()
          formData.append('avatar', file)
          
          const response = await api.post('/auth/avatar', formData, {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          })
          
          const { user } = response.data
          
          set({
            user,
            isLoading: false,
            error: null
          })
          
          toast.success('Profile photo updated successfully')
          return { success: true }
        } catch (error) {
          const message = error.response?.data?.message || 'Avatar upload failed'
          set({ error: message, isLoading: false })
          toast.error(message)
          return { success: false, error: message }
        }
      },

      changePassword: async (currentPassword, newPassword) => {
        try {
          set({ isLoading: true, error: null })
          
          await api.put('/auth/change-password', {
            currentPassword,
            newPassword
          })
          
          set({ isLoading: false, error: null })
          toast.success('Password changed successfully')
          return { success: true }
        } catch (error) {
          const message = error.response?.data?.message || 'Password change failed'
          set({ error: message, isLoading: false })
          toast.error(message)
          return { success: false, error: message }
        }
      },

      clearError: () => {
        set({ error: null })
      },

      // Initialize auth on app start
      initializeAuth: () => {
        const { token } = get()
        if (token) {
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
          // Optionally verify token validity
          get().refreshToken()
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
)

export default useAuthStore 