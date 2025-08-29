const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Transaction = require('../models/Transaction');
const { authMiddleware } = require('../middleware/auth');
const { startOfDay, endOfDay, startOfMonth, endOfMonth, subDays, subMonths } = require('date-fns');
const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');
const router = express.Router();

// Helper function to emit real-time updates
const emitTransactionUpdate = (req, event, data) => {
  const io = req.app.get('io');
  if (io) {
    io.to(`user_${req.user._id}`).emit(event, data);
  }
};

// @route   GET /api/transactions
// @desc    Get user transactions with filtering, sorting, and pagination
// @access  Private
router.get('/', authMiddleware, [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('type').optional().isIn(['income', 'expense', 'transfer']).withMessage('Invalid transaction type'),
  query('category').optional().isString().withMessage('Category must be a string'),
  query('startDate').optional().isISO8601().withMessage('Start date must be a valid ISO date'),
  query('endDate').optional().isISO8601().withMessage('End date must be a valid ISO date'),
  query('search').optional().isString().withMessage('Search must be a string'),
  query('sortBy').optional().isIn(['date', 'amount', 'category']).withMessage('Invalid sort field'),
  query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('Sort order must be asc or desc')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      page = 1,
      limit = 20,
      type,
      category,
      startDate,
      endDate,
      search,
      sortBy = 'date',
      sortOrder = 'desc',
      account
    } = req.query;

    // Build filter object
    const filter = { 
      user: req.user._id,
      isDeleted: { $ne: true }
    };

    if (type) filter.type = type;
    if (category) filter.category = category;
    if (account) filter['account.name'] = account;

    // Date filtering
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    // Text search
    if (search) {
      filter.$text = { $search: search };
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query with pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Transaction.countDocuments(filter)
    ]);

    res.json({
      transactions,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      message: 'Server error retrieving transactions'
    });
  }
});

// @route   GET /api/transactions/wallet-balance
// @desc    Get user's wallet balance summary
// @access  Private
router.get('/wallet-balance', authMiddleware, async (req, res) => {
  try {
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
          total: { $sum: '$amount' }
        }
      }
    ]);

    const processedSummary = {
      income: 0,
      expenses: 0,
      balance: 0
    };

    summary.forEach(item => {
      if (item._id === 'income') {
        processedSummary.income = item.total;
      } else if (item._id === 'expense') {
        processedSummary.expenses = item.total;
      }
    });

    processedSummary.balance = processedSummary.income - processedSummary.expenses;

    res.json(processedSummary);

  } catch (error) {
    console.error('Get wallet balance error:', error);
    res.status(500).json({
      message: 'Server error retrieving wallet balance'
    });
  }
});

// @route   GET /api/transactions/recent
// @desc    Get recent transactions for wallet display
// @access  Private
router.get('/recent', authMiddleware, async (req, res) => {
  try {
    const transactions = await Transaction.find({
      user: req.user._id,
      isDeleted: { $ne: true }
    })
    .sort({ date: -1 })
    .limit(10)
    .lean();

    // Format transactions for wallet display
    const formattedTransactions = transactions.map(transaction => ({
      id: transaction._id,
      type: transaction.type,
      amount: transaction.amount,
      description: transaction.description,
      icon: transaction.icon,
      time: getRelativeTime(transaction.date),
      status: 'completed'
    }));

    res.json(formattedTransactions);

  } catch (error) {
    console.error('Get recent transactions error:', error);
    res.status(500).json({
      message: 'Server error retrieving recent transactions'
    });
  }
});

// Helper function to get relative time
function getRelativeTime(date) {
  const now = new Date();
  const diff = now - new Date(date);
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
  return new Date(date).toLocaleDateString();
}

// @route   GET /api/transactions/:id
// @desc    Get single transaction
// @access  Private
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!transaction) {
      return res.status(404).json({
        message: 'Transaction not found'
      });
    }

    res.json(transaction);
  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({
      message: 'Server error retrieving transaction'
    });
  }
});

