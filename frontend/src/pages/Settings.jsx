import { motion } from 'framer-motion'
import { Settings as SettingsIcon, Palette, Sun, Moon, User, Camera, Trash2 } from 'lucide-react'
import useThemeStore from '../store/themeStore'
import useAuthStore from '../store/authStore'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { UPLOADS_URL } from '../lib/config'

const Settings = () => {
  const { theme, setTheme } = useThemeStore()
  const { user, uploadAvatar, updateProfile } = useAuthStore()
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false)

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme)
    toast.success('Theme updated')
  }

  const handlePhotoSelect = (file) => {
    // Validate file
    if (!file) return
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp']
    if (!validTypes.includes(file.type)) {
      toast.error('Please select a valid image file (JPEG, PNG, or WebP)')
      return
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB')
      return
    }

    // Revoke previous preview URL if present
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }

    // Create new preview URL
    const newPreviewUrl = URL.createObjectURL(file)
    setPreviewUrl(newPreviewUrl)
    setSelectedPhoto(file)
  }

  const handleCancelSelection = () => {
    setSelectedPhoto(null)
    // Revoke preview URL
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
    // Reset file input
    const fileInput = document.getElementById('photo-input')
    if (fileInput) {
      fileInput.value = ''
    }
  }

  // Revoke preview URL when component unmounts
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleUpdatePhoto = async () => {
    if (!selectedPhoto) return

    try {
      setIsUpdatingPhoto(true)
      console.log('Uploading photo:', selectedPhoto.name)
      const result = await uploadAvatar(selectedPhoto)
      console.log('Upload result:', result)
      if (result.success) {
        setSelectedPhoto(null)
        // Revoke preview URL
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl)
          setPreviewUrl(null)
        }
        // Reset file input
        const fileInput = document.getElementById('photo-input')
        if (fileInput) {
          fileInput.value = ''
        }
        console.log('User updated:', user)
      }
    } catch (error) {
      console.error('Error updating profile photo:', error)
      toast.error('Failed to update profile photo')
    } finally {
      setIsUpdatingPhoto(false)
    }
  }

  const handleRemovePhoto = async () => {
    try {
      setIsUpdatingPhoto(true)
      console.log('Removing photo, sending:', { profilePhoto: null })
      // Update profile to remove photo
      const result = await updateProfile({ profilePhoto: null })
      console.log('Remove photo result:', result)
      if (result.success) {
        setSelectedPhoto(null)
        // Revoke preview URL
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl)
          setPreviewUrl(null)
        }
        // Reset file input
        const fileInput = document.getElementById('photo-input')
        if (fileInput) {
          fileInput.value = ''
        }
      }
    } catch (error) {
      console.error('Error removing profile photo:', error)
      toast.error('Failed to remove profile photo')
    } finally {
      setIsUpdatingPhoto(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Settings</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Manage your account preferences and application settings
        </p>
      </div>

      <div className="space-y-6">
        {/* General Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="card"
        >
          <div className="card-header">
            <div className="flex items-center">
              <SettingsIcon className="h-5 w-5 text-gray-400 mr-2" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">General</h3>
            </div>
          </div>
          <div className="card-body space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Default Currency
                </label>
                <select className="input">
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="JPY">JPY (¥)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Date Format
                </label>
                <select className="input">
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Profile Photo */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="card"
        >
          <div className="card-header">
            <div className="flex items-center">
              <User className="h-5 w-5 text-gray-400 mr-2" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Profile Photo</h3>
            </div>
          </div>
          <div className="card-body space-y-6">
            <div className="flex items-center space-x-6">
              {/* Profile photo preview */}
              <div className="flex-shrink-0">
                <div className="relative">
                  {selectedPhoto && previewUrl ? (
                    // New photo preview
                    <div className="h-24 w-24 rounded-full overflow-hidden shadow-lg">
                      <img 
                        src={previewUrl}
                        alt="Preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : user?.profilePhoto ? (
                    // Current user photo
                    <div className="h-24 w-24 rounded-full overflow-hidden shadow-lg">
                      <img 
                        src={`${UPLOADS_URL}/${user.profilePhoto}`}
                        alt={user?.name || 'User'}
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                      <div className="h-24 w-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg" style={{ display: 'none' }}>
                        <span className="text-xl font-bold text-white">
                          {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    // Default avatar
                    <div className="h-24 w-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
                      <span className="text-xl font-bold text-white">
                        {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Photo controls */}
              <div className="flex-1 space-y-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                    {selectedPhoto ? 'New photo preview' : user?.profilePhoto ? 'Current photo' : 'No profile photo'}
                  </h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {selectedPhoto 
                      ? 'This is a preview of your new profile photo. Confirm to save.'
                      : user?.profilePhoto 
                        ? 'You can change or remove your current profile photo.' 
                        : 'Add a profile photo to personalize your account.'
                    }
                  </p>
                </div>

                <div className="flex items-center space-x-3">
                  {/* Select new photo */}
                  <button
                    onClick={() => document.getElementById('photo-input').click()}
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center space-x-2"
                  >
                    <Camera className="h-4 w-4" />
                    <span>Select Photo</span>
                  </button>
                  
                  {/* Confirm new photo */}
                  {selectedPhoto && (
                    <>
                      <button
                        onClick={handleUpdatePhoto}
                        disabled={isUpdatingPhoto}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                      >
                        <span>{isUpdatingPhoto ? 'Saving...' : 'Confirm Photo'}</span>
                      </button>
                      <button
                        onClick={handleCancelSelection}
                        disabled={isUpdatingPhoto}
                        className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  {/* Remove current photo */}
                  {user?.profilePhoto && !selectedPhoto && (
                    <button
                      onClick={handleRemovePhoto}
                      disabled={isUpdatingPhoto}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>{isUpdatingPhoto ? 'Removing...' : 'Remove Photo'}</span>
                    </button>
                  )}
                </div>

                {/* Hidden file input */}
                <input
                  id="photo-input"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      handlePhotoSelect(file);
                    }
                  }}
                  className="hidden"
                />

                {selectedPhoto && (
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <p className="text-sm text-blue-700 dark:text-blue-300">✅ New photo selected. Click "Confirm Photo" to save.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Appearance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="card"
        >
          <div className="card-header">
            <div className="flex items-center">
              <Palette className="h-5 w-5 text-gray-400 mr-2" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Appearance</h3>
            </div>
          </div>
          <div className="card-body">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                Theme
              </label>
              <div className="grid grid-cols-2 gap-4">
                {/* Light Theme */}
                <label 
                  className={`flex items-center p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                    theme === 'light' 
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' 
                      : 'border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                  onClick={() => handleThemeChange('light')}
                >
                  <input 
                    type="radio" 
                    name="theme" 
                    value="light" 
                    checked={theme === 'light'}
                    onChange={() => handleThemeChange('light')}
                    className="sr-only" 
                  />
                  <div className="flex items-center">
                    <div className={`p-2 rounded-lg mr-3 ${
                      theme === 'light' ? 'bg-primary-500 text-white' : 'bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300'
                    }`}>
                      <Sun className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">Light</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">Light theme</div>
                    </div>
                  </div>
                  {theme === 'light' && (
                    <div className="ml-auto">
                      <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                    </div>
                  )}
                </label>

                {/* Dark Theme */}
                <label 
                  className={`flex items-center p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                    theme === 'dark' 
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' 
                      : 'border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                  onClick={() => handleThemeChange('dark')}
                >
                  <input 
                    type="radio" 
                    name="theme" 
                    value="dark" 
                    checked={theme === 'dark'}
                    onChange={() => handleThemeChange('dark')}
                    className="sr-only" 
                  />
                  <div className="flex items-center">
                    <div className={`p-2 rounded-lg mr-3 ${
                      theme === 'dark' ? 'bg-primary-500 text-white' : 'bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300'
                    }`}>
                      <Moon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">Dark</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">Dark theme</div>
                    </div>
                  </div>
                  {theme === 'dark' && (
                    <div className="ml-auto">
                      <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                    </div>
                  )}
                </label>
              </div>
              
              {/* Theme Preview */}
              <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center text-xs text-gray-600 dark:text-gray-300">
                  <Palette className="h-4 w-4 mr-2" />
                  Current theme: <span className="font-medium ml-1">{theme === 'light' ? 'Light' : 'Dark'}</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Save Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9 }}
          className="flex justify-end"
        >
          <button className="btn btn-primary">Save</button>
        </motion.div>
      </div>
    </div>
  )
}

export default Settings