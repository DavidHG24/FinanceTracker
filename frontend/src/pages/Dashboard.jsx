import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { 
  TrendingUp, 
  ArrowUpRight,
  ArrowDownLeft,
  MoreHorizontal,
  CreditCard,
  PieChart,
  Eye,
  EyeOff,
  Brain,
  Sparkles,
  MessageSquare
} from 'lucide-react'
import api, { apiHelpers } from '../lib/api'
import { useSocket } from '../hooks/useSocket'
import useAuthStore from '../store/authStore'
import MiniTrendChart from '../components/charts/MiniTrendChart'
import DashboardPieChart from '../components/charts/DashboardPieChart'
import CustomBarChart from '../components/charts/CustomBarChart'
import { prepareExpenseBarChartData } from '../utils/chartHelpers'

const Dashboard = () => {
  const navigate = useNavigate()
  
  // Estado para datos del wallet
  const [balance, setBalance] = useState(0)
  const [income, setIncome] = useState(0)
  const [expenses, setExpenses] = useState(0)
  const [recentTransactions, setRecentTransactions] = useState([])
  const [dashboardStats, setDashboardStats] = useState({
    changes: { income: 0, expenses: 0 },
    monthly: { current: { income: 0, expenses: 0 }, previous: { income: 0, expenses: 0 } },
    weeklyTrend: []
  })
  const [expenseChartData, setExpenseChartData] = useState([])
  const [showWalletNumbers, setShowWalletNumbers] = useState(true)
  const [payableAccounts, setPayableAccounts] = useState([])
  const [payableStats, setPayableStats] = useState({
    total: 0,
    paid: 0,
    pending: 0,
    overdue: 0
  })
  
  const { token } = useAuthStore()
  const { socket } = useSocket(token)

  // Función para obtener datos del wallet
  const fetchWalletData = async () => {
    try {
      const response = await api.get('/transactions/wallet-balance')
      const data = response.data
      setBalance(data.balance || 0)
      setIncome(data.income || 0)
      setExpenses(data.expenses || 0)
    } catch (error) {
      console.error('Error fetching wallet data:', error)
    }
  }

  // Función para obtener transacciones recientes
  const fetchRecentTransactions = async () => {
    try {
      // Obtener transacciones con más detalles incluyendo categoría
      const response = await api.get('/transactions', {
        params: {
          limit: 20,
          sortBy: 'date',
          sortOrder: 'desc'
        }
      })
      console.log('Raw recent transactions response:', response.data)
      setRecentTransactions(response.data.transactions || response.data)
    } catch (error) {
      console.error('Error fetching recent transactions:', error)
    }
  }

  // Función para obtener estadísticas avanzadas del dashboard
  const fetchDashboardStats = async () => {
    try {
      const response = await api.get('/analytics/dashboard')
      setDashboardStats(response.data)
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
    }
  }

  // Test function to verify analytics endpoint
  const testAnalyticsEndpoint = async () => {
    try {
      console.log('Testing analytics endpoint...')
      const response = await api.get('/analytics/test')
      console.log('Analytics test response:', response.data)
    } catch (error) {
      console.error('Analytics test error:', error)
    }
  }

  // Function to get expense data by week for the last 4 weeks
  const fetchLast30DaysExpenses = () => {
    console.log('All recent transactions:', recentTransactions)
    if (recentTransactions && recentTransactions.length > 0) {
      // Filter only expense transactions from the last 4 weeks
      const now = new Date()
      const fourWeeksAgo = new Date(now)
      fourWeeksAgo.setDate(now.getDate() - 28) // 4 weeks = 28 days
      
      const expenseTransactions = recentTransactions.filter(transaction => {
        const transactionDate = new Date(transaction.date || transaction.createdAt)
        const isExpense = transaction.type === 'expense'
        const isWithin4Weeks = transactionDate >= fourWeeksAgo
        
        console.log('Checking transaction:', {
          id: transaction._id,
          type: transaction.type,
          date: transactionDate.toISOString(),
          isExpense,
          isWithin4Weeks,
          amount: transaction.amount,
          description: transaction.description
        })
        
        return isExpense && isWithin4Weeks
      })
      
      console.log('Filtered expense transactions:', expenseTransactions)
      
      if (expenseTransactions.length > 0) {
        // Create 4 weeks counting backwards from current week
        const weeks = []
        
        for (let i = 3; i >= 0; i--) {
          // Calculate the start of each week (Monday)
          const weekStart = new Date(now)
          const dayOfWeek = now.getDay() // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
          const daysToSubtract = (dayOfWeek === 0 ? 6 : dayOfWeek - 1) + (i * 7) // Adjust for Monday start
          weekStart.setDate(now.getDate() - daysToSubtract)
          weekStart.setHours(0, 0, 0, 0) // Set to start of day
          
          const weekEnd = new Date(weekStart)
          weekEnd.setDate(weekStart.getDate() + 6) // Add 6 days to get to Sunday
          weekEnd.setHours(23, 59, 59, 999) // Set to end of day
          
          weeks.push({
            weekNumber: 4 - i, // Week 1, 2, 3, 4
            startDate: weekStart,
            endDate: weekEnd,
            total: 0
          })
        }
        
        console.log('Generated weeks:', weeks.map(w => ({
          weekNumber: w.weekNumber,
          start: w.startDate.toISOString(),
          end: w.endDate.toISOString()
        })))
        
        // Group transactions by week
        expenseTransactions.forEach(transaction => {
          const transactionDate = new Date(transaction.date || transaction.createdAt)
          const amount = Math.abs(transaction.amount)
          
          // Find which week the transaction belongs to
          for (let i = 0; i < weeks.length; i++) {
            const week = weeks[i]
            if (transactionDate >= week.startDate && transactionDate <= week.endDate) {
              week.total += amount
              console.log(`Added $${amount} to week ${week.weekNumber}`)
              break
            }
          }
        })
        
        // Convert to chart format
        const chartData = weeks.map(week => {
          const startDateStr = week.startDate.toLocaleDateString('en-US', { 
            day: 'numeric', 
            month: 'short' 
          })
          const endDateStr = week.endDate.toLocaleDateString('en-US', { 
            day: 'numeric', 
            month: 'short' 
          })
          
          return {
            category: `${startDateStr} - ${endDateStr}`,
            amount: Math.round(week.total),
            period: `${startDateStr} - ${endDateStr}`
          }
        })
        
        console.log('Final weekly expense chart data:', chartData)
        setExpenseChartData(chartData)
      } else {
        console.log('No expense transactions found in the last 4 weeks')
        setExpenseChartData([])
      }
    } else {
      console.log('No transactions available')
      setExpenseChartData([])
    }
  }



  // Cargar datos al montar el componente
  useEffect(() => {
    const loadData = async () => {
      try {
        // Test analytics endpoint first
        await testAnalyticsEndpoint()
        
        await Promise.all([
          fetchWalletData(),
          fetchRecentTransactions(),
          fetchDashboardStats()
        ])
        
        // Fetch payable accounts data
        fetchPayableAccounts()
      } catch (error) {
        console.error('Error loading dashboard data:', error)
      }
    }
    
    loadData()
  }, [])

  // Actualizar datos del gráfico cuando cambien las transacciones recientes
  useEffect(() => {
    fetchLast30DaysExpenses()
  }, [recentTransactions])

  // Escuchar eventos de Socket.IO para actualizaciones en tiempo real
  useEffect(() => {
    if (socket) {
      let updateTimeout
      
      const handleTransactionUpdate = () => {
        // Clear previous timeout
        if (updateTimeout) {
          clearTimeout(updateTimeout)
        }
        
        // Debounce updates to avoid too many requests
        updateTimeout = setTimeout(async () => {
          try {
            await Promise.all([
              fetchWalletData(),
              fetchRecentTransactions(),
              fetchDashboardStats()
            ])
          } catch (error) {
            console.error('Error updating dashboard data:', error)
          }
        }, 1000) // Wait 1 second before updating
      }

      const handlePayableAccountUpdate = () => {
        // Clear previous timeout
        if (updateTimeout) {
          clearTimeout(updateTimeout)
        }
        
        // Debounce updates to avoid too many requests
        updateTimeout = setTimeout(async () => {
          try {
            await fetchPayableAccounts()
          } catch (error) {
            console.error('Error updating payable accounts data:', error)
          }
        }, 1000) // Wait 1 second before updating
      }

      // Use the traditional socket event listeners
      socket.on('transaction-created', handleTransactionUpdate)
      socket.on('transaction-updated', handleTransactionUpdate)
      socket.on('transaction-deleted', handleTransactionUpdate)
      
      // Payable accounts socket listeners
      socket.on('payable-account-created', handlePayableAccountUpdate)
      socket.on('payable-account-updated', handlePayableAccountUpdate)
      socket.on('payable-account-deleted', handlePayableAccountUpdate)

      return () => {
        if (updateTimeout) {
          clearTimeout(updateTimeout)
        }
        socket.off('transaction-created', handleTransactionUpdate)
        socket.off('transaction-updated', handleTransactionUpdate)
        socket.off('transaction-deleted', handleTransactionUpdate)
        socket.off('payable-account-created', handlePayableAccountUpdate)
        socket.off('payable-account-updated', handlePayableAccountUpdate)
        socket.off('payable-account-deleted', handlePayableAccountUpdate)
      }
    }
  }, [socket])

  // Formatear número con comas
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  // Toggle wallet numbers visibility
  const toggleWalletVisibility = (e) => {
    e.stopPropagation() // Prevent navigation when clicking the toggle
    setShowWalletNumbers(!showWalletNumbers)
  }

  // Format currency with hidden option
  const formatCurrencyWithHide = (amount) => {
    if (showWalletNumbers) {
      return formatCurrency(amount)
    }
    return '****'
  }

  // Get recent expenses from wallet data
  const getRecentExpenses = () => {
    return recentTransactions
      .filter(transaction => transaction.type === 'expense')
      .map(transaction => ({
        company: transaction.description || transaction.category || 'Expense',
        amount: formatCurrency(Math.abs(transaction.amount))
      }))
  }

  // Income data
  const getRecentIncome = () => {
    return recentTransactions
      .filter(transaction => transaction.type === 'income')
      .map(transaction => ({
        name: transaction.description || transaction.category || 'Income',
        amount: formatCurrency(Math.abs(transaction.amount))
      }))
  }

  // Fetch payable accounts data from API
  const fetchPayableAccounts = async () => {
    try {
      // Obtener tanto las estadísticas como las cuentas reales
      const [statsResponse, accountsResponse] = await Promise.all([
        apiHelpers.payableAccounts.getStats(),
        apiHelpers.payableAccounts.getAll({ limit: 10 })
      ])
      
      const stats = statsResponse.data
      const accounts = accountsResponse.data.accounts || []
      
      setPayableStats({
        total: stats.total || 0,
        paid: stats.paid || 0,
        pending: stats.pending || 0,
        overdue: stats.overdue || 0
      })
      
      // Guardar las cuentas reales para mostrarlas en el dashboard
      setPayableAccounts(accounts)
    } catch (error) {
      console.error('Error fetching payable accounts:', error)
      // Si falla la API, mostrar datos vacíos en lugar de datos de muestra
      setPayableStats({
        total: 0,
        paid: 0,
        pending: 0,
        overdue: 0
      })
      setPayableAccounts([])
    }
  }

  // Get status color for payable accounts
  const getStatusColor = (status) => {
    switch (status) {
      case 'paid':
        return 'text-green-600'
      case 'pending':
        return 'text-yellow-600'
      case 'overdue':
        return 'text-red-600'
      default:
        return 'text-gray-600'
    }
  }

  // Get status badge color
  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'overdue':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
    }
  }

  return (
    <div className="max-w-none mx-auto">{/* Remove max-width constraint */}
      {/* Main Grid Layout */}
      <div className="grid grid-cols-12 gap-6 h-full">
        {/* Left Column */}
        <div className="col-span-12 lg:col-span-3 flex flex-col space-y-6">
          {/* AI Insights Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="ai-insights-card relative overflow-hidden cursor-pointer hover:shadow-lg transition-all duration-300 transform hover:scale-105"
            onClick={() => navigate('/ai-insights')}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600 via-blue-600 to-indigo-700"></div>
            <div className="absolute inset-0 bg-black/20"></div>
            <div className="relative z-10 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <Brain className="w-6 h-6 text-white" />
                  <h3 className="text-white font-semibold text-lg">AI Insights</h3>
                </div>
                <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
              </div>
              
              <p className="text-white/90 text-sm mb-4 leading-relaxed">
                Get personalized financial insights and recommendations powered by AI
              </p>
              
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-1 text-white/80 text-xs">
                  <MessageSquare className="w-3 h-3" />
                  <span>Ask questions</span>
                </div>
                <div className="flex items-center space-x-1 text-white/80 text-xs">
                  <TrendingUp className="w-3 h-3" />
                  <span>Get insights</span>
                </div>
              </div>
              
              <div className="mt-4 bg-white/10 rounded-lg p-3 backdrop-blur-sm">
                <div className="text-white/90 text-xs font-medium mb-1">💡 Smart Tip</div>
                <div className="text-white/80 text-xs">
                  Ask me about your spending patterns!
                </div>
              </div>
            </div>
          </motion.div>

          {/* Transactions List */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="stat-card flex-1 flex flex-col cursor-pointer hover:shadow-lg transition-all"
            onClick={() => navigate('/wallet')}
          >
            <h3 
              className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex-shrink-0"
            >
              Transactions
            </h3>
            <div className="space-y-3 overflow-y-auto flex-1 dashboard-list-scroll" style={{ 
              minHeight: '200px',
              maxHeight: recentTransactions.length > 5 ? '400px' : '300px',
            }}>
              {recentTransactions.length > 0 ? (
                recentTransactions.map((transaction, index) => (
                  <div key={transaction._id || index} className="flex items-center justify-between py-2">
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 bg-gray-100 dark:bg-gray-600 rounded-full flex items-center justify-center">
                        {transaction.icon ? (
                          <span className="text-sm">{transaction.icon}</span>
                        ) : transaction.type === 'income' ? (
                          <ArrowUpRight className="w-3 h-3 text-green-600" />
                        ) : (
                          <ArrowDownLeft className="w-3 h-3 text-red-600" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {transaction.description || transaction.category}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{transaction.relative_time}</div>
                      </div>
                    </div>
                    <div className={`text-sm font-medium ${
                      transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.type === 'income' ? '+' : '-'}{formatCurrency(Math.abs(transaction.amount))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-gray-500 dark:text-gray-400 text-sm">
                  No transactions yet
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Center Column */}
        <div className="col-span-12 lg:col-span-6 space-y-6">
          {/* Wallet Balance */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="wallet-card cursor-pointer hover:shadow-lg transition-all"
            onClick={() => navigate('/wallet')}
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-white/90 text-sm font-medium mb-1">Wallet</h3>
                <div className="text-3xl font-bold text-white">{formatCurrencyWithHide(balance)}</div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleWalletVisibility()
                  }}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                  title={showWalletNumbers ? "Hide numbers" : "Show numbers"}
                >
                  {showWalletNumbers ? (
                    <EyeOff className="w-4 h-4 text-white/80" />
                  ) : (
                    <Eye className="w-4 h-4 text-white/80" />
                  )}
                </button>
                <MoreHorizontal className="w-5 h-5 text-white/80" />
              </div>
            </div>
            <div className="flex items-center space-x-6 mt-4">
              <div className="flex items-center space-x-2">
                <ArrowUpRight className="w-4 h-4 text-white/80" />
                <span className="text-white/80 text-sm">{formatCurrencyWithHide(income)}</span>
              </div>
              <div className="flex items-center space-x-2">
                <ArrowDownLeft className="w-4 h-4 text-white/80" />
                <span className="text-white/80 text-sm">{formatCurrencyWithHide(expenses)}</span>
              </div>
            </div>
          </motion.div>

          {/* Last 30 Days Expenses Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="stat-card cursor-pointer hover:shadow-lg transition-all"
            onClick={() => navigate('/expense')}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 
                className="font-semibold text-gray-900 dark:text-gray-100"
              >
                Monthly Expenses by Week
              </h3>
            </div>
            
            {expenseChartData.length > 0 ? (
              <CustomBarChart data={expenseChartData} />
            ) : (
              <div className="h-64 bg-gray-50 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">No expenses this month</div>
                  <div className="text-xs text-gray-400">Add some expenses to see your weekly spending breakdown</div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Financial Overview Pie Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9 }}
            className="stat-card cursor-pointer hover:shadow-lg transition-all"
            onClick={() => navigate('/wallet')}
          >
            <div className="flex items-center mb-4">
              <PieChart className="h-5 w-5 text-primary-600 mr-2" />
              <h3 
                className="font-semibold text-gray-900 dark:text-gray-100"
              >
                Financial Overview
              </h3>
            </div>
            <DashboardPieChart 
              balance={balance}
              income={income}
              expenses={expenses}
            />
          </motion.div>
        </div>

        {/* Right Column */}
        <div className="col-span-12 lg:col-span-3 space-y-6">
          {/* Payable Accounts */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.0 }}
            className="stat-card cursor-pointer hover:shadow-lg transition-all"
            onClick={() => navigate('/payable-accounts')}
          >
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Payable Accounts</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Keep your accounts up to date to avoid issues.</p>
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600 dark:text-gray-400">
                  {payableStats.paid} OUT OF {payableStats.total}
                </span>
                <span className="text-gray-500 dark:text-gray-400">
                  {payableStats.total > 0 ? Math.round((payableStats.paid / payableStats.total) * 100) : 0}%
                </span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ 
                    width: `${payableStats.total > 0 ? (payableStats.paid / payableStats.total) * 100 : 0}%` 
                  }}
                ></div>
              </div>
            </div>
            
            {/* Status indicators */}
            <div className="grid grid-cols-3 gap-2 text-xs mb-4">
              <div className="text-center">
                <div className="text-green-600 font-medium">{payableStats.paid}</div>
                <div className="text-gray-500">Paid</div>
              </div>
              <div className="text-center">
                <div className="text-yellow-600 font-medium">{payableStats.pending}</div>
                <div className="text-gray-500">Pending</div>
              </div>
              <div className="text-center">
                <div className="text-red-600 font-medium">{payableStats.overdue}</div>
                <div className="text-gray-500">Overdue</div>
              </div>
            </div>
            
            {/* Recent Payable Accounts */}
            <div className="space-y-2 overflow-y-auto dashboard-list-scroll" style={{ 
              minHeight: '100px',
              maxHeight: '200px'
            }}>
              {payableAccounts.length > 0 ? (
                payableAccounts.slice(0, 5).map((account) => (
                  <div key={account._id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
                    <div className="flex items-center space-x-2 flex-1 min-w-0">
                      <div className={`w-2 h-2 rounded-full ${
                        account.status === 'paid' ? 'bg-green-500' :
                        account.status === 'overdue' ? 'bg-red-500' : 'bg-yellow-500'
                      }`}></div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                          {account.name}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Due: {new Date(account.dueDate).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="text-right ml-2">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {formatCurrency(account.amount)}
                      </div>
                      <div className={`text-xs ${
                        account.status === 'paid' ? 'text-green-600' :
                        account.status === 'overdue' ? 'text-red-600' : 'text-yellow-600'
                      }`}>
                        {account.status.charAt(0).toUpperCase() + account.status.slice(1)}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-gray-500 dark:text-gray-400 text-sm">
                  No payable accounts yet
                </div>
              )}
            </div>
          </motion.div>

          {/* Recent Expenses */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1 }}
            className="stat-card cursor-pointer hover:shadow-lg transition-all"
            onClick={() => navigate('/expense')}
          >
            <h3 
              className="font-semibold text-gray-900 dark:text-gray-100 mb-4"
            >
              Recent Expenses
            </h3>
            <div className="space-y-3 overflow-y-auto dashboard-list-scroll" style={{ 
              minHeight: '150px',
              maxHeight: '250px'
            }}>
              {getRecentExpenses().length > 0 ? (
                getRecentExpenses().map((expense, index) => (
                                  <div key={index} className="flex items-start justify-between py-2">
                  <div className="flex items-start space-x-3 flex-1 min-w-0">
                    <ArrowDownLeft className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-gray-900 dark:text-gray-100 break-words">{expense.company}</span>
                  </div>
                  <span className="text-sm font-medium text-red-600 ml-4 flex-shrink-0">{expense.amount}</span>
                </div>
                ))
              ) : (
                <div className="text-center py-4 text-gray-500 dark:text-gray-400 text-sm">
                  No expenses yet
                </div>
              )}
            </div>
          </motion.div>

          {/* Recent Income */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2 }}
            className="stat-card cursor-pointer hover:shadow-lg transition-all"
            onClick={() => navigate('/income')}
          >
            <h3 
              className="font-semibold text-gray-900 dark:text-gray-100 mb-4"
            >
              Recent Income
            </h3>
            <div className="space-y-3 overflow-y-auto dashboard-list-scroll" style={{ 
              minHeight: '150px',
              maxHeight: '320px'
            }}>
              {getRecentIncome().length > 0 ? (
                getRecentIncome().map((income, index) => (
                  <div key={index} className="flex items-start justify-between py-2">
                    <div className="flex items-start space-x-3 flex-1 min-w-0">
                      <ArrowUpRight className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-900 dark:text-gray-100 break-words">{income.name}</span>
                    </div>
                    <span className="text-sm font-medium text-green-600 ml-4 flex-shrink-0">{income.amount}</span>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-gray-500 dark:text-gray-400 text-sm">
                  No income yet
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard