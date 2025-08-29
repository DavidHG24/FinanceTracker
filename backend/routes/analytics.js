const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const Transaction = require('../models/Transaction');
const { startOfMonth, endOfMonth, subMonths, subDays } = require('date-fns');
const router = express.Router();

// @route   GET /api/analytics/test
// @desc    Test endpoint to verify authentication
// @access  Private
router.get('/test', authMiddleware, async (req, res) => {
  console.log('Analytics test endpoint called by user:', req.user._id)
  res.json({ 
    message: 'Analytics test endpoint working',
    user: req.user._id,
    timestamp: new Date().toISOString()
  })
})

// @route   GET /api/analytics/dashboard
// @desc    Get comprehensive financial dashboard data
// @access  Private
router.get('/dashboard', authMiddleware, async (req, res) => {
  console.log('Analytics dashboard endpoint called by user:', req.user._id)
  try {
    const now = new Date();
    const sixMonthsAgo = subMonths(now, 6);
    const startOfCurrentMonth = startOfMonth(now);
    const endOfCurrentMonth = endOfMonth(now);
    const startOfLastMonth = startOfMonth(subMonths(now, 1));
    const endOfLastMonth = endOfMonth(subMonths(now, 1));

    // Get all user transactions
    const allTransactions = await Transaction.find({
      user: req.user._id,
      isDeleted: { $ne: true }
    }).sort({ date: -1 });

    console.log(`Found ${allTransactions.length} total transactions for user ${req.user._id}`);
    console.log('Sample transactions:', allTransactions.slice(0, 3).map(t => ({
      id: t._id,
      type: t.type,
      category: t.category,
      amount: t.amount,
      date: t.date
    })));

    // Calculate cash flow data for last 6 months
    const cashFlowData = [];
    for (let i = 5; i >= 0; i--) {
      const monthDate = subMonths(now, i);
      const monthStart = startOfMonth(monthDate);
      const monthEnd = endOfMonth(monthDate);
      
      const monthTransactions = allTransactions.filter(t => {
        const transactionDate = new Date(t.date);
        return transactionDate >= monthStart && transactionDate <= monthEnd;
      });

      const income = monthTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
      
      const expenses = monthTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      cashFlowData.push({
        month: monthDate.toLocaleDateString('en-US', { month: 'short' }),
        income: Math.round(income),
        expenses: Math.round(expenses),
        net: Math.round(income - expenses)
      });
    }

    // Calculate category breakdown with better filtering
    const categoryStats = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          isDeleted: { $ne: true },
          date: { $gte: sixMonthsAgo },
          category: { $exists: true, $ne: null, $ne: '' }
        }
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
          avgAmount: { $avg: '$amount' }
        }
      },
      {
        $sort: { total: -1 }
      }
    ]);

    console.log('Raw category stats:', categoryStats);

    const categoryBreakdown = categoryStats
      .filter(stat => stat._id && stat.total > 0) // Only include categories with data
      .map(stat => ({
        name: stat._id,
        value: Math.round(stat.total),
        count: stat.count,
        avgAmount: Math.round(stat.avgAmount)
      }))
      .slice(0, 8); // Top 8 categories

    console.log('Processed category breakdown:', categoryBreakdown);

    // Calculate financial metrics
    const currentMonthTransactions = allTransactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate >= startOfCurrentMonth && transactionDate <= endOfCurrentMonth;
    });

    const lastMonthTransactions = allTransactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate >= startOfLastMonth && transactionDate <= endOfLastMonth;
    });

    const currentMonthIncome = currentMonthTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const currentMonthExpenses = currentMonthTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const lastMonthIncome = lastMonthTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const lastMonthExpenses = lastMonthTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    // Calculate metrics
    const savingsRate = currentMonthIncome > 0 
      ? Math.round(((currentMonthIncome - currentMonthExpenses) / currentMonthIncome) * 100)
      : 0;

    const monthlyGrowth = lastMonthIncome > 0
      ? Math.round(((currentMonthIncome - lastMonthIncome) / lastMonthIncome) * 100)
      : 0;

    const avgIncome = allTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0) / Math.max(1, allTransactions.filter(t => t.type === 'income').length);

    const avgExpense = allTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0) / Math.max(1, allTransactions.filter(t => t.type === 'expense').length);

    const budgetUtilization = 85; // Mock value - would be calculated based on user's budget settings

    // Generate budget alerts
    const budgetAlerts = [];
    
    // Check if expenses are high compared to income
    if (currentMonthExpenses > currentMonthIncome * 0.8) {
      budgetAlerts.push({
        message: 'High expense ratio this month',
        category: 'Budget Warning',
        type: 'warning'
      });
    }

    // Check if spending is increasing
    if (currentMonthExpenses > lastMonthExpenses * 1.2) {
      budgetAlerts.push({
        message: 'Spending increased significantly',
        category: 'Spending Alert',
        type: 'alert'
      });
    }

    // Check for large transactions
    const largeTransactions = allTransactions
      .filter(t => t.type === 'expense' && t.amount > 500)
      .slice(0, 3);

    largeTransactions.forEach(transaction => {
      budgetAlerts.push({
        message: `Large expense: $${transaction.amount} - ${transaction.description}`,
        category: 'Large Transaction',
        type: 'info'
      });
    });

    const metrics = {
      savingsRate,
      avgIncome: Math.round(avgIncome),
      avgExpense: Math.round(avgExpense),
      monthlyGrowth,
      budgetUtilization
    };

    res.json({
      cashFlow: cashFlowData,
      categoryBreakdown,
      metrics,
      alerts: budgetAlerts.slice(0, 5) // Limit to 5 alerts
    });

  } catch (error) {
    console.error('Analytics dashboard error:', error);
    res.status(500).json({
      message: 'Server error retrieving analytics data'
    });
  }
});

