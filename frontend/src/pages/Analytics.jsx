import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { BarChart3, PieChart, TrendingUp, Calendar, Download } from 'lucide-react'
import ExpenseChart from '../components/charts/ExpenseChart'
import IncomeChart from '../components/charts/IncomeChart'
import TrendChart from '../components/charts/TrendChart'
import api from '../lib/api'
import toast from 'react-hot-toast'

const Analytics = () => {
  const [analyticsData, setAnalyticsData] = useState({
    expensesByCategory: [],
    incomeBySource: [],
    monthlyTrends: [],
    loading: true
  })

  // Fetch analytics data
  const fetchAnalyticsData = async () => {
    try {
      const [expensesRes, incomeRes, trendsRes] = await Promise.all([
        api.get('/analytics/expenses-by-category'),
        api.get('/analytics/income-by-source'), 
        api.get('/analytics/monthly-trends')
      ])
      
      setAnalyticsData({
        expensesByCategory: expensesRes.data || [],
        incomeBySource: incomeRes.data || [],
        monthlyTrends: trendsRes.data || [],
        loading: false
      })
    } catch (error) {
      console.error('Error fetching analytics:', error)
      setAnalyticsData(prev => ({ ...prev, loading: false }))
    }
  }

  useEffect(() => {
    fetchAnalyticsData()
  }, [])

  // Export analytics to Excel
  const handleExportAnalytics = async () => {
    try {
      const response = await api.get('/analytics/export/excel', {
        responseType: 'blob'
      })
      
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `analytics_${new Date().toISOString().split('T')[0]}.xlsx`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      
      toast.success('Analytics exported successfully!')
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export analytics')
    }
  }
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Visualize your financial data with interactive charts
            </p>
          </div>
          <div className="flex space-x-3">
            <button 
              onClick={handleExportAnalytics}
              className="btn btn-outline"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Excel
            </button>
            <button className="btn btn-outline">
              <Calendar className="h-4 w-4 mr-2" />
              Date Range
            </button>
          </div>
        </div>
      </div>

      {analyticsData.loading ? (
        /* Loading State */
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="card"
        >
          <div className="card-body">
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">
                Loading Analytics...
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                Preparing your financial insights
              </p>
            </div>
          </div>
        </motion.div>
      ) : (
        /* Charts Grid */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Expense Breakdown */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="card"
          >
            <div className="card-body">
              <div className="flex items-center mb-4">
                <PieChart className="h-6 w-6 text-primary-600 mr-2" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Expense Breakdown
                </h3>
              </div>
              <ExpenseChart data={analyticsData.expensesByCategory} />
            </div>
          </motion.div>

          {/* Income Sources */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="card"
          >
            <div className="card-body">
              <div className="flex items-center mb-4">
                <BarChart3 className="h-6 w-6 text-success-600 mr-2" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Income Sources
                </h3>
              </div>
              <IncomeChart data={analyticsData.incomeBySource} />
            </div>
          </motion.div>

          {/* Monthly Trends */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="card lg:col-span-2"
          >
            <div className="card-body">
              <div className="flex items-center mb-4">
                <TrendingUp className="h-6 w-6 text-warning-600 mr-2" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Monthly Trends
                </h3>
              </div>
              <TrendChart data={analyticsData.monthlyTrends} />
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default Analytics