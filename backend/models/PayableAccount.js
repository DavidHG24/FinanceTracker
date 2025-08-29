const mongoose = require('mongoose');

const PayableAccountSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  paidAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  dueDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'paid', 'overdue', 'partial'],
    default: 'pending'
  },
  category: {
    type: String,
    enum: ['utilities', 'insurance', 'debt', 'housing', 'entertainment', 'shopping', 'healthcare', 'education', 'transportation', 'other'],
    required: true
  },
  description: {
    type: String,
    trim: true
  },
  recurring: {
    type: Boolean,
    default: false
  },
  recurringInterval: {
    type: String,
    enum: ['monthly', 'quarterly', 'yearly'],
    default: 'monthly'
  },
  paymentHistory: [{
    amount: {
      type: Number,
      required: true
    },
    date: {
      type: Date,
      default: Date.now
    },
    method: {
      type: String,
      enum: ['cash', 'card', 'transfer', 'other'],
      default: 'transfer'
    },
    notes: String
  }],
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for efficient queries
PayableAccountSchema.index({ user: 1, status: 1, dueDate: 1 });
PayableAccountSchema.index({ user: 1, category: 1 });
PayableAccountSchema.index({ user: 1, isDeleted: 1 });

// Virtual for remaining amount
PayableAccountSchema.virtual('remainingAmount').get(function() {
  return this.amount - this.paidAmount;
});

// Virtual for payment progress percentage
PayableAccountSchema.virtual('progressPercentage').get(function() {
  if (this.amount === 0) return 0;
  return Math.round((this.paidAmount / this.amount) * 100);
});

// Method to update status based on due date and payment
PayableAccountSchema.methods.updateStatus = function() {
  const now = new Date();
  const isOverdue = this.dueDate < now;
  const isFullyPaid = this.paidAmount >= this.amount;
  const hasPartialPayment = this.paidAmount > 0 && this.paidAmount < this.amount;

  if (isFullyPaid) {
    this.status = 'paid';
  } else if (isOverdue) {
    this.status = 'overdue';
  } else if (hasPartialPayment) {
    this.status = 'partial';
  } else {
    this.status = 'pending';
  }
};

// Pre-save middleware to update status
PayableAccountSchema.pre('save', function(next) {
  this.updateStatus();
  next();
});

module.exports = mongoose.model('PayableAccount', PayableAccountSchema); 