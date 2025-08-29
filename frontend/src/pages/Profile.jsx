import { motion } from 'framer-motion'
import { User, Mail, Calendar, Edit, Camera } from 'lucide-react'
import useAuthStore from '../store/authStore'
import ProfilePhotoSelector from '../components/ui/ProfilePhotoSelector'

const Profile = () => {
  const { user, uploadAvatar } = useAuthStore()

  const handlePhotoSelect = async (file) => {
    if (file) {
      await uploadAvatar(file)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your personal information and account details
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Overview */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-1"
        >
          <div className="card">
            <div className="card-body text-center">
              <div className="mb-4">
                <ProfilePhotoSelector
                  onPhotoSelect={handlePhotoSelect}
                  currentPhoto={user?.avatar ? `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${user.avatar}` : null}
                  size="large"
                  className="mx-auto"
                />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-1">
                {user?.name || 'User Name'}
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                {user?.email || 'user@example.com'}
              </p>
              <div className="flex items-center justify-center text-sm text-gray-500 mb-4">
                <Calendar className="h-4 w-4 mr-1" />
                Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Recently'}
              </div>
              <div className="space-y-2">
                <div className="badge badge-primary w-full justify-center">
                  {user?.subscription?.plan?.toUpperCase() || 'FREE'} Plan
                </div>
                {user?.subscription?.plan === 'free' && (
                  <button className="btn btn-primary btn-sm w-full">
                    Upgrade to Pro
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Profile Details */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-2"
        >
          <div className="space-y-6">
            {/* Personal Information */}
            <div className="card">
              <div className="card-header">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <User className="h-5 w-5 text-gray-400 mr-2" />
                    <h3 className="text-lg font-medium text-gray-900">Personal Information</h3>
                  </div>
                  <button className="btn btn-outline btn-sm">
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </button>
                </div>
              </div>
              <div className="card-body">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name
                    </label>
                    <input
                      type="text"
                      className="input"
                      defaultValue={user?.name || ''}
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      className="input"
                      defaultValue={user?.email || ''}
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      className="input"
                      placeholder="Add phone number"
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      className="input"
                      readOnly
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Account Information */}
            <div className="card">
              <div className="card-header">
                <div className="flex items-center">
                  <Mail className="h-5 w-5 text-gray-400 mr-2" />
                  <h3 className="text-lg font-medium text-gray-900">Account Information</h3>
                </div>
              </div>
              <div className="card-body">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">Email Verification</h4>
                      <p className="text-sm text-gray-500">Your email address is verified</p>
                    </div>
                    <div className="badge badge-success">Verified</div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">Two-Factor Authentication</h4>
                      <p className="text-sm text-gray-500">Add an extra layer of security</p>
                    </div>
                    <button className="btn btn-outline btn-sm">Enable</button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">Password</h4>
                      <p className="text-sm text-gray-500">Last changed 3 months ago</p>
                    </div>
                    <button className="btn btn-outline btn-sm">Change</button>
                  </div>
                </div>
              </div>
            </div>

            {/* Subscription */}
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-medium text-gray-900">Subscription</h3>
              </div>
              <div className="card-body">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">Current Plan</h4>
                    <p className="text-sm text-gray-500">
                      {user?.subscription?.plan === 'free' ? 'Free plan with basic features' : `${user?.subscription?.plan} plan with advanced features`}
                    </p>
                  </div>
                  <div className="badge badge-primary">
                    {user?.subscription?.plan?.toUpperCase() || 'FREE'}
                  </div>
                </div>
                {user?.subscription?.plan === 'free' && (
                  <div className="bg-gradient-to-r from-primary-50 to-success-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Upgrade to Pro</h4>
                    <p className="text-sm text-gray-600 mb-3">
                      Unlock unlimited AI insights, advanced analytics, and priority support.
                    </p>
                    <button className="btn btn-primary btn-sm">
                      Upgrade Now
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default Profile