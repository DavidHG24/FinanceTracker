const express = require('express');
const { body, query, validationResult } = require('express-validator');
const PayableAccount = require('../models/PayableAccount');
const { authMiddleware } = require('../middleware/auth');
const router = express.Router();

// Helper function to emit real-time updates
const emitPayableAccountUpdate = (req, event, data) => {
  const io = req.app.get('io');
  if (io) {
    io.to(`user_${req.user._id}`).emit(event, data);
  }
};

// @route   GET /api/payable-accounts
// @desc    Get user's payable accounts with filtering and pagination
// @access  Private
router.get('/', authMiddleware, [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('status').optional().isIn(['pending', 'paid', 'overdue', 'partial']).withMessage('Invalid status'),
  query('category').optional().isString().withMessage('Category must be a string'),
  query('sortBy').optional().isIn(['dueDate', 'amount', 'name', 'status']).withMessage('Invalid sort field'),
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
      status,
      category,
      sortBy = 'dueDate',
      sortOrder = 'asc'
    } = req.query;

    // Build filter object
    const filter = { 
      user: req.user._id,
      isDeleted: { $ne: true }
    };

    if (status) filter.status = status;
    if (category) filter.category = category;

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query with pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [accounts, total] = await Promise.all([
      PayableAccount.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      PayableAccount.countDocuments(filter)
    ]);

    res.json({
      accounts,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get payable accounts error:', error);
    res.status(500).json({ message: 'Error retrieving payable accounts' });
  }
});

// @route   POST /api/payable-accounts
// @desc    Create a new payable account
// @access  Private
router.post('/', authMiddleware, [
  body('name').notEmpty().trim().withMessage('Name is required'),
  body('amount').isFloat({ min: 0 }).withMessage('Amount must be a positive number'),
  body('dueDate').isISO8601().withMessage('Due date must be a valid date'),
  body('category').isIn(['utilities', 'insurance', 'debt', 'housing', 'entertainment', 'shopping', 'healthcare', 'education', 'transportation', 'other']).withMessage('Invalid category'),
  body('description').optional().isString().trim(),
  body('recurring').optional().isBoolean(),
  body('recurringInterval').optional().isIn(['monthly', 'quarterly', 'yearly'])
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
      name,
      amount,
      dueDate,
      category,
      description,
      recurring = false,
      recurringInterval
    } = req.body;

    const payableAccount = new PayableAccount({
      user: req.user._id,
      name,
      amount,
      dueDate,
      category,
      description,
      recurring,
      recurringInterval
    });

    await payableAccount.save();

    // Emit real-time update
    emitPayableAccountUpdate(req, 'payable-account-created', payableAccount);

    res.status(201).json({
      message: 'Payable account created successfully',
      account: payableAccount
    });
  } catch (error) {
    console.error('Create payable account error:', error);
    res.status(500).json({ message: 'Error creating payable account' });
  }
});

// @route   PUT /api/payable-accounts/:id
// @desc    Update a payable account
// @access  Private
router.put('/:id', authMiddleware, [
  body('name').optional().notEmpty().trim().withMessage('Name cannot be empty'),
  body('amount').optional().isFloat({ min: 0 }).withMessage('Amount must be a positive number'),
  body('dueDate').optional().isISO8601().withMessage('Due date must be a valid date'),
  body('category').optional().isIn(['utilities', 'insurance', 'debt', 'housing', 'entertainment', 'shopping', 'healthcare', 'education', 'transportation', 'other']).withMessage('Invalid category'),
  body('description').optional().isString().trim(),
  body('recurring').optional().isBoolean(),
  body('recurringInterval').optional().isIn(['monthly', 'quarterly', 'yearly'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const account = await PayableAccount.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDeleted: { $ne: true }
    });

    if (!account) {
      return res.status(404).json({ message: 'Payable account not found' });
    }

    // Update fields
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        account[key] = req.body[key];
      }
    });

    await account.save();

    // Emit real-time update
    emitPayableAccountUpdate(req, 'payable-account-updated', account);

    res.json({
      message: 'Payable account updated successfully',
      account
    });
  } catch (error) {
    console.error('Update payable account error:', error);
    res.status(500).json({ message: 'Error updating payable account' });
  }
});

// @route   DELETE /api/payable-accounts/:id
// @desc    Delete a payable account
// @access  Private
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const account = await PayableAccount.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDeleted: { $ne: true }
    });

    if (!account) {
      return res.status(404).json({ message: 'Payable account not found' });
    }

    account.isDeleted = true;
    await account.save();

    // Emit real-time update
    emitPayableAccountUpdate(req, 'payable-account-deleted', { id: req.params.id });

    res.json({ message: 'Payable account deleted successfully' });
  } catch (error) {
    console.error('Delete payable account error:', error);
    res.status(500).json({ message: 'Error deleting payable account' });
  }
});

// @route   POST /api/payable-accounts/:id/payment
// @desc    Add a payment to a payable account
// @access  Private
router.post('/:id/payment', authMiddleware, [
  body('amount').isFloat({ min: 0.01 }).withMessage('Payment amount must be a positive number'),
  body('method').optional().isIn(['cash', 'card', 'transfer', 'other']),
  body('notes').optional().isString().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const account = await PayableAccount.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDeleted: { $ne: true }
    });

    if (!account) {
      return res.status(404).json({ message: 'Payable account not found' });
    }

    const { amount, method = 'transfer', notes } = req.body;

    // Add payment to history
    account.paymentHistory.push({
      amount,
      method,
      notes
    });

    // Update paid amount
    account.paidAmount += amount;

    await account.save();

    // Emit real-time update
    emitPayableAccountUpdate(req, 'payable-account-updated', account);

    res.json({
      message: 'Payment added successfully',
      account
    });
  } catch (error) {
    console.error('Add payment error:', error);
    res.status(500).json({ message: 'Error adding payment' });
  }
});

// @route   GET /api/payable-accounts/stats
// @desc    Get payable accounts statistics
// @access  Private
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const accounts = await PayableAccount.find({
      user: req.user._id,
      isDeleted: { $ne: true }
    }).lean();

    const stats = {
      total: accounts.length,
      paid: accounts.filter(acc => acc.status === 'paid').length,
      pending: accounts.filter(acc => acc.status === 'pending').length,
      overdue: accounts.filter(acc => acc.status === 'overdue').length,
      partial: accounts.filter(acc => acc.status === 'partial').length,
      totalAmount: accounts.reduce((sum, acc) => sum + acc.amount, 0),
      totalPaid: accounts.reduce((sum, acc) => sum + acc.paidAmount, 0),
      totalRemaining: accounts.reduce((sum, acc) => sum + (acc.amount - acc.paidAmount), 0)
    };

    res.json(stats);
  } catch (error) {
    console.error('Get payable accounts stats error:', error);
    res.status(500).json({ message: 'Error retrieving payable accounts statistics' });
  }
});

module.exports = router; 