// @route   GET /api/analytics/spending-trends
// @desc    Get spending trends over time
// @access  Private
router.get('/spending-trends', authMiddleware, async (req, res) => {
  try {
    const { period = 'month', days = 30 } = req.query;
    
    let startDate = new Date();
    if (period === 'week') {
      startDate = subDays(startDate, 7);
    } else if (period === 'month') {
      startDate = subDays(startDate, parseInt(days));
    } else if (period === 'quarter') {
      startDate = subMonths(startDate, 3);
    } else if (period === 'year') {
      startDate = subMonths(startDate, 12);
    }

    const transactions = await Transaction.find({
      user: req.user._id,
      isDeleted: { $ne: true },
      date: { $gte: startDate }
    }).sort({ date: 1 });

    // Group transactions by day
    const dailyData = {};
    transactions.forEach(transaction => {
      const date = new Date(transaction.date).toISOString().split('T')[0];
      if (!dailyData[date]) {
        dailyData[date] = { income: 0, expenses: 0 };
      }
      
      if (transaction.type === 'income') {
        dailyData[date].income += transaction.amount;
      } else if (transaction.type === 'expense') {
        dailyData[date].expenses += transaction.amount;
      }
    });

    const trends = Object.entries(dailyData).map(([date, data]) => ({
      date,
      income: Math.round(data.income),
      expenses: Math.round(data.expenses),
      net: Math.round(data.income - data.expenses)
    }));

    res.json({
      period,
      trends,
      summary: {
        totalIncome: Math.round(trends.reduce((sum, t) => sum + t.income, 0)),
        totalExpenses: Math.round(trends.reduce((sum, t) => sum + t.expenses, 0)),
        netCashFlow: Math.round(trends.reduce((sum, t) => sum + t.net, 0))
      }
    });

  } catch (error) {
    console.error('Spending trends error:', error);
    res.status(500).json({
      message: 'Server error retrieving spending trends'
    });
  }
});

// @route   GET /api/analytics/category-breakdown
// @desc    Get detailed category breakdown
// @access  Private
router.get('/category-breakdown', authMiddleware, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    
    let startDate = new Date();
    if (period === 'week') {
      startDate = subDays(startDate, 7);
    } else if (period === 'month') {
      startDate = subMonths(startDate, 1);
    } else if (period === 'quarter') {
      startDate = subMonths(startDate, 3);
    } else if (period === 'year') {
      startDate = subMonths(startDate, 12);
    }

    const categoryStats = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          isDeleted: { $ne: true },
          date: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            category: '$category',
            type: '$type'
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
          average: { $avg: '$amount' }
        }
      },
      {
        $sort: { total: -1 }
      }
    ]);

    const breakdown = categoryStats.map(stat => ({
      category: stat._id.category || 'Uncategorized',
      type: stat._id.type,
      total: Math.round(stat.total),
      count: stat.count,
      average: Math.round(stat.average)
    }));

    res.json({
      period,
      breakdown,
      summary: {
        totalCategories: breakdown.length,
        totalTransactions: breakdown.reduce((sum, item) => sum + item.count, 0),
        totalAmount: breakdown.reduce((sum, item) => sum + item.total, 0)
      }
    });

  } catch (error) {
    console.error('Category breakdown error:', error);
    res.status(500).json({
      message: 'Server error retrieving category breakdown'
    });
  }
});

