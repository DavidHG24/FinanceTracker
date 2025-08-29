import { motion } from 'framer-motion'
import { 
  HelpCircle, 
  MessageCircle, 
  Book, 
  Video, 
  Mail, 
  Phone,
  Search,
  ChevronRight
} from 'lucide-react'

const Help = () => {
  const helpCategories = [
    {
      title: 'Getting Started',
      description: 'Learn the basics of using AI Finance Tracker',
      icon: Book,
      articles: 5
    },
    {
      title: 'Transactions',
      description: 'Managing and organizing your financial transactions',
      icon: MessageCircle,
      articles: 8
    },
    {
      title: 'AI Features',
      description: 'Understanding AI insights and recommendations',
      icon: HelpCircle,
      articles: 6
    },
    {
      title: 'Account Settings',
      description: 'Managing your profile and preferences',
      icon: Video,
      articles: 4
    }
  ]

  const popularArticles = [
    'How to connect your bank account',
    'Understanding AI-powered categorization',
    'Setting up budget alerts',
    'Exporting your financial data',
    'Managing multiple wallets'
  ]

  const contactOptions = [
    {
      title: 'Live Chat',
      description: 'Get instant help from our support team',
      icon: MessageCircle,
      availability: 'Available 24/7',
      action: 'Start Chat'
    },
    {
      title: 'Email Support',
      description: 'Send us a detailed message',
      icon: Mail,
      availability: 'Response within 24 hours',
      action: 'Send Email'
    },
    {
      title: 'Phone Support',
      description: 'Speak directly with our experts',
      icon: Phone,
      availability: 'Mon-Fri, 9AM-6PM',
      action: 'Call Now'
    }
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center mb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Help Center</h1>
          <p className="text-lg text-gray-600 mb-8">
            Find answers to your questions and get the most out of AI Finance Tracker
          </p>
          
          {/* Search Bar */}
          <div className="max-w-2xl mx-auto">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search for help articles..."
                className="w-full pl-12 pr-4 py-4 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 shadow-sm"
              />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Help Categories */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12"
      >
        {helpCategories.map((category, index) => (
          <div key={index} className="stat-card hover:shadow-lg transition-all cursor-pointer group">
            <div className="text-center">
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mx-auto mb-4 group-hover:bg-primary-200 transition-colors">
                <category.icon className="w-6 h-6 text-primary-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">{category.title}</h3>
              <p className="text-sm text-gray-600 mb-3">{category.description}</p>
              <span className="text-xs text-primary-600 font-medium">
                {category.articles} articles
              </span>
            </div>
          </div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Popular Articles */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7 }}
          className="stat-card"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Popular Articles</h3>
          <div className="space-y-3">
            {popularArticles.map((article, index) => (
              <div key={index} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer group">
                <span className="text-gray-700 group-hover:text-primary-600 transition-colors">
                  {article}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-primary-600 transition-colors" />
              </div>
            ))}
          </div>
        </motion.div>

        {/* Contact Support */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7 }}
          className="stat-card"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Contact Support</h3>
          <div className="space-y-4">
            {contactOptions.map((option, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4 hover:border-primary-200 transition-colors">
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <option.icon className="w-5 h-5 text-primary-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 mb-1">{option.title}</h4>
                    <p className="text-sm text-gray-600 mb-2">{option.description}</p>
                    <p className="text-xs text-gray-500 mb-3">{option.availability}</p>
                    <button className="btn btn-outline btn-sm">
                      {option.action}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* FAQ Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="mt-12"
      >
        <div className="stat-card">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Frequently Asked Questions</h3>
          <div className="space-y-4">
            {[
              'How do I connect my bank account?',
              'Is my financial data secure?',
              'How does the AI categorization work?',
              'Can I export my transaction data?',
              'How do I set up budget alerts?'
            ].map((question, index) => (
              <div key={index} className="border-b border-gray-200 pb-4 last:border-b-0 last:pb-0">
                <button className="flex items-center justify-between w-full text-left">
                  <span className="font-medium text-gray-900">{question}</span>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default Help