// @route   POST /api/transactions
// @desc    Create new transaction
// @access  Private
router.post('/', authMiddleware, [
  body('type').isIn(['income', 'expense', 'transfer']).withMessage('Invalid transaction type'),
  body('amount').isNumeric().isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('description').trim().isLength({ min: 1, max: 200 }).withMessage('Description is required and must be under 200 characters'),
  body('category').isString().withMessage('Category is required'),
  body('date').optional().isISO8601().withMessage('Date must be a valid ISO date'),
  body('account.name').trim().isLength({ min: 1, max: 50 }).withMessage('Account name is required'),
  body('account.type').isIn(['checking', 'savings', 'credit_card', 'cash', 'investment', 'other']).withMessage('Invalid account type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    // Validate category based on transaction type
    const validIncomeCategories = ['salary', 'freelance', 'investment', 'business', 'gift', 'bonus', 'other_income'];
    const validExpenseCategories = ['food', 'transportation', 'housing', 'utilities', 'healthcare', 'entertainment', 'shopping', 'education', 'travel', 'insurance', 'debt', 'savings', 'other_expense'];
    
    if (req.body.type === 'income' && !validIncomeCategories.includes(req.body.category)) {
      return res.status(400).json({
        message: 'Invalid category for income transaction',
        validCategories: validIncomeCategories
      });
    }
    
    if (req.body.type === 'expense' && !validExpenseCategories.includes(req.body.category)) {
      return res.status(400).json({
        message: 'Invalid category for expense transaction',
        validCategories: validExpenseCategories
      });
    }

    const transactionData = {
      ...req.body,
      user: req.user._id,
      currency: req.body.currency || req.user.preferences.currency,
      date: req.body.date ? new Date(req.body.date) : new Date(),
      metadata: {
        source: 'manual',
        lastModifiedBy: req.user._id
      }
    };

    const transaction = new Transaction(transactionData);
    await transaction.save();

    // Emit real-time update
    emitTransactionUpdate(req, 'transaction-created', transaction);

    res.status(201).json({
      message: 'Transaction created successfully',
      transaction
    });

  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({
      message: 'Server error creating transaction'
    });
  }
});

// @route   PUT /api/transactions/:id
// @desc    Update transaction
// @access  Private
router.put('/:id', authMiddleware, [
  body('type').optional().isIn(['income', 'expense', 'transfer']).withMessage('Invalid transaction type'),
  body('amount').optional().isNumeric().isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('description').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Description must be under 200 characters'),
  body('category').optional().isString().withMessage('Category must be a string'),
  body('date').optional().isISO8601().withMessage('Date must be a valid ISO date')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const updates = {
      ...req.body,
      'metadata.lastModifiedBy': req.user._id
    };

    if (req.body.date) {
      updates.date = new Date(req.body.date);
    }

    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!transaction) {
      return res.status(404).json({
        message: 'Transaction not found'
      });
    }

    // Emit real-time update
    emitTransactionUpdate(req, 'transaction-updated', transaction);

    res.json({
      message: 'Transaction updated successfully',
      transaction
    });

  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({
      message: 'Server error updating transaction'
    });
  }
});

// @route   DELETE /api/transactions/:id
// @desc    Delete transaction (soft delete)
// @access  Private
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { 
        isDeleted: true,
        'metadata.lastModifiedBy': req.user._id
      },
      { new: true }
    );

    if (!transaction) {
      return res.status(404).json({
        message: 'Transaction not found'
      });
    }

    // Emit real-time update
    emitTransactionUpdate(req, 'transaction-deleted', { id: transaction._id });

    res.json({
      message: 'Transaction deleted successfully'
    });

  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({
      message: 'Server error deleting transaction'
    });
  }
});

// @route   POST /api/transactions/bulk
// @desc    Create multiple transactions
// @access  Private
router.post('/bulk', authMiddleware, [
  body('transactions').isArray({ min: 1, max: 100 }).withMessage('Transactions array is required (max 100)')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { transactions } = req.body;

    // Validate each transaction
    const validatedTransactions = transactions.map(t => ({
      ...t,
      user: req.user._id,
      currency: t.currency || req.user.preferences.currency,
      date: t.date ? new Date(t.date) : new Date(),
      metadata: {
        source: 'bulk',
        lastModifiedBy: req.user._id
      }
    }));

    const createdTransactions = await Transaction.insertMany(validatedTransactions);

    // Emit real-time update
    emitTransactionUpdate(req, 'transactions-bulk-created', {
      count: createdTransactions.length,
      transactions: createdTransactions
    });

    res.status(201).json({
      message: `${createdTransactions.length} transactions created successfully`,
      transactions: createdTransactions
    });

  } catch (error) {
    console.error('Bulk create transactions error:', error);
    res.status(500).json({
      message: 'Server error creating transactions'
    });
  }
});

