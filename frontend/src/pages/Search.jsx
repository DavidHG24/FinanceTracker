import { useState } from 'react'
import { motion } from 'framer-motion'
import { Search as SearchIcon, Filter, Calendar, DollarSign, Tag } from 'lucide-react'

const Search = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFilter, setSelectedFilter] = useState('all')

  const searchResults = [
    {
      id: 1,
      type: 'transaction',
      title: 'Starbucks Coffee',
      amount: '- $4.50',
      date: '2024-01-28',
      category: 'Food & Drink'
    },
    {
      id: 2,
      type: 'transaction',
      title: 'Salary Deposit',
      amount: '+ $2,500.00',
      date: '2024-01-26',
      category: 'Income'
    },
    {
      id: 3,
      type: 'transaction',
      title: 'Electric Bill',
      amount: '- $125.30',
      date: '2024-01-25',
      category: 'Utilities'
    }
  ]

  const filters = [
    { key: 'all', label: 'All Results', icon: SearchIcon },
    { key: 'transactions', label: 'Transactions', icon: DollarSign },
    { key: 'categories', label: 'Categories', icon: Tag },
    { key: 'recent', label: 'Recent', icon: Calendar }
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Search</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Find transactions, categories, and financial data
        </p>
      </div>

      {/* Search Bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="stat-card mb-6"
      >
        <div className="relative">
          <SearchIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search transactions, merchants, categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-4 text-lg bg-transparent border-none focus:outline-none focus:ring-0"
          />
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="flex flex-wrap gap-3 mb-8"
      >
        {filters.map((filter) => (
          <button
            key={filter.key}
            onClick={() => setSelectedFilter(filter.key)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
              selectedFilter === filter.key
                ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-700'
                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
            } border`}
          >
            <filter.icon className="w-4 h-4" />
            <span className="text-sm font-medium">{filter.label}</span>
          </button>
        ))}
      </motion.div>

      {/* Search Results */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="space-y-4"
      >
        {searchQuery ? (
          <>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Results for "{searchQuery}"
              </h3>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {searchResults.length} results found
              </span>
            </div>
            
            {searchResults.map((result) => (
              <motion.div
                key={result.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
                className="stat-card hover:shadow-lg transition-shadow cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
                      <DollarSign className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">{result.title}</h4>
                      <div className="flex items-center space-x-3 mt-1">
                        <span className="text-xs text-gray-500 dark:text-gray-400">{result.date}</span>
                        <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-2 py-1 rounded">
                          {result.category}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className={`font-semibold ${
                    result.amount.startsWith('+') ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {result.amount}
                  </div>
                </div>
              </motion.div>
            ))}
          </>
        ) : (
          /* Empty State */
          <div className="stat-card text-center py-12">
            <SearchIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Start searching
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              Type in the search box above to find transactions, merchants, or categories
            </p>
            
            {/* Quick Search Suggestions */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-2xl mx-auto">
              {['Starbucks', 'Grocery', 'Bills', 'Salary'].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => setSearchQuery(suggestion)}
                  className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                >
                  <span className="text-sm text-gray-700 dark:text-gray-300">{suggestion}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {/* Advanced Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="mt-8"
      >
        <button className="flex items-center space-x-2 text-primary-600 hover:text-primary-700 font-medium">
          <Filter className="w-4 h-4" />
          <span>Advanced Search Options</span>
        </button>
      </motion.div>
    </div>
  )
}

export default Search