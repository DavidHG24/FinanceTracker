const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    required: true,
    enum: ['income', 'expense', 'transfer'],
    index: true
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0.01, 'Amount must be greater than 0']
  },
  currency: {
    type: String,
    required: true,
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'MXN']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [200, 'Description cannot exceed 200 characters']
  },
  icon: {
    type: String,
    trim: true,
    maxlength: [10, 'Icon cannot exceed 10 characters']
  },
  category: {
    type: String,
    required: true,
    enum: [
      // Income categories
      'salary', 'freelance', 'investment', 'business', 'gift', 'bonus', 'other_income',
      // Expense categories
      'food', 'transportation', 'housing', 'utilities', 'healthcare', 'entertainment',
      'shopping', 'education', 'travel', 'insurance', 'debt', 'savings', 'other_expense',
      // Transfer categories
      'transfer_in', 'transfer_out'
    ],
    index: true
  },
  subcategory: {
    type: String,
    trim: true,
    maxlength: [50, 'Subcategory cannot exceed 50 characters']
  },
  date: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  account: {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: [50, 'Account name cannot exceed 50 characters']
    },
    type: {
      type: String,
      required: true,
      enum: ['checking', 'savings', 'credit_card', 'cash', 'investment', 'other']
    }
  },
  merchant: {
    name: String,
    location: String,
    category: String
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [30, 'Tag cannot exceed 30 characters']
  }],
  isRecurring: {
    type: Boolean,
    default: false
  },
  recurringConfig: {
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly']
    },
    endDate: Date,
    nextDate: Date,
    count: Number // How many times to repeat
  },
  ai: {
    categorized: {
      type: Boolean,
      default: false
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1
    },
    suggestions: [{
      category: String,
      confidence: Number,
      reason: String
    }],
    insights: [{
      type: String,
      message: String,
      importance: {
        type: String,
        enum: ['low', 'medium', 'high']
      },
      createdAt: {
        type: Date,
        default: Date.now
      }
    }]
  },
  attachments: [{
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    url: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  location: {
    latitude: Number,
    longitude: Number,
    address: String
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  status: {
    type: String,
    default: 'completed',
    enum: ['pending', 'completed', 'cancelled', 'failed']
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  metadata: {
    source: {
      type: String,
      enum: ['manual', 'import', 'api', 'recurring'],
      default: 'manual'
    },
    importId: String,
    externalId: String,
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }
}, {
  timestamps: true
});

// Compound indexes for better query performance
transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, type: 1, date: -1 });
transactionSchema.index({ user: 1, category: 1, date: -1 });
transactionSchema.index({ user: 1, 'account.type': 1, date: -1 });
transactionSchema.index({ user: 1, isDeleted: 1, date: -1 });

// Text index for search functionality
transactionSchema.index({
  description: 'text',
  'merchant.name': 'text',
  notes: 'text',
  tags: 'text'
});

// Virtual for formatted amount with currency
transactionSchema.virtual('formattedAmount').get(function() {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.currency
  });
  return formatter.format(this.amount);
});

// Virtual for transaction age in days
transactionSchema.virtual('ageInDays').get(function() {
  return Math.floor((Date.now() - this.date.getTime()) / (1000 * 60 * 60 * 24));
});

// Static method to get category statistics
transactionSchema.statics.getCategoryStats = function(userId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        date: { $gte: startDate, $lte: endDate },
        isDeleted: false
      }
    },
    {
      $group: {
        _id: { type: '$type', category: '$category' },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' }
      }
    },
    {
      $sort: { total: -1 }
    }
  ]);
};

// Static method to get monthly trends
transactionSchema.statics.getMonthlyTrends = function(userId, months = 12) {
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months);
  
  return this.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        date: { $gte: startDate },
        isDeleted: false
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          type: '$type'
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { '_id.year': 1, '_id.month': 1, '_id.type': 1 }
    }
  ]);
};

// Method to check if transaction needs AI analysis
transactionSchema.methods.needsAIAnalysis = function() {
  return !this.ai.categorized || 
         this.ai.confidence < 0.8 || 
         this.ai.insights.length === 0;
};

// Method to add AI insight
transactionSchema.methods.addAIInsight = function(type, message, importance = 'medium') {
  this.ai.insights.push({
    type,
    message,
    importance,
    createdAt: new Date()
  });
  
  // Keep only the latest 5 insights
  if (this.ai.insights.length > 5) {
    this.ai.insights = this.ai.insights.slice(-5);
  }
  
  return this.save();
};

// Pre-save middleware
transactionSchema.pre('save', function(next) {
  // Set currency from user preferences if not set
  if (!this.currency && this.user) {
    // This would require populating user, so we'll set default
    this.currency = 'USD';
  }
  
  // Auto-generate subcategory for common patterns
  if (!this.subcategory && this.category === 'food') {
    if (this.description.toLowerCase().includes('restaurant')) {
      this.subcategory = 'dining_out';
    } else if (this.description.toLowerCase().includes('grocery')) {
      this.subcategory = 'groceries';
    }
  }
  
  next();
});

// Remove soft-deleted transactions from normal queries
transactionSchema.pre(/^find/, function(next) {
  this.find({ isDeleted: { $ne: true } });
  next();
});

module.exports = mongoose.model('Transaction', transactionSchema); 