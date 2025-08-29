import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Wallet as WalletIcon, 
  Plus, 
  TrendingUp, 
  DollarSign, 
  AlertTriangle,
  PieChart,
  ArrowUpRight, 
  ArrowDownLeft, 
  X, 
  User, 
  Edit3, 
  Trash2,
  Eye,
  EyeOff,
  Download
} from 'lucide-react'
import useAuthStore from '../store/authStore'
import api from '../lib/api'
import toast from 'react-hot-toast'
import { useSocket } from '../hooks/useSocket'
import CustomEmojiPicker from '../components/ui/EmojiPicker'
import CustomBarChart from '../components/charts/CustomBarChart'
import CustomLineChart from '../components/charts/CustomLineChart'
import CustomPieChart from '../components/charts/CustomPieChart'

const Wallet = ({ type }) => {
  const navigate = useNavigate()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalType, setModalType] = useState('')
  const [balance, setBalance] = useState(4523.98)
  const [income, setIncome] = useState(3030.98)
  const [expenses, setExpenses] = useState(223.98)
  const [isEditMode, setIsEditMode] = useState(false)
  const [showBalance, setShowBalance] = useState(true)
  const [transactions, setTransactions] = useState([])
  const [incomeChartData, setIncomeChartData] = useState([])
  const [expenseChartData, setExpenseChartData] = useState([])
  const [cashFlowData, setCashFlowData] = useState([])
  const [categoryBreakdown, setCategoryBreakdown] = useState([])
  const [budgetAlerts, setBudgetAlerts] = useState([])
  const [categoryType, setCategoryType] = useState('income')
  const [financialMetrics, setFinancialMetrics] = useState({
    savingsRate: 0,
    avgIncome: 0,
    avgExpense: 0,
    monthlyGrowth: 0,
    budgetUtilization: 0
  })
  const [formData, setFormData] = useState({
    amount: '',
    recipient: '',
    description: '',
    billType: '',
    accountNumber: '',
    icon: '',
    category: '',
    customCategory: '',
    dateOption: 'now',
    customDate: new Date().toISOString().split('T')[0],
    customTime: new Date().toTimeString().slice(0, 5)
  })
  const { user, token } = useAuthStore()
  const { socket, connected } = useSocket(token)

  // Initial data load
  useEffect(() => {
    if (!type) {
      // Load main dashboard data
      fetchFinancialData()
      // Load all transactions for cash flow calculation
      fetchAllTransactions().then(allTransactions => {
        if (allTransactions.length > 0) {
          generateCashFlowDataFromTransactions(allTransactions)
        }
      })
    } else {
      // Load specific type data
      fetchFinancialData()
      fetchTransactions()
    }
  }, []) // Empty dependency array - only run once on mount

  // Real-time updates - only setup once when component mounts
  useEffect(() => {
    if (!socket || !connected) return

    const handleTransactionCreated = (data) => {
      console.log('Transaction created:', data)
      
      // Update balances regardless of current view
      if (data.type === 'income') {
        setBalance(prev => prev + data.amount)
        setIncome(prev => prev + data.amount)
      } else if (data.type === 'expense') {
        setBalance(prev => prev - data.amount)
        setExpenses(prev => prev + data.amount)
      }
      
      // Only add to transactions if it matches the current type filter
      if (!type || data.type === type) {
        setTransactions(prev => [data, ...prev.slice(0, 9)])
      toast.success('New transaction detected!')
      }
      
      // Update chart data immediately
      setTimeout(() => {
        if (type === 'income') {
          generateIncomeChartData()
        } else if (type === 'expense') {
          generateExpenseChartData()
        }
      }, 100)
      
      // Refresh data based on current view
      if (type === 'income' || type === 'expense') {
        fetchTransactions()
      } else {
        fetchFinancialData()
      }
    }

    const handleTransactionUpdated = (data) => {
      // Only update if it matches the current type filter
      if (!type || data.type === type) {
      setTransactions(prev => 
        prev.map(t => (t._id || t.id) === (data._id || data.id) ? { ...t, ...data } : t)
      )
      }
      
      // Update chart data immediately
      setTimeout(() => {
        if (type === 'income') {
          generateIncomeChartData()
        } else if (type === 'expense') {
          generateExpenseChartData()
        }
      }, 100)
      
      // Refresh data based on current view
      if (type === 'income' || type === 'expense') {
        fetchTransactions()
      } else {
        fetchFinancialData()
      }
    }

    const handleTransactionDeleted = (data) => {
      // Remove from transactions regardless of type (since we're deleting it)
      setTransactions(prev => prev.filter(t => (t._id || t.id) !== (data._id || data.id)))
      
      // Update chart data immediately
      setTimeout(() => {
        if (type === 'income') {
          generateIncomeChartData()
        } else if (type === 'expense') {
          generateExpenseChartData()
        }
      }, 100)
      
      // Refresh data based on current view
      if (type === 'income' || type === 'expense') {
        fetchTransactions()
      } else {
        fetchFinancialData()
      }
    }

    socket.on('transaction-created', handleTransactionCreated)
    socket.on('transaction-updated', handleTransactionUpdated)
    socket.on('transaction-deleted', handleTransactionDeleted)

    return () => {
      socket.off('transaction-created', handleTransactionCreated)
      socket.off('transaction-updated', handleTransactionUpdated)
      socket.off('transaction-deleted', handleTransactionDeleted)
    }
  }, [socket, connected, type]) // Added type to dependencies

  // Fetch comprehensive financial data
  const fetchFinancialData = async () => {
    try {
      const [walletResponse, transactionsResponse, analyticsResponse] = await Promise.all([
        api.get('/transactions/wallet-balance'),
        api.get('/transactions/recent'),
        api.get('/analytics/dashboard')
      ])

      if (walletResponse.data) {
        setBalance(walletResponse.data.balance || 0)
        setIncome(walletResponse.data.income || 0)
        setExpenses(walletResponse.data.expenses || 0)
      }

      if (transactionsResponse.data) {
        setTransactions(transactionsResponse.data)
      }

      if (analyticsResponse.data) {
        const { cashFlow, categoryBreakdown, metrics, alerts } = analyticsResponse.data
        setCashFlowData(cashFlow || [])
        setCategoryBreakdown(categoryBreakdown || [])
        setFinancialMetrics(metrics || {})
        setBudgetAlerts(alerts || [])
      }
    } catch (error) {
      console.error('Error fetching financial data:', error)
    }
  }

  // Fetch all transactions for cash flow calculation
  const fetchAllTransactions = async () => {
    try {
      // Use the maximum allowed limit and fetch in batches if needed
      const response = await api.get('/transactions?limit=100&sortBy=date&sortOrder=desc')
      if (response.data) {
        const allTransactions = response.data.transactions ? response.data.transactions : response.data
        console.log(`Fetched ${allTransactions.length} transactions for cash flow calculation`)
        return allTransactions
      }
      return []
    } catch (error) {
      console.error('Error fetching all transactions:', error)
      return []
    }
  }

  // Fetch transactions based on type
  const fetchTransactions = async () => {
    try {
      console.log('Fetching transactions for type:', type)
      
      if (type === 'income' || type === 'expense') {
        // Fetch only the specific type with explicit filtering
        const response = await api.get(`/transactions?type=${type}&limit=20&sortBy=date&sortOrder=desc`)
      if (response.data) {
          const transactionsData = response.data.transactions ? response.data.transactions : response.data
          // Ensure we only get the correct type
          const filteredTransactions = transactionsData.filter(t => t.type === type)
          console.log(`Fetched ${filteredTransactions.length} ${type} transactions from ${transactionsData.length} total`)
          setTransactions(filteredTransactions)
          
          // Update chart data after fetching transactions
          setTimeout(() => {
        if (type === 'income') {
              generateIncomeChartData()
        } else if (type === 'expense') {
              generateExpenseChartData()
            }
          }, 100)
        }
      } else {
        // For wallet main page, fetch recent transactions
        const response = await api.get('/transactions/recent')
        if (response.data) {
          console.log(`Fetched ${response.data.length} recent transactions`)
          setTransactions(response.data)
        }
      }
    } catch (error) {
      console.error('Error fetching transactions:', error)
    }
  }

  // Generate chart data for different views
  const generateChartData = () => {
    if (type === 'income') {
      generateIncomeChartData()
    } else if (type === 'expense') {
      generateExpenseChartData()
    } else {
      generateCashFlowData()
    }
  }

  const generateIncomeChartData = () => {
    console.log('Generating income chart data...')
    console.log('Available transactions:', transactions.length)
    
    const now = new Date()
    const days = []
    
    for (let i = 0; i < 10; i++) {
      const dayDate = new Date(now)
      dayDate.setDate(now.getDate() - i)
      
      days.push({
        dayNumber: 10 - i,
        date: dayDate,
        total: 0
      })
    }
    
    if (transactions && transactions.length > 0) {
      const tenDaysAgo = new Date()
      tenDaysAgo.setDate(tenDaysAgo.getDate() - 10)
      
      const incomeTransactions = transactions.filter(transaction => {
        const transactionDate = new Date(transaction.date || transaction.createdAt)
        const isIncome = transaction.type === 'income'
        const isWithin10Days = transactionDate >= tenDaysAgo
        
        console.log(`Transaction ${transaction._id}: type=${transaction.type}, date=${transactionDate}, isIncome=${isIncome}, isWithin10Days=${isWithin10Days}`)
        
        return isIncome && isWithin10Days
      })
      
      console.log(`Found ${incomeTransactions.length} income transactions for chart`)
      
      if (incomeTransactions.length > 0) {
        incomeTransactions.forEach(transaction => {
          const transactionDate = new Date(transaction.date || transaction.createdAt)
          const amount = Math.abs(transaction.amount)
          
          for (let i = 0; i < days.length; i++) {
            const day = days[i]
            const dayStart = new Date(day.date)
            dayStart.setHours(0, 0, 0, 0)
            const dayEnd = new Date(day.date)
            dayEnd.setHours(23, 59, 59, 999)
            
            if (transactionDate >= dayStart && transactionDate <= dayEnd) {
              day.total += amount
              console.log(`Added ${amount} to day ${day.date.toLocaleDateString()}, new total: ${day.total}`)
              break
            }
          }
        })
      }
    }
    
    const chartData = days.map(day => {
      const dateStr = day.date.toLocaleDateString('en-US', { 
        day: 'numeric', 
        month: 'short' 
      })
      
      return {
        category: dateStr,
        amount: Math.round(day.total),
        period: dateStr
      }
    }).reverse()
    
    console.log('Income chart data generated:', chartData)
    
    // Only update if we have meaningful data
    const hasData = chartData.some(day => day.amount > 0)
    if (hasData) {
    setIncomeChartData(chartData)
    } else {
      console.log('No meaningful income data, keeping previous chart data')
    }
  }

  const generateExpenseChartData = () => {
    console.log('Generating expense chart data...')
    console.log('Available transactions:', transactions.length)
    
    const now = new Date()
    const days = []
    
    for (let i = 0; i < 10; i++) {
      const dayDate = new Date(now)
      dayDate.setDate(now.getDate() - i)
      
      days.push({
        dayNumber: 10 - i,
        date: dayDate,
        total: 0
      })
    }
    
    if (transactions && transactions.length > 0) {
      const tenDaysAgo = new Date()
      tenDaysAgo.setDate(tenDaysAgo.getDate() - 10)
      
      const expenseTransactions = transactions.filter(transaction => {
        const transactionDate = new Date(transaction.date || transaction.createdAt)
        const isExpense = transaction.type === 'expense'
        const isWithin10Days = transactionDate >= tenDaysAgo
        
        console.log(`Transaction ${transaction._id}: type=${transaction.type}, date=${transactionDate}, isExpense=${isExpense}, isWithin10Days=${isWithin10Days}`)
        
        return isExpense && isWithin10Days
      })
      
      console.log(`Found ${expenseTransactions.length} expense transactions for chart`)
      
      if (expenseTransactions.length > 0) {
        expenseTransactions.forEach(transaction => {
          const transactionDate = new Date(transaction.date || transaction.createdAt)
          const amount = Math.abs(transaction.amount)
          
          for (let i = 0; i < days.length; i++) {
            const day = days[i]
            const dayStart = new Date(day.date)
            dayStart.setHours(0, 0, 0, 0)
            const dayEnd = new Date(day.date)
            dayEnd.setHours(23, 59, 59, 999)
            
            if (transactionDate >= dayStart && transactionDate <= dayEnd) {
              day.total += amount
              console.log(`Added ${amount} to day ${day.date.toLocaleDateString()}, new total: ${day.total}`)
              break
            }
          }
        })
      }
    }
    
    const chartData = days.map(day => {
      const dateStr = day.date.toLocaleDateString('en-US', { 
        day: 'numeric', 
        month: 'short' 
      })
      
      return {
        category: dateStr,
        amount: Math.round(day.total),
        period: dateStr
      }
    }).reverse()
    
    console.log('Expense chart data generated:', chartData)
    
    // Only update if we have meaningful data
    const hasData = chartData.some(day => day.amount > 0)
    if (hasData) {
      setExpenseChartData(chartData)
    } else {
      console.log('No meaningful expense data, keeping previous chart data')
    }
  }

  const generateCashFlowData = async () => {
    console.log('Generating cash flow data...')
    
    try {
      // Try to fetch all transactions for accurate cash flow calculation
      const allTransactions = await fetchAllTransactions()
      console.log('Available transactions for cash flow:', allTransactions.length)
      
      // If no transactions fetched, try to use current transactions
      const transactionsToUse = allTransactions.length > 0 ? allTransactions : transactions
      console.log('Using transactions for cash flow:', transactionsToUse.length)
      
      const months = []
      const now = new Date()
      
      for (let i = 5; i >= 0; i--) {
        const monthDate = new Date(now)
        monthDate.setMonth(now.getMonth() - i)
        
        // Filter transactions for this month
        const monthTransactions = transactionsToUse.filter(t => {
          const transactionDate = new Date(t.date)
          return transactionDate.getMonth() === monthDate.getMonth() && 
                 transactionDate.getFullYear() === monthDate.getFullYear()
        })
        
        // Calculate totals for this month
        const income = monthTransactions
          .filter(t => t.type === 'income')
          .reduce((sum, t) => sum + t.amount, 0)
        
        const expenses = monthTransactions
          .filter(t => t.type === 'expense')
          .reduce((sum, t) => sum + t.amount, 0)
        
        const net = income - expenses
        
        months.push({
          month: monthDate.toLocaleDateString('en-US', { month: 'short' }),
          income: Math.round(income * 100) / 100,
          expenses: Math.round(expenses * 100) / 100,
          net: Math.round(net * 100) / 100
        })
      }
      
      console.log('Cash flow data generated:', months)
      setCashFlowData(months)
    } catch (error) {
      console.error('Error generating cash flow data:', error)
      // Try to use current transactions as fallback
      if (transactions.length > 0) {
        console.log('Using fallback transactions for cash flow:', transactions.length)
        generateCashFlowDataFromTransactions(transactions)
      } else {
        // Set empty data to avoid breaking the UI
        setCashFlowData([])
      }
    }
  }

  // Fallback function to generate cash flow from current transactions
  const generateCashFlowDataFromTransactions = (transactionsToUse) => {
    console.log('Generating cash flow from transactions:', transactionsToUse.length)
    console.log('Sample transactions:', transactionsToUse.slice(0, 3))
    
    const months = []
    const now = new Date()
    
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now)
      monthDate.setMonth(now.getMonth() - i)
      
      // Filter transactions for this month
      const monthTransactions = transactionsToUse.filter(t => {
        const transactionDate = new Date(t.date)
        const isInMonth = transactionDate.getMonth() === monthDate.getMonth() && 
                         transactionDate.getFullYear() === monthDate.getFullYear()
        
        if (isInMonth) {
          console.log(`Transaction in ${monthDate.toLocaleDateString('en-US', { month: 'short' })}:`, {
            date: transactionDate,
            type: t.type,
            amount: t.amount,
            description: t.description
          })
        }
        
        return isInMonth
      })
      
      // Calculate totals for this month
      const income = monthTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0)
      
      const expenses = monthTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0)
      
      const net = income - expenses
      
      console.log(`Month ${monthDate.toLocaleDateString('en-US', { month: 'short' })}:`, {
        income,
        expenses,
        net,
        transactionCount: monthTransactions.length
      })
      
      months.push({
        month: monthDate.toLocaleDateString('en-US', { month: 'short' }),
        income: Math.round(income * 100) / 100,
        expenses: Math.round(expenses * 100) / 100,
        net: Math.round(net * 100) / 100
      })
    }
    
    console.log('Final cash flow data generated:', months)
    setCashFlowData(months)
  }

  useEffect(() => {
    // Clear transactions when type changes to avoid showing wrong data
    console.log(`Type changed to: ${type}`)
    setTransactions([])
    
    // Don't reset chart data immediately - let it update with new data
    // This prevents the chart from showing 0 before new data loads
    
    // Small delay to ensure state is cleared before fetching new data
    setTimeout(() => {
      if (!type) {
        // For main dashboard, fetch all data including cash flow
        fetchFinancialData()
        // Load all transactions for cash flow calculation
        fetchAllTransactions().then(allTransactions => {
          if (allTransactions.length > 0) {
            generateCashFlowDataFromTransactions(allTransactions)
          }
        })
      } else {
        // For specific type views, fetch filtered data
        fetchFinancialData()
        fetchTransactions()
      }
    }, 100)
  }, [type])

  useEffect(() => {
    generateChartData()
    // Only generate cash flow data when not in specific type view
    if (!type) {
      generateCashFlowData()
    }
  }, [transactions, type])

  // Generate cash flow data when entering main dashboard
  useEffect(() => {
    if (!type) {
      // Load all transactions for cash flow when in main dashboard
      fetchAllTransactions().then(allTransactions => {
        if (allTransactions.length > 0) {
          generateCashFlowDataFromTransactions(allTransactions)
        }
      })
    }
  }, [type])

  // Generate specific chart data when type changes
  useEffect(() => {
    if (type === 'income') {
      generateIncomeChartData()
    } else if (type === 'expense') {
      generateExpenseChartData()
    }
  }, [type, transactions])

  // Force chart data refresh when entering income/expense sections
  useEffect(() => {
    if (type === 'income' || type === 'expense') {
      console.log(`Entering ${type} section, refreshing chart data...`)
      // Small delay to ensure transactions are loaded
      setTimeout(() => {
        if (type === 'income') {
          generateIncomeChartData()
        } else if (type === 'expense') {
          generateExpenseChartData()
        }
      }, 200)
    }
  }, [type])

  // Force chart refresh when transactions change
  useEffect(() => {
    if (type === 'income' || type === 'expense') {
      console.log(`Transactions changed for ${type}, updating chart...`)
      console.log(`Current transactions count: ${transactions.length}`)
      console.log(`Transactions:`, transactions.slice(0, 3)) // Show first 3 for debugging
      
      // Only update if we have transactions
      if (transactions.length > 0) {
        setTimeout(() => {
          if (type === 'income') {
            generateIncomeChartData()
          } else if (type === 'expense') {
            generateExpenseChartData()
          }
        }, 100)
      } else {
        console.log('No transactions available, skipping chart update')
      }
    }
  }, [transactions, type])

  // Update category breakdown when categoryType changes
  useEffect(() => {
    if (categoryBreakdown.length > 0) {
      // Force re-render of category chart
      const filteredCategories = categoryBreakdown.filter(cat => {
        if (categoryType === 'income') {
          return ['salary', 'freelance', 'investment', 'business', 'gift', 'bonus', 'other_income'].includes(cat.name)
        } else {
          return ['food', 'transportation', 'housing', 'utilities', 'healthcare', 'entertainment', 'shopping', 'education', 'travel', 'insurance', 'debt', 'savings', 'other_expense'].includes(cat.name)
        }
      })
      console.log(`Category type changed to ${categoryType}, showing ${filteredCategories.length} categories`)
    }
  }, [categoryType, categoryBreakdown])

  const openModal = (type) => {
    setModalType(type)
    setIsModalOpen(true)
    setFormData({
      amount: '',
      recipient: '',
      description: '',
      billType: '',
      accountNumber: '',
      icon: '',
      category: '',
      customCategory: '',
      dateOption: 'now',
      customDate: new Date().toISOString().split('T')[0],
      customTime: new Date().toTimeString().slice(0, 5)
    })
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setModalType('')
    setFormData({
      amount: '',
      recipient: '',
      description: '',
      billType: '',
      accountNumber: '',
      icon: '',
      category: '',
      customCategory: '',
      dateOption: 'now',
      customDate: new Date().toISOString().split('T')[0],
      customTime: new Date().toTimeString().slice(0, 5)
    })
  }

  const handleEmojiSelect = (emoji) => {
    setFormData(prev => ({
      ...prev,
      icon: emoji
    }))
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleTransaction = async (e) => {
    e.preventDefault()
    
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('Please enter a valid amount')
      return
    }

    try {
      let endpoint = '/transactions'
      let transactionDate
      if (formData.dateOption === 'now') {
        transactionDate = new Date().toISOString()
      } else {
        const dateTimeString = `${formData.customDate}T${formData.customTime}:00`
        transactionDate = new Date(dateTimeString).toISOString()
      }

      let transactionData = {
        amount: parseFloat(formData.amount),
        description: formData.description || getDefaultDescription(),
        type: getTransactionType(),
        category: formData.category === 'custom' ? formData.customCategory : (formData.category || getTransactionCategory()),
        date: transactionDate,
        icon: formData.icon || undefined,
        account: {
          name: 'Digital Wallet',
          type: 'other'
        }
      }

          // Validate category based on transaction type
    if (modalType === 'income' && formData.category && formData.category !== 'custom' && !['salary', 'freelance', 'investment', 'business', 'bonus', 'gift', 'other_income'].includes(formData.category)) {
      toast.error('Please select a valid income category')
      return
    }

    if (modalType === 'expense' && formData.category && formData.category !== 'custom' && !['food', 'transportation', 'housing', 'utilities', 'shopping', 'entertainment', 'healthcare', 'education', 'travel', 'insurance', 'debt', 'savings', 'other_expense'].includes(formData.category)) {
      toast.error('Please select a valid expense category')
      return
    }

    // Validate custom category
    if (formData.category === 'custom' && (!formData.customCategory || formData.customCategory.trim() === '')) {
      toast.error('Please enter a custom category')
      return
    }

      if (modalType === 'send') {
        if (!formData.recipient) {
          toast.error('Please enter recipient information')
          return
        }
        transactionData.notes = `Sent to: ${formData.recipient}`
      } else if (modalType === 'bills') {
        if (!formData.billType) {
          toast.error('Please select a bill type')
          return
        }
        transactionData.notes = `Bill payment - ${formData.billType}`
        transactionData.category = formData.billType === 'shopping' ? 'shopping' : 
                                 formData.billType === 'travel' ? 'travel' : 
                                 formData.billType === 'other' ? 'other_expense' : 'utilities'
      } else if (modalType === 'request') {
        transactionData.notes = 'Money request received'
      } else if (modalType === 'topup') {
        transactionData.notes = 'Wallet top up'
      }

      const response = await api.post(endpoint, transactionData)
      
      if (response.data) {
        toast.success(getSuccessMessage())
        closeModal()
        
        if (modalType === 'send' || modalType === 'bills') {
          setBalance(prev => prev - parseFloat(formData.amount))
          setExpenses(prev => prev + parseFloat(formData.amount))
        } else if (modalType === 'topup' || modalType === 'request') {
          setBalance(prev => prev + parseFloat(formData.amount))
          setIncome(prev => prev + parseFloat(formData.amount))
        }
        
        // Refresh data based on current view
        if (type === 'income' || type === 'expense') {
        fetchTransactions()
        } else {
          fetchFinancialData()
        }
      }
    } catch (error) {
      console.error('Transaction error:', error)
      toast.error(error.response?.data?.message || error.response?.data?.errors?.[0]?.msg || 'Transaction failed')
    }
  }

  const getTransactionType = () => {
    switch (modalType) {
      case 'send':
      case 'bills':
      case 'expense':
        return 'expense'
      case 'topup':
      case 'request':
      case 'income':
        return 'income'
      default:
        return 'expense'
    }
  }

  const getTransactionCategory = () => {
    switch (modalType) {
      case 'send':
        return 'other_expense'
      case 'bills':
        return 'utilities'
      case 'topup':
      case 'income':
        return 'salary'
      case 'request':
        return 'other_income'
      case 'expense':
        return 'other_expense'
      default:
        return 'other_expense'
    }
  }

  const getDefaultDescription = () => {
    switch (modalType) {
      case 'send':
        return `Money sent to ${formData.recipient}`
      case 'request':
        return 'Money request'
      case 'bills':
        return `${formData.billType} bill payment`
      case 'topup':
        return 'Wallet top up'
      case 'income':
        return 'Income received'
      case 'expense':
        return 'Expense recorded'
      default:
        return 'Transaction'
    }
  }

  const getSuccessMessage = () => {
    switch (modalType) {
      case 'send':
        return 'Money sent successfully!'
      case 'request':
        return 'Money request sent successfully!'
      case 'bills':
        return 'Bill paid successfully!'
      case 'topup':
        return 'Wallet topped up successfully!'
      case 'income':
        return 'Income added successfully!'
      case 'expense':
        return 'Expense recorded successfully!'
      default:
        return 'Transaction completed!'
    }
  }

  const handleDeleteTransaction = async (transactionId) => {
    try {
      await api.delete(`/transactions/${transactionId}`)
      
      const deletedTransaction = transactions.find(t => (t._id || t.id) === transactionId)
      
      // Update balances first
      if (deletedTransaction) {
        if (deletedTransaction.type === 'income') {
          setBalance(prev => prev - deletedTransaction.amount)
          setIncome(prev => prev - deletedTransaction.amount)
        } else if (deletedTransaction.type === 'expense') {
          setBalance(prev => prev + deletedTransaction.amount)
          setExpenses(prev => prev - deletedTransaction.amount)
        }
      }
      
      toast.success('Transaction deleted successfully!')
      
      // Force refresh the specific type transactions immediately
      if (type === 'income' || type === 'expense') {
        try {
          console.log(`Refreshing ${type} transactions after delete...`)
          const response = await api.get(`/transactions?type=${type}&limit=20&sortBy=date&sortOrder=desc`)
          if (response.data) {
            const transactionsData = response.data.transactions ? response.data.transactions : response.data
            // Double filter to ensure only correct type
            const filteredTransactions = transactionsData.filter(t => t.type === type)
            console.log(`After delete: ${filteredTransactions.length} ${type} transactions`)
            setTransactions(filteredTransactions)
          }
        } catch (error) {
          console.error('Error refreshing transactions after delete:', error)
          // Fallback: remove from local state
          setTransactions(prev => prev.filter(t => (t._id || t.id) !== transactionId))
        }
      } else {
        fetchFinancialData()
      }
    } catch (error) {
      console.error('Delete transaction error:', error)
      toast.error(error.response?.data?.message || 'Failed to delete transaction')
    }
  }

  const toggleEditMode = () => {
    setIsEditMode(!isEditMode)
  }

  const toggleBalanceVisibility = () => {
    setShowBalance(!showBalance)
  }

  const downloadTransactionsAsExcel = (transactionType) => {
    const filteredTransactions = transactions.filter(t => t.type === transactionType)
    
    if (filteredTransactions.length === 0) {
      toast.error('No hay transacciones para descargar')
      return
    }

    // Crear contenido CSV con BOM para caracteres especiales
    const headers = ['Fecha', 'Descripcion', 'Categoria', 'Cantidad', 'Tipo']
    const csvContent = [
      headers.join(','),
      ...filteredTransactions.map(t => [
        new Date(t.date).getDate(), // Solo el día
        t.description || 'Sin descripción',
        t.category || 'Sin categoría',
        t.amount,
        t.type
      ].join(','))
    ].join('\n')

    // Agregar BOM para UTF-8
    const BOM = '\uFEFF'
    const csvWithBOM = BOM + csvContent

    // Crear y descargar archivo
    const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `${transactionType}_transactions.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    toast.success(`${transactionType === 'income' ? 'Ingresos' : 'Gastos'} descargados exitosamente`)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {type === 'income' ? 'Income Dashboard' : 
             type === 'expense' ? 'Expense Dashboard' : 
             'Financial Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {type === 'income' ? 'Track and manage your income sources' : 
             type === 'expense' ? 'Monitor and control your expenses' : 
             'Complete overview of your financial health and performance'}
          </p>
        </div>
      </div>

      {/* Main Balance Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="wallet-card mb-8"
      >
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-white/90 text-sm font-medium mb-1">
              {type === 'income' ? 'Total Income' : 
               type === 'expense' ? 'Total Expenses' : 
               'Total Balance'}
            </h3>
            <div className="text-4xl font-bold text-white">
              {showBalance ? (
                `$ ${type === 'income' ? income.toLocaleString('en-US', { minimumFractionDigits: 2 }) : 
                  type === 'expense' ? expenses.toLocaleString('en-US', { minimumFractionDigits: 2 }) :
                    balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
              ) : (
                '••••••••'
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={toggleBalanceVisibility}
              className="p-2 text-white/80 hover:text-white transition-colors"
            >
              {showBalance ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          <WalletIcon className="w-8 h-8 text-white/80" />
          </div>
        </div>
        
        {/* Financial Metrics - Only show in main dashboard */}
        {!type && (
          <div className="grid grid-cols-2 gap-4 mt-6">
            <div className="text-center">
                <p className="text-white/80 text-sm">Income</p>
                <p className="text-white font-semibold">$ {income.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
              </div>
            <div className="text-center">
                <p className="text-white/80 text-sm">Expenses</p>
                <p className="text-white font-semibold">$ {expenses.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        )}
      </motion.div>

      {/* Quick Actions - Only show when not in income/expense mode */}
      {!type && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8"
        >
        {[
            { title: 'Add Income', icon: ArrowUpRight, color: 'green', action: 'income' },
            { title: 'Add Expense', icon: ArrowDownLeft, color: 'red', action: 'expense' }
          ].map((action, index) => (
          <div 
            key={index} 
            onClick={() => navigate(`/${action.action}`)}
            className="stat-card text-center p-6 hover:scale-105 transition-transform cursor-pointer"
          >
            <div className={`w-12 h-12 bg-${action.color}-100 dark:bg-${action.color}-900 rounded-full flex items-center justify-center mx-auto mb-3`}>
              <action.icon className={`w-6 h-6 text-${action.color}-600 dark:text-${action.color}-400`} />
            </div>
            <h3 className="font-medium text-gray-900 dark:text-gray-100">{action.title}</h3>
          </div>
        ))}
        </motion.div>
      )}

      {/* Financial Overview Charts - Only show in main dashboard */}
      {!type && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Cash Flow Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
            className="stat-card"
        >
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                Cash Flow Trend
              </h3>
              <TrendingUp className="w-5 h-5 text-blue-500" />
            </div>
            
            {cashFlowData && cashFlowData.length > 0 ? (
              <CustomLineChart data={cashFlowData} />
            ) : (
              <div className="h-64 bg-gray-50 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">No cash flow data available</div>
                  <div className="text-xs text-gray-400">Add transactions to see your cash flow trends</div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Category Breakdown */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="stat-card"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                Category Breakdown
              </h3>
              <PieChart className="w-5 h-5 text-green-500" />
            </div>
            
            {/* Category Type Selector */}
            <div className="flex space-x-2 mb-4">
              <button
                onClick={() => setCategoryType('income')}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                  categoryType === 'income'
                    ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                Income
              </button>
              <button
                onClick={() => setCategoryType('expense')}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                  categoryType === 'expense'
                    ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                Expense
              </button>
            </div>
            
            {(() => {
              // Filter category breakdown based on selected type
              const filteredCategories = categoryBreakdown.filter(cat => {
                if (categoryType === 'income') {
                  return ['salary', 'freelance', 'investment', 'business', 'gift', 'bonus', 'other_income'].includes(cat.name)
                } else {
                  return ['food', 'transportation', 'housing', 'utilities', 'healthcare', 'entertainment', 'shopping', 'education', 'travel', 'insurance', 'debt', 'savings', 'other_expense'].includes(cat.name)
                }
              })
              
              if (filteredCategories.length > 0) {
                return <CustomPieChart data={filteredCategories} />
              } else {
                return (
                  <div className="h-64 bg-gray-50 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">No {categoryType} category data available</div>
                      <div className="text-xs text-gray-400">Add categorized {categoryType} transactions to see breakdown</div>
                    </div>
                  </div>
                )
              }
            })()}
          </motion.div>
        </div>
      )}

      {/* Income/Expense Chart - Only show when type is income or expense */}
      {(type === 'income' || type === 'expense') && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="stat-card mb-6"
        >
                     <div className="mb-4">
             <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                 {type === 'income' ? 'Income' : 'Expense'} Overview
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
                 Track your {type === 'income' ? 'earnings' : 'spending'} over time and analyze trends.
            </p>
          </div>
          
          {(type === 'income' ? incomeChartData : expenseChartData) && 
           (type === 'income' ? incomeChartData : expenseChartData).length > 0 ? (
            <CustomBarChart data={type === 'income' ? incomeChartData : expenseChartData} />
          ) : (
            <div className="h-64 bg-gray-50 dark:bg-gray-700 rounded-lg flex items-center justify-center">
              <div className="text-center">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                  No {type === 'income' ? 'income' : 'expenses'} in the last 10 days
                </div>
                <div className="text-xs text-gray-400">
                  Add some {type === 'income' ? 'income' : 'expenses'} to see your daily breakdown
                </div>
                <button
                  onClick={() => openModal(type)}
                  className="mt-4 flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-200 font-medium bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-800"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Your First {type === 'income' ? 'Income' : 'Expense'}</span>
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Recent Activity - Only show in income/expense specific pages */}
      {(type === 'income' || type === 'expense') && (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="stat-card"
      >
        <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Recent {type === 'income' ? 'Income' : 'Expense'} Activity</h3>
          <div className="flex items-center space-x-3">
              <button
                onClick={() => downloadTransactionsAsExcel(type)}
                className="flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-200 font-medium bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-800"
                title="Download as Excel"
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </button>
            <button
              onClick={toggleEditMode}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-200 font-medium ${
                isEditMode 
                  ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800' 
                  : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800'
              }`}
            >
              <Edit3 className="w-4 h-4" />
              <span>{isEditMode ? 'Done' : 'Edit'}</span>
            </button>
              <button
                onClick={() => openModal(type)}
                className="flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-200 font-medium bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-800"
              >
                <Plus className="w-4 h-4" />
                <span>Add {type === 'income' ? 'Income' : 'Expense'}</span>
              </button>
          </div>
        </div>
        <div className="space-y-4">
            {(() => {
              const filteredTransactions = transactions.filter(t => !type || t.type === type)
              console.log(`Rendering ${filteredTransactions.length} ${type || 'all'} transactions out of ${transactions.length} total`)
              return filteredTransactions.length > 0 ? filteredTransactions.map((transaction, index) => (
            <div key={transaction._id || transaction.id || `transaction-${index}`} className={`flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg transition-all duration-200 ${
              isEditMode ? 'border-l-4 border-red-500' : ''
            }`}>
              <div className="flex items-center space-x-3 flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  transaction.type === 'income' ? 'bg-green-100 dark:bg-green-800' : 'bg-red-100 dark:bg-red-800'
                }`}>
                  {transaction.icon && transaction.icon.trim() !== '' ? (
                    <span className="text-xl">{transaction.icon}</span>
                  ) : transaction.type === 'income' ? (
                    <ArrowUpRight className="w-5 h-5 text-green-600" />
                  ) : (
                    <ArrowDownLeft className="w-5 h-5 text-red-600" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-gray-100">{transaction.description}</p>
                      <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                        <span>{transaction.time}</span>
                        {transaction.category && (
                          <>
                            <span>•</span>
                            <span className="capitalize">{transaction.category.replace('_', ' ')}</span>
                          </>
                        )}
                      </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <div className={`font-semibold ${
                  transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {transaction.type === 'income' ? '+' : '-'} ${transaction.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                
                {isEditMode && (
                  <button
                    onClick={() => handleDeleteTransaction(transaction._id || transaction.id)}
                    className="p-2 text-red-500 hover:text-red-700 hover:bg-red-100 dark:hover:bg-red-900 rounded-lg transition-all duration-200"
                    title="Delete transaction"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )) : (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <WalletIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No recent {type === 'income' ? 'income' : type === 'expense' ? 'expense' : ''} transactions</p>
                  {(type === 'income' || type === 'expense') && (
                    <button
                      onClick={() => openModal(type)}
                      className="mt-4 flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-200 font-medium bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-800 mx-auto"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Your First {type === 'income' ? 'Income' : 'Expense'}</span>
                    </button>
                  )}
            </div>
              )
            })()}
          </div>
        </motion.div>
      )}

      {/* Budget Alerts - Only show in main dashboard */}
      {!type && budgetAlerts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9 }}
          className="stat-card mb-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
              Budget Alerts
            </h3>
            <AlertTriangle className="w-5 h-5 text-orange-500" />
          </div>
          <div className="space-y-3">
            {budgetAlerts.map((alert, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                <div className="flex items-center space-x-3">
                  <AlertTriangle className="w-4 h-4 text-orange-500" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{alert.message}</span>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">{alert.category}</span>
              </div>
            ))}
        </div>
      </motion.div>
      )}

      {/* Transaction Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
            onClick={closeModal}
          >
            <div className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm rounded-3xl"></div>
            
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white dark:bg-gray-800 rounded-2xl p-8 w-full max-w-md shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  {modalType === 'send' && 'Send Money'}
                  {modalType === 'request' && 'Request Money'}
                  {modalType === 'bills' && 'Pay Bills'}
                  {modalType === 'topup' && 'Top Up Wallet'}
                  {modalType === 'income' && 'Add Income'}
                  {modalType === 'expense' && 'Add Expense'}
                </h2>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleTransaction} className="space-y-4">
                {/* Amount Field */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Amount
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="number"
                      name="amount"
                      value={formData.amount}
                      onChange={handleInputChange}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      required
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-all duration-200"
                    />
                  </div>
                </div>

                {/* Icon Picker */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Choose Icon (Optional)
                  </label>
                  <CustomEmojiPicker 
                    onEmojiSelect={handleEmojiSelect}
                    selectedEmoji={formData.icon}
                  />
                </div>

                {/* Recipient Field (for Send Money) */}
                {modalType === 'send' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Send to
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <input
                        type="text"
                        name="recipient"
                        value={formData.recipient}
                        onChange={handleInputChange}
                        placeholder="Email or phone number"
                        required
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-all duration-200"
                      />
                    </div>
                  </div>
                )}

                {/* Bill Type (for Pay Bills) */}
                {modalType === 'bills' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Bill Type
                    </label>
                    <select
                      name="billType"
                      value={formData.billType}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-all duration-200"
                    >
                      <option value="">Select bill type</option>
                      <option value="electricity">Electricity</option>
                      <option value="water">Water</option>
                      <option value="gas">Gas</option>
                      <option value="internet">Internet</option>
                      <option value="phone">Phone</option>
                      <option value="credit-card">Credit Card</option>
                      <option value="shopping">Shopping</option>
                      <option value="travel">Travel</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                )}

                                 {/* Category Field (for Income/Expense) */}
                 {(modalType === 'income' || modalType === 'expense') && (
                   <div>
                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                       Category (Optional)
                     </label>
                     <div className="space-y-2">
                       <select
                         name="category"
                         value={formData.category}
                         onChange={handleInputChange}
                         className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-all duration-200"
                       >
                         <option value="">Select a category</option>
                         {modalType === 'income' ? (
                           <>
                             <option value="salary">Salary</option>
                             <option value="freelance">Freelance</option>
                             <option value="investment">Investment</option>
                             <option value="business">Business</option>
                             <option value="bonus">Bonus</option>
                             <option value="gift">Gift</option>
                             <option value="other_income">Other Income</option>
                           </>
                         ) : (
                           <>
                             <option value="food">Food & Dining</option>
                             <option value="transportation">Transport</option>
                             <option value="housing">Housing</option>
                             <option value="utilities">Utilities</option>
                             <option value="shopping">Shopping</option>
                             <option value="entertainment">Entertainment</option>
                             <option value="healthcare">Healthcare</option>
                             <option value="education">Education</option>
                             <option value="travel">Travel</option>
                             <option value="insurance">Insurance</option>
                             <option value="debt">Debt</option>
                             <option value="savings">Savings</option>
                             <option value="other_expense">Other Expense</option>
                           </>
                         )}
                         <option value="custom">Write custom category...</option>
                       </select>
                       
                       {/* Custom Category Input */}
                       {formData.category === 'custom' && (
                         <input
                           type="text"
                           name="customCategory"
                           placeholder={`Enter your ${modalType} category...`}
                           value={formData.customCategory || ''}
                           onChange={handleInputChange}
                           className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-all duration-200"
                         />
                       )}
                     </div>
                  </div>
                )}

                {/* Date and Time Selection - Only for income and expense */}
                {(modalType === 'income' || modalType === 'expense') && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        When did this happen?
                      </label>
                      <div className="space-y-3">
                        <label className="flex items-center space-x-3 cursor-pointer">
                          <input
                            type="radio"
                            name="dateOption"
                            value="now"
                            checked={formData.dateOption === 'now'}
                            onChange={handleInputChange}
                            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                          />
                          <span className="text-sm text-gray-700 dark:text-gray-300">Right now (current time)</span>
                        </label>
                        <label className="flex items-center space-x-3 cursor-pointer">
                          <input
                            type="radio"
                            name="dateOption"
                            value="custom"
                            checked={formData.dateOption === 'custom'}
                            onChange={handleInputChange}
                            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                          />
                          <span className="text-sm text-gray-700 dark:text-gray-300">Different date/time</span>
                        </label>
                      </div>
                    </div>

                    {/* Custom Date and Time Fields */}
                    {formData.dateOption === 'custom' && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Date
                          </label>
                          <input
                            type="date"
                            name="customDate"
                            value={formData.customDate}
                            onChange={handleInputChange}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-all duration-200"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Time
                          </label>
                          <input
                            type="time"
                            name="customTime"
                            value={formData.customTime}
                            onChange={handleInputChange}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-all duration-200"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Description Field */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Description (Optional)
                  </label>
                  <input
                    type="text"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Add a note..."
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-all duration-200"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-4 pt-4">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex-1 px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all duration-200 font-medium shadow-lg hover:shadow-xl"
                  >
                    {modalType === 'send' && 'Send Money'}
                    {modalType === 'request' && 'Send Request'}
                    {modalType === 'bills' && 'Pay Bill'}
                    {modalType === 'topup' && 'Add Money'}
                    {modalType === 'income' && 'Add Income'}
                    {modalType === 'expense' && 'Add Expense'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default Wallet