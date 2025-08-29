const mongoose = require('mongoose');

const AIResponseSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ['insights', 'budget', 'question', 'categorization']
  },
  question: {
    type: String,
    required: false
  },
  response: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  metadata: {
    tokens: Number,
    cost: Number,
    model: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  isArchived: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for efficient queries
AIResponseSchema.index({ user: 1, type: 1, createdAt: -1 });
AIResponseSchema.index({ user: 1, isArchived: 1 });

module.exports = mongoose.model('AIResponse', AIResponseSchema); 