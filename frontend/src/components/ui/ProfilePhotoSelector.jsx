import { useState, useRef } from 'react'
import { Camera, X, Upload } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const ProfilePhotoSelector = ({ 
  onPhotoSelect, 
  currentPhoto = null, 
  size = 'large',
  className = '' 
}) => {
  const [preview, setPreview] = useState(currentPhoto)
  const [isHovered, setIsHovered] = useState(false)
  const fileInputRef = useRef(null)

  const sizeClasses = {
    small: 'h-16 w-16',
    medium: 'h-20 w-20',
    large: 'h-24 w-24',
    xlarge: 'h-32 w-32'
  }

  const iconSizes = {
    small: 'h-4 w-4',
    medium: 'h-5 w-5',
    large: 'h-6 w-6',
    xlarge: 'h-8 w-8'
  }

  const handleFileSelect = (event) => {
    const file = event.target.files[0]
    if (file) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp']
      if (!validTypes.includes(file.type)) {
        alert('Please select a valid image file (JPEG, PNG, or WebP)')
        return
      }

      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB')
        return
      }

      // Create preview
      const reader = new FileReader()
      reader.onload = (e) => {
        setPreview(e.target.result)
        onPhotoSelect(file)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleRemovePhoto = () => {
    setPreview(null)
    onPhotoSelect(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className={`relative inline-block ${className}`}>
      <div
        className={`${sizeClasses[size]} rounded-full overflow-hidden cursor-pointer transition-all duration-200 ${
          isHovered ? 'ring-4 ring-blue-200 dark:ring-blue-800' : 'ring-2 ring-gray-200 dark:ring-gray-700'
        }`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={handleClick}
      >
        {preview ? (
          <img
            src={preview}
            alt="Profile preview"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 flex items-center justify-center">
            <Camera className={`${iconSizes[size]} text-gray-500 dark:text-gray-400`} />
          </div>
        )}
        
        {/* Overlay on hover */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center"
            >
              <Upload className={`${iconSizes[size]} text-white`} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Remove button */}
      {preview && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={handleRemovePhoto}
          className="absolute -top-2 -right-2 h-6 w-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow-lg transition-colors duration-200"
        >
          <X className="h-3 w-3" />
        </motion.button>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
    </div>
  )
}

export default ProfilePhotoSelector 