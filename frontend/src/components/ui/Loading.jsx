import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'

const Loading = ({ 
  size = 'md', 
  text = '', 
  className = '',
  fullScreen = false,
  overlay = false 
}) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6', 
    lg: 'h-8 w-8',
    xl: 'h-12 w-12'
  }

  const textSizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl'
  }

  const spinnerComponent = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`flex flex-col items-center justify-center ${className}`}
    >
      <Loader2 
        className={`${sizeClasses[size]} text-primary-600 animate-spin`}
      />
      {text && (
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`mt-3 text-gray-600 ${textSizeClasses[size]}`}
        >
          {text}
        </motion.p>
      )}
    </motion.div>
  )

  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white z-50">
        {spinnerComponent}
      </div>
    )
  }

  if (overlay) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm z-10">
        {spinnerComponent}
      </div>
    )
  }

  return spinnerComponent
}

// Skeleton Loading Component
export const Skeleton = ({ 
  className = '', 
  width = 'w-full', 
  height = 'h-4',
  rounded = 'rounded' 
}) => (
  <div 
    className={`${width} ${height} ${rounded} bg-gray-200 animate-pulse ${className}`}
  />
)

// Card Skeleton
export const CardSkeleton = ({ lines = 3, className = '' }) => (
  <div className={`card ${className}`}>
    <div className="card-body">
      <Skeleton height="h-6" width="w-3/4" className="mb-4" />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton 
          key={i}
          height="h-4" 
          width={i === lines - 1 ? 'w-1/2' : 'w-full'}
          className="mb-2"
        />
      ))}
    </div>
  </div>
)

// Table Skeleton
export const TableSkeleton = ({ rows = 5, columns = 4, className = '' }) => (
  <div className={`overflow-hidden ${className}`}>
    <table className="min-w-full">
      <thead className="bg-gray-50">
        <tr>
          {Array.from({ length: columns }).map((_, i) => (
            <th key={i} className="px-6 py-3">
              <Skeleton height="h-4" width="w-20" />
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="bg-white divide-y divide-gray-200">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <tr key={rowIndex}>
            {Array.from({ length: columns }).map((_, colIndex) => (
              <td key={colIndex} className="px-6 py-4">
                <Skeleton 
                  height="h-4" 
                  width={colIndex === 0 ? 'w-32' : 'w-16'} 
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

// Chart Skeleton
export const ChartSkeleton = ({ height = 'h-64', className = '' }) => (
  <div className={`card ${className}`}>
    <div className="card-header">
      <Skeleton height="h-6" width="w-32" />
    </div>
    <div className="card-body">
      <div className={`${height} bg-gray-100 rounded flex items-end justify-around p-4`}>
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className={`bg-gray-200 w-8 rounded-t animate-pulse`}
            style={{ 
              height: `${Math.random() * 60 + 20}%`,
              animationDelay: `${i * 0.1}s`
            }}
          />
        ))}
      </div>
    </div>
  </div>
)

export default Loading 