// @route   GET /api/transactions/summary/overview
// @desc    Get transaction summary and overview
// @access  Private
router.get('/summary/overview', authMiddleware, [
  query('period').optional().isIn(['week', 'month', 'quarter', 'year']).withMessage('Invalid period')
], async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    
    let startDate, endDate = new Date();
    
    switch (period) {
      case 'week':
        startDate = subDays(endDate, 7);
        break;
      case 'month':
        startDate = startOfMonth(endDate);
        endDate = endOfMonth(endDate);
        break;
      case 'quarter':
        startDate = subMonths(endDate, 3);
        break;
      case 'year':
        startDate = subMonths(endDate, 12);
        break;
    }

    const [summary, categoryStats, recentTransactions] = await Promise.all([
      // Summary aggregation
      Transaction.aggregate([
        {
          $match: {
            user: req.user._id,
            date: { $gte: startDate, $lte: endDate }
          }
        },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
            count: { $sum: 1 },
            average: { $avg: '$amount' }
          }
        }
      ]),
      
      // Category breakdown
      Transaction.getCategoryStats(req.user._id, startDate, endDate),
      
      // Recent transactions
      Transaction.find({ user: req.user._id })
        .sort({ date: -1 })
        .limit(5)
        .lean()
    ]);

    // Process summary data
    const processedSummary = {
      income: 0,
      expense: 0,
      transfer: 0,
      net: 0,
      transactionCount: 0
    };

    summary.forEach(item => {
      processedSummary[item._id] = item.total;
      processedSummary.transactionCount += item.count;
    });

    processedSummary.net = processedSummary.income - processedSummary.expense;

    res.json({
      summary: processedSummary,
      categoryBreakdown: categoryStats,
      recentTransactions,
      period,
      dateRange: { startDate, endDate }
    });

  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({
      message: 'Server error retrieving summary'
    });
  }
});

// @route   GET /api/transactions/search
// @desc    Advanced transaction search
// @access  Private
router.get('/search', authMiddleware, [
  query('q').isString().isLength({ min: 1 }).withMessage('Search query is required'),
  query('filters').optional().isJSON().withMessage('Filters must be valid JSON')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { q, filters } = req.query;
    let parsedFilters = {};

    if (filters) {
      try {
        parsedFilters = JSON.parse(filters);
      } catch (error) {
        return res.status(400).json({
          message: 'Invalid filters JSON'
        });
      }
    }

    const searchFilter = {
      user: req.user._id,
      $text: { $search: q },
      ...parsedFilters
    };

    const transactions = await Transaction.find(searchFilter)
      .sort({ score: { $meta: 'textScore' }, date: -1 })
      .limit(50)
      .lean();

    res.json({
      query: q,
      results: transactions,
      count: transactions.length
    });

  } catch (error) {
    console.error('Search transactions error:', error);
    res.status(500).json({
      message: 'Server error searching transactions'
    });
  }
});

// @route   GET /api/transactions/export/excel
// @desc    Export user transactions to Excel file
// @access  Private
router.get('/export/excel', authMiddleware, [
  query('type').optional().isIn(['income', 'expense', 'transfer']).withMessage('Invalid transaction type'),
  query('startDate').optional().isISO8601().withMessage('Start date must be a valid ISO date'),
  query('endDate').optional().isISO8601().withMessage('End date must be a valid ISO date')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { type, startDate, endDate } = req.query;
    
    // Build query
    const query = { user: req.user._id };
    
    if (type) {
      query.type = type;
    }
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    // Fetch transactions
    const transactions = await Transaction.find(query)
      .sort({ date: -1 })
      .lean();

    // Prepare data for Excel
    const excelData = transactions.map(transaction => ({
      'Date': transaction.date.toISOString().split('T')[0],
      'Type': transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1),
      'Category': transaction.category || 'N/A',
      'Description': transaction.description || 'N/A',
      'Amount': transaction.amount,
      'Account': transaction.account || 'N/A',
      'Notes': transaction.notes || ''
    }));

    // Create workbook and worksheet
    const wb = xlsx.utils.book_new();
    const ws = xlsx.utils.json_to_sheet(excelData);
    
    // Add some styling
    const range = xlsx.utils.decode_range(ws['!ref']);
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const address = xlsx.utils.encode_col(C) + "1";
      if (!ws[address]) continue;
      ws[address].s = {
        font: { bold: true },
        fill: { fgColor: { rgb: "EFEFEF" } }
      };
    }
    
    xlsx.utils.book_append_sheet(wb, ws, 'Transactions');

    // Generate filename with timestamp
    const filename = `transactions_${new Date().toISOString().split('T')[0]}.xlsx`;
    const filepath = path.join(__dirname, '..', 'uploads', filename);
    
    // Ensure uploads directory exists
    const uploadsDir = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Write file
    xlsx.writeFile(wb, filepath);

    // Send file and clean up
    res.download(filepath, filename, (err) => {
      if (err) {
        console.error('Download error:', err);
        res.status(500).json({ message: 'Error downloading file' });
      }
      
      // Clean up file after download
      setTimeout(() => {
        if (fs.existsSync(filepath)) {
          fs.unlinkSync(filepath);
        }
      }, 5000);
    });

  } catch (error) {
    console.error('Export transactions error:', error);
    res.status(500).json({
      message: 'Server error exporting transactions'
    });
  }
});

module.exports = router; 