import { motion } from 'framer-motion'
import { Plus, Search, Filter, Download } from 'lucide-react'
import api from '../lib/api'
import toast from 'react-hot-toast'

const Transactions = () => {
  // Function to export transactions to Excel
  const handleExportExcel = async () => {
    try {
      const response = await api.get('/transactions/export/excel', {
        responseType: 'blob'
      })
      
      // Create blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      
      // Get filename from response headers or use default
      const contentDisposition = response.headers['content-disposition']
      let filename = `transactions_${new Date().toISOString().split('T')[0]}.xlsx`
      
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/)
        if (filenameMatch) filename = filenameMatch[1]
      }
      
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      
      // Clean up
      link.remove()
      window.URL.revokeObjectURL(url)
      
      toast.success('Transactions exported successfully!')
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export transactions')
    }
  }
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Transactions</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Manage and track your financial transactions
            </p>
          </div>
          <div className="flex space-x-3">
            <button 
              onClick={handleExportExcel}
              className="btn btn-outline"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Excel
            </button>
            <button className="btn btn-primary">
              <Plus className="h-4 w-4 mr-2" />
              Add Transaction
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="card mb-6"
      >
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search transactions..."
                className="input pl-10"
              />
            </div>
            <select className="input">
              <option value="">All Categories</option>
              <option value="food">Food</option>
              <option value="transport">Transport</option>
              <option value="shopping">Shopping</option>
              <option value="utilities">Utilities</option>
            </select>
            <select className="input">
              <option value="">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="transfer">Transfer</option>
            </select>
            <button className="btn btn-outline">
              <Filter className="h-4 w-4 mr-2" />
              More Filters
            </button>
          </div>
        </div>
      </motion.div>

      {/* Transactions Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="card"
      >
        <div className="card-body p-0">
          <div className="overflow-x-auto">
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <Plus className="h-12 w-12 mx-auto" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No transactions yet
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                Get started by adding your first transaction
              </p>
              <button className="btn btn-primary">
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Transaction
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default Transactions