// @route   GET /api/analytics/cash-flow
// @desc    Get cash flow analysis
// @access  Private
router.get('/cash-flow', authMiddleware, async (req, res) => {
  try {
    const { months = 6 } = req.query;
    const startDate = subMonths(new Date(), parseInt(months));

    const transactions = await Transaction.find({
      user: req.user._id,
      isDeleted: { $ne: true },
      date: { $gte: startDate }
    }).sort({ date: 1 });

    // Group by month
    const monthlyData = {};
    transactions.forEach(transaction => {
      const monthKey = new Date(transaction.date).toISOString().slice(0, 7); // YYYY-MM
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { income: 0, expenses: 0, transactions: [] };
      }
      
      if (transaction.type === 'income') {
        monthlyData[monthKey].income += transaction.amount;
      } else if (transaction.type === 'expense') {
        monthlyData[monthKey].expenses += transaction.amount;
      }
      
      monthlyData[monthKey].transactions.push(transaction);
    });

    const cashFlow = Object.entries(monthlyData).map(([month, data]) => ({
      month: new Date(month + '-01').toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short' 
      }),
      income: Math.round(data.income),
      expenses: Math.round(data.expenses),
      net: Math.round(data.income - data.expenses),
      transactionCount: data.transactions.length
    }));

    // Calculate cash flow metrics
    const totalIncome = cashFlow.reduce((sum, month) => sum + month.income, 0);
    const totalExpenses = cashFlow.reduce((sum, month) => sum + month.expenses, 0);
    const averageMonthlyIncome = totalIncome / cashFlow.length;
    const averageMonthlyExpenses = totalExpenses / cashFlow.length;

    res.json({
      cashFlow,
      metrics: {
        totalIncome: Math.round(totalIncome),
        totalExpenses: Math.round(totalExpenses),
        netCashFlow: Math.round(totalIncome - totalExpenses),
        averageMonthlyIncome: Math.round(averageMonthlyIncome),
        averageMonthlyExpenses: Math.round(averageMonthlyExpenses),
        monthsAnalyzed: cashFlow.length
      }
    });

  } catch (error) {
    console.error('Cash flow error:', error);
    res.status(500).json({
      message: 'Server error retrieving cash flow data'
    });
  }
});

// @route   GET /api/analytics/account-balances
// @desc    Get account balances and distribution
// @access  Private
router.get('/account-balances', authMiddleware, async (req, res) => {
  try {
    const accountStats = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          isDeleted: { $ne: true }
        }
      },
      {
        $group: {
          _id: '$account.name',
          total: { $sum: '$amount' },
          income: {
            $sum: {
              $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0]
            }
          },
          expenses: {
            $sum: {
              $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0]
            }
          },
          transactionCount: { $sum: 1 }
        }
      },
      {
        $sort: { total: -1 }
      }
    ]);

    const accounts = accountStats.map(stat => ({
      name: stat._id || 'Unknown Account',
      balance: Math.round(stat.income - stat.expenses),
      totalIncome: Math.round(stat.income),
      totalExpenses: Math.round(stat.expenses),
      transactionCount: stat.transactionCount
    }));

    const totalBalance = accounts.reduce((sum, account) => sum + account.balance, 0);

    res.json({
      accounts,
      summary: {
        totalBalance: Math.round(totalBalance),
        totalAccounts: accounts.length,
        averageBalance: Math.round(totalBalance / accounts.length)
      }
    });

  } catch (error) {
    console.error('Account balances error:', error);
    res.status(500).json({
      message: 'Server error retrieving account balances'
    });
  }
});

// @route   GET /api/analytics/export
// @desc    Export analytics data
// @access  Private
router.get('/export', authMiddleware, async (req, res) => {
  try {
    const { type = 'summary', format = 'json' } = req.query;
    
    let data;
    
    switch (type) {
      case 'summary':
        // Get summary data
        const summary = await Transaction.aggregate([
        {
          $match: {
            user: req.user._id,
            isDeleted: { $ne: true }
          }
        },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        }
        ]);
        
        data = {
          type: 'summary',
          generatedAt: new Date().toISOString(),
          summary
        };
        break;
        
      case 'transactions':
        // Get all transactions
        const transactions = await Transaction.find({
          user: req.user._id,
          isDeleted: { $ne: true }
        }).sort({ date: -1 });
        
        data = {
          type: 'transactions',
          generatedAt: new Date().toISOString(),
          transactions: transactions.map(t => ({
            id: t._id,
            type: t.type,
            amount: t.amount,
            description: t.description,
            category: t.category,
            date: t.date,
            account: t.account
          }))
        };
        break;
        
      default:
        return res.status(400).json({
          message: 'Invalid export type'
        });
    }
    
    if (format === 'json') {
      res.json(data);
    } else {
      // For other formats, you could implement CSV, Excel, etc.
      res.status(400).json({
        message: 'Format not supported yet'
      });
    }

  } catch (error) {
    console.error('Analytics export error:', error);
    res.status(500).json({
      message: 'Server error exporting analytics data'
    });
  }
});

// @route   GET /api/analytics/debug-categories
// @desc    Debug endpoint to check category data
// @access  Private
router.get('/debug-categories', authMiddleware, async (req, res) => {
  try {
    const transactions = await Transaction.find({
            user: req.user._id,
            isDeleted: { $ne: true }
    }).select('type category amount date description').lean();

    const categoryStats = {};
    
    transactions.forEach(t => {
      if (t.category) {
        if (!categoryStats[t.category]) {
          categoryStats[t.category] = {
            total: 0,
            count: 0,
            transactions: []
          };
        }
        categoryStats[t.category].total += t.amount;
        categoryStats[t.category].count += 1;
        categoryStats[t.category].transactions.push({
          amount: t.amount,
          type: t.type,
          date: t.date,
          description: t.description
        });
      }
    });

    res.json({
      totalTransactions: transactions.length,
      transactionsWithCategories: transactions.filter(t => t.category).length,
      categoryStats,
      sampleTransactions: transactions.slice(0, 10)
    });

  } catch (error) {
    console.error('Debug categories error:', error);
    res.status(500).json({ message: 'Error debugging categories' });
  }
});

module.exports = router;