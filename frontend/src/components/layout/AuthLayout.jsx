import { motion } from 'framer-motion'
import { TrendingUp, Shield, Brain, BarChart3 } from 'lucide-react'

const AuthLayout = ({ children }) => {
  const features = [
    {
      icon: TrendingUp,
      title: 'Smart Tracking',
      description: 'Automatically categorize and track your financial transactions with AI-powered insights.'
    },
    {
      icon: Brain,
      title: 'AI Insights',
      description: 'Get personalized financial advice and recommendations based on your spending patterns.'
    },
    {
      icon: BarChart3,
      title: 'Beautiful Analytics',
      description: 'Visualize your financial health with interactive charts and detailed reports.'
    },
    {
      icon: Shield,
      title: 'Secure & Private',
      description: 'Your financial data is protected with bank-level security and encryption.'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-success-50">
      <div className="flex min-h-screen">
        {/* Left side - Branding and Features */}
        <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary-600 to-primary-800">
            <div className="absolute inset-0 bg-black/20"></div>
            <div className="absolute inset-0 opacity-10">
              <div className="h-full w-full" style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                backgroundRepeat: 'repeat'
              }}></div>
            </div>
          </div>

          <div className="relative z-10 flex flex-col justify-center px-8 xl:px-12 text-white">
            {/* Logo and Brand */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-8"
            >
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center mr-4">
                  <TrendingUp className="h-7 w-7 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">AI Finance Tracker</h1>
                  <p className="text-primary-100">Smart Money Management</p>
                </div>
              </div>
            </motion.div>

            {/* Main Heading */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mb-8"
            >
              <h2 className="text-4xl xl:text-5xl font-bold leading-tight mb-4">
                Take Control of Your
                <span className="block text-yellow-300">Financial Future</span>
              </h2>
              <p className="text-xl text-primary-100 leading-relaxed">
                Harness the power of AI to understand your spending, optimize your budget, 
                and achieve your financial goals with intelligent insights.
              </p>
            </motion.div>

            {/* Features Grid */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="grid grid-cols-1 xl:grid-cols-2 gap-6"
            >
              {features.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.6 + index * 0.1 }}
                  className="flex items-start space-x-3"
                >
                  <div className="flex-shrink-0 h-10 w-10 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <feature.icon className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white mb-1">{feature.title}</h3>
                    <p className="text-sm text-primary-100 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </motion.div>


          </div>
        </div>

        {/* Right side - Auth Form */}
        <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-8 xl:px-12 py-12">
          <div className="w-full max-w-md mx-auto">
            {/* Mobile Logo */}
            <div className="lg:hidden text-center mb-8">
              <div className="inline-flex items-center">
                <div className="h-10 w-10 rounded-xl bg-primary-600 flex items-center justify-center mr-3">
                  <TrendingUp className="h-6 w-6 text-white" />
                </div>
                <div className="text-left">
                  <h1 className="text-xl font-bold text-gray-900">AI Finance Tracker</h1>
                  <p className="text-sm text-gray-600">Smart Money Management</p>
                </div>
              </div>
            </div>

            {/* Auth Content */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="bg-white rounded-2xl shadow-strong p-8 border border-gray-100"
            >
              {children}
            </motion.div>

            {/* Footer removed */}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AuthLayout 