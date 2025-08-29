const express = require('express');
const { body, query, validationResult } = require('express-validator');
const OpenAI = require('openai');
const Transaction = require('../models/Transaction');
const AIResponse = require('../models/AIResponse');
const { authMiddleware } = require('../middleware/auth');
const router = express.Router();

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Helper function to get transaction context for AI
const getTransactionContext = async (userId, limit = 20) => {
  const recentTransactions = await Transaction.find({ 
    user: userId,
    isDeleted: { $ne: true } // Exclude deleted transactions
  })
    .sort({ date: -1 })
    .limit(limit)
    .select('description category amount type date')
    .lean();
  
  return recentTransactions.map(t => ({
    description: t.description,
    category: t.category,
    amount: t.amount,
    type: t.type
  }));
};

// Helper function to save AI responses
const saveAIResponse = async (userId, type, response, question = null, metadata = {}) => {
  try {
    const aiResponse = new AIResponse({
      user: userId,
      type,
      question,
      response,
      metadata: {
        tokens: metadata.tokens || 0,
        cost: metadata.cost || 0,
        model: metadata.model || 'gpt-3.5-turbo',
        timestamp: new Date()
      }
    });
    
    await aiResponse.save();
    console.log(`AI response saved for user ${userId}, type: ${type}`);
    return aiResponse;
  } catch (error) {
    console.error('Error saving AI response:', error);
    // Don't fail the main request if saving fails
    return null;
  }
};

// @route   POST /api/ai/categorize
// @desc    Categorize a transaction using AI
// @access  Private
router.post('/categorize', authMiddleware, [
  body('description').trim().isLength({ min: 1, max: 200 }).withMessage('Description is required'),
  body('amount').optional().isNumeric().withMessage('Amount must be numeric'),
  body('merchant').optional().isString().withMessage('Merchant must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { description, amount, merchant } = req.body;

    // Get user's transaction history for context
    const transactionContext = await getTransactionContext(req.user._id);

    const prompt = `
You are a financial expert AI that categorizes transactions. Based on the following transaction details and the user's historical transaction patterns, categorize this transaction.

Transaction to categorize:
- Description: ${description}
${amount ? `- Amount: $${amount}` : ''}
${merchant ? `- Merchant: ${merchant}` : ''}

User's recent transaction patterns:
${transactionContext.map(t => `- ${t.description}: ${t.category} ($${t.amount})`).join('\n')}

Available categories:
Income: salary, freelance, investment, business, gift, bonus, other_income
Expense: food, transportation, housing, utilities, healthcare, entertainment, shopping, education, travel, insurance, debt, savings, other_expense
Transfer: transfer_in, transfer_out

Please respond with a JSON object containing:
{
  "category": "suggested_category",
  "confidence": 0.95,
  "reasoning": "Brief explanation of why this category was chosen",
  "subcategory": "optional_subcategory",
  "alternatives": [
    {"category": "alternative1", "confidence": 0.8},
    {"category": "alternative2", "confidence": 0.6}
  ]
}
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a helpful financial categorization assistant. Always respond with valid JSON."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 500
    });

    let aiResponse;
    try {
      aiResponse = JSON.parse(completion.choices[0].message.content);
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      return res.status(500).json({
        message: 'AI response parsing failed'
      });
    }

    // Save AI response
    const usage = {
      tokens: completion.usage.total_tokens,
      cost: completion.usage.total_tokens * 0.000002 // Approximate cost
    };
    
    await saveAIResponse(req.user._id, 'categorize', aiResponse, null, usage);

    res.json({
      categorization: aiResponse,
      usage: usage
    });

  } catch (error) {
    console.error('AI categorization error:', error);
    res.status(500).json({
      message: 'Server error during AI categorization'
    });
  }
});

// @route   POST /api/ai/insights
// @desc    Get AI insights for user's financial data
// @access  Private
router.post('/insights', authMiddleware, [
  query('period').optional().isIn(['week', 'month', 'quarter', 'year']).withMessage('Invalid period'),
  query('focus').optional().isIn(['spending', 'saving', 'categories', 'trends']).withMessage('Invalid focus area')
], async (req, res) => {
  try {
    const { period = 'month', focus = 'spending' } = req.query;

    // Get user's transaction data for analysis
    const endDate = new Date();
    let startDate;
    
    switch (period) {
      case 'week':
        startDate = new Date(endDate.getTime() - (7 * 24 * 60 * 60 * 1000));
        break;
      case 'month':
        startDate = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
        break;
      case 'quarter':
        startDate = new Date(endDate.getTime() - (90 * 24 * 60 * 60 * 1000));
        break;
      case 'year':
        startDate = new Date(endDate.getFullYear(), 0, 1);
        break;
    }

    // Get all transactions for the period
    const transactions = await Transaction.find({
      user: req.user._id,
      date: { $gte: startDate, $lte: endDate },
      isDeleted: { $ne: true }
    }).lean();

    // Get payable accounts data
    const PayableAccount = require('../models/PayableAccount');
    const payableAccounts = await PayableAccount.find({
      user: req.user._id,
      isDeleted: { $ne: true }
    }).lean();

    // Calculate real totals (not averages)
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const totalPayableAccounts = payableAccounts.reduce((sum, account) => sum + account.amount, 0);
    const netBalance = totalIncome - totalExpenses;

    // Get category breakdown for expenses
    const expenseCategories = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      const category = t.category || 'Uncategorized';
      expenseCategories[category] = (expenseCategories[category] || 0) + t.amount;
    });

    // Get top spending categories
    const topCategories = Object.entries(expenseCategories)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([category, amount]) => ({ category, amount }));

    const prompt = `
You are a personal finance advisor AI. Analyze the following REAL financial data and provide actionable insights.

Period: ${period}
Focus area: ${focus}

REAL Financial Data (not averages):
- Total Income: $${totalIncome.toFixed(2)}
- Total Expenses: $${totalExpenses.toFixed(2)}
- Net Balance: $${netBalance.toFixed(2)}
- Payable Accounts Total: $${totalPayableAccounts.toFixed(2)}
- Number of transactions: ${transactions.length}
- Number of payable accounts: ${payableAccounts.length}

Top spending categories (real amounts):
${topCategories.map(cat => `- ${cat.category}: $${cat.amount.toFixed(2)}`).join('\n')}

Payable Accounts Summary:
${payableAccounts.map(account => `- ${account.name}: $${account.amount.toFixed(2)} (${account.status})`).join('\n')}

Based on this REAL data, provide insights focusing on ${focus}. Include:
1. Key observations about spending patterns
2. Specific actionable recommendations
3. Potential areas for improvement
4. Warning signs or red flags (if any)

Respond with a JSON object:
{
  "insights": [
    {
      "type": "observation|recommendation|warning",
      "title": "Brief title",
      "message": "Detailed explanation",
      "importance": "high|medium|low",
      "actionable": true/false
    }
  ],
  "summary": "Brief overall financial health assessment",
  "score": 85 // Financial health score out of 100
}
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are an expert financial advisor. Provide helpful, specific, and actionable financial insights based on REAL data. Always respond with valid JSON."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.4,
      max_tokens: 800
    });

    let aiResponse;
    try {
      aiResponse = JSON.parse(completion.choices[0].message.content);
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      return res.status(500).json({
        message: 'AI response parsing failed'
      });
    }

    // Save AI response
    const usage = {
      tokens: completion.usage.total_tokens,
      cost: completion.usage.total_tokens * 0.000002
    };
    
    await saveAIResponse(req.user._id, 'insights', aiResponse, null, usage);

    res.json({
      insights: aiResponse,
      period,
      focus,
      dataRange: { startDate, endDate },
      realData: {
        totalIncome,
        totalExpenses,
        netBalance,
        totalPayableAccounts,
        transactionCount: transactions.length,
        payableAccountsCount: payableAccounts.length
      },
      usage
    });

  } catch (error) {
    console.error('AI insights error:', error);
    res.status(500).json({
      message: 'Server error generating insights'
    });
  }
});

// @route   POST /api/ai/budget-recommendations
// @desc    Get AI budget recommendations
// @access  Private
router.post('/budget-recommendations', authMiddleware, async (req, res) => {
  try {
    // Get all transactions (not just last 3 months)
    const transactions = await Transaction.find({
      user: req.user._id,
      isDeleted: { $ne: true }
    }).lean();

    // Get payable accounts data
    const PayableAccount = require('../models/PayableAccount');
    const payableAccounts = await PayableAccount.find({
      user: req.user._id,
      isDeleted: { $ne: true }
    }).lean();

    // Calculate real totals (not averages)
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const totalPayableAccounts = payableAccounts.reduce((sum, account) => sum + account.amount, 0);
    const netBalance = totalIncome - totalExpenses;

    // Calculate real spending by category
    const categoryTotals = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      const category = t.category || 'Uncategorized';
      categoryTotals[category] = (categoryTotals[category] || 0) + t.amount;
    });

    // Calculate monthly averages based on actual data
    const monthsOfData = Math.max(1, (new Date() - new Date(Math.min(...transactions.map(t => t.date)))) / (1000 * 60 * 60 * 24 * 30));
    
    const monthlyIncome = totalIncome / monthsOfData;
    const monthlyExpenses = totalExpenses / monthsOfData;
    const monthlyPayableAccounts = totalPayableAccounts / monthsOfData;

    // Calculate monthly averages by category
    const categoryAverages = {};
    Object.keys(categoryTotals).forEach(category => {
      categoryAverages[category] = categoryTotals[category] / monthsOfData;
    });

    const prompt = `
You are a personal finance expert specializing in budget planning. Based on the user's REAL spending patterns, create a realistic monthly budget recommendation.

User's REAL Financial Profile:
- Total Income (all time): $${totalIncome.toFixed(2)}
- Total Expenses (all time): $${totalExpenses.toFixed(2)}
- Net Balance: $${netBalance.toFixed(2)}
- Payable Accounts Total: $${totalPayableAccounts.toFixed(2)}
- Months of data: ${monthsOfData.toFixed(1)}

Monthly Averages (based on real data):
- Monthly Income: $${monthlyIncome.toFixed(2)}
- Monthly Expenses: $${monthlyExpenses.toFixed(2)}
- Monthly Payable Accounts: $${monthlyPayableAccounts.toFixed(2)}
- Savings Rate: ${monthlyIncome > 0 ? ((monthlyIncome - monthlyExpenses) / monthlyIncome * 100).toFixed(1) : 0}%

Real Monthly Spending by Category:
${Object.entries(categoryAverages).map(([cat, avg]) => `- ${cat}: $${avg.toFixed(2)}`).join('\n')}

Payable Accounts Summary:
${payableAccounts.map(account => `- ${account.name}: $${account.amount.toFixed(2)} (${account.status})`).join('\n')}

Create a realistic budget recommendation based on REAL spending patterns. Include:
1. Recommended budget for each category based on actual spending
2. Rationale for each recommendation
3. Specific strategies to achieve the budget goals
4. Consider payable accounts in the budget planning

Respond with JSON:
{
  "budget": {
    "category_name": {
      "recommended": 500,
      "current_average": 650,
      "change_needed": -150,
      "percentage_of_income": 15
    }
  },
  "total_budget": 3000,
  "savings_goal": 600,
  "recommendations": [
    {
      "category": "category_name",
      "action": "reduce|maintain|increase",
      "strategy": "Specific actionable strategy",
      "priority": "high|medium|low"
    }
  ],
  "summary": "Overall budget strategy explanation"
}
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are an expert budget planner. Create realistic, achievable budget recommendations based on REAL spending data. Always respond with valid JSON."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 1000
    });

    let aiResponse;
    try {
      aiResponse = JSON.parse(completion.choices[0].message.content);
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      return res.status(500).json({
        message: 'AI response parsing failed'
      });
    }

    // Save AI response
    const usage = {
      tokens: completion.usage.total_tokens,
      cost: completion.usage.total_tokens * 0.000002
    };
    
    await saveAIResponse(req.user._id, 'budget', aiResponse, null, usage);

    res.json({
      budgetPlan: aiResponse,
      realData: {
        totalIncome,
        totalExpenses,
        netBalance,
        totalPayableAccounts,
        monthlyIncome,
        monthlyExpenses,
        monthsOfData: monthsOfData.toFixed(1),
        transactionCount: transactions.length,
        payableAccountsCount: payableAccounts.length
      },
      generatedAt: new Date(),
      usage
    });

  } catch (error) {
    console.error('AI budget recommendations error:', error);
    res.status(500).json({
      message: 'Server error generating budget recommendations'
    });
  }
});

// @route   POST /api/ai/ask
// @desc    Ask AI a financial question about your data
// @access  Private
router.post('/ask', authMiddleware, [
  body('question').trim().isLength({ min: 1, max: 500 }).withMessage('Question is required and must be under 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { question } = req.body;

    // Get ALL user data (not just last year)
    const transactions = await Transaction.find({
      user: req.user._id,
      isDeleted: { $ne: true }
    }).lean();

    // Get payable accounts data
    const PayableAccount = require('../models/PayableAccount');
    const payableAccounts = await PayableAccount.find({
      user: req.user._id,
      isDeleted: { $ne: true }
    }).lean();

    // Calculate real totals
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const totalPayableAccounts = payableAccounts.reduce((sum, account) => sum + account.amount, 0);
    const netBalance = totalIncome - totalExpenses;

    // Get category breakdown for expenses
    const expenseCategories = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      const category = t.category || 'Uncategorized';
      expenseCategories[category] = (expenseCategories[category] || 0) + t.amount;
    });

    // Get top spending categories
    const topCategories = Object.entries(expenseCategories)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([category, amount]) => ({ category, amount }));

    const prompt = `
You are a personal finance advisor AI. Answer the user's question based on their REAL financial data.

User's Question: ${question}

User's REAL Financial Data (all time):
- Total Income: $${totalIncome.toFixed(2)}
- Total Expenses: $${totalExpenses.toFixed(2)}
- Net Balance: $${netBalance.toFixed(2)}
- Payable Accounts Total: $${totalPayableAccounts.toFixed(2)}
- Number of transactions: ${transactions.length}
- Number of payable accounts: ${payableAccounts.length}

Top spending categories (real amounts):
${topCategories.map(cat => `- ${cat.category}: $${cat.amount.toFixed(2)}`).join('\n')}

Payable Accounts Summary:
${payableAccounts.map(account => `- ${account.name}: $${account.amount.toFixed(2)} (${account.status})`).join('\n')}

Please provide a helpful, personalized answer based on their REAL data. If the question cannot be answered with the available data, explain what additional information would be needed.

Keep your response conversational, helpful, and specific to their situation.
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a helpful personal finance advisor. Provide specific, actionable advice based on the user's REAL financial data."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.5,
      max_tokens: 600
    });

    const answer = completion.choices[0].message.content;

    // Save AI response
    const usage = {
      tokens: completion.usage.total_tokens,
      cost: completion.usage.total_tokens * 0.000002
    };
    
    await saveAIResponse(req.user._id, 'question', { answer }, question, usage);

    res.json({
      question,
      answer,
      realData: {
        totalIncome,
        totalExpenses,
        netBalance,
        totalPayableAccounts,
        transactionCount: transactions.length,
        payableAccountsCount: payableAccounts.length
      },
      timestamp: new Date(),
      usage
    });

  } catch (error) {
    console.error('AI ask error:', error);
    res.status(500).json({
      message: 'Server error processing question'
    });
  }
});

// @route   GET /api/ai/saved-responses
// @desc    Get saved AI responses for the user
// @access  Private
router.get('/saved-responses', authMiddleware, async (req, res) => {
  try {
    const { type, limit = 10, page = 1 } = req.query;
    
    const query = { user: req.user._id, isArchived: false };
    if (type) {
      query.type = type;
    }
    
    const responses = await AIResponse.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .select('-__v');
    
    const total = await AIResponse.countDocuments(query);
    
    res.json({
      responses,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get saved AI responses error:', error);
    res.status(500).json({ message: 'Error retrieving saved AI responses' });
  }
});

// @route   GET /api/ai/all-transactions
// @desc    Get all income and expense data for AI analysis
// @access  Private
router.get('/all-transactions', authMiddleware, async (req, res) => {
  try {
    // Get all user transactions (income and expenses)
    const allTransactions = await Transaction.find({
      user: req.user._id,
      isDeleted: { $ne: true }
    }).sort({ date: -1 });

    // Separate income and expenses
    const incomeTransactions = allTransactions.filter(t => t.type === 'income');
    const expenseTransactions = allTransactions.filter(t => t.type === 'expense');

    // Calculate totals
    const totalIncome = incomeTransactions.reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);
    const netBalance = totalIncome - totalExpenses;

    // Get category breakdown
    const incomeByCategory = {};
    const expensesByCategory = {};

    incomeTransactions.forEach(t => {
      const category = t.category || 'Uncategorized';
      incomeByCategory[category] = (incomeByCategory[category] || 0) + t.amount;
    });

    expenseTransactions.forEach(t => {
      const category = t.category || 'Uncategorized';
      expensesByCategory[category] = (expensesByCategory[category] || 0) + t.amount;
    });

    // Get monthly trends (last 6 months)
    const monthlyData = {};
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    allTransactions
      .filter(t => new Date(t.date) >= sixMonthsAgo)
      .forEach(t => {
        const monthKey = new Date(t.date).toISOString().slice(0, 7); // YYYY-MM
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = { income: 0, expenses: 0 };
        }
        
        if (t.type === 'income') {
          monthlyData[monthKey].income += t.amount;
        } else {
          monthlyData[monthKey].expenses += t.amount;
        }
      });

    res.json({
      summary: {
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalExpenses: Math.round(totalExpenses * 100) / 100,
        netBalance: Math.round(netBalance * 100) / 100,
        totalTransactions: allTransactions.length,
        incomeCount: incomeTransactions.length,
        expenseCount: expenseTransactions.length
      },
      income: {
        transactions: incomeTransactions.map(t => ({
          id: t._id,
          amount: t.amount,
          description: t.description,
          category: t.category,
          date: t.date,
          icon: t.icon
        })),
        byCategory: incomeByCategory
      },
      expenses: {
        transactions: expenseTransactions.map(t => ({
          id: t._id,
          amount: t.amount,
          description: t.description,
          category: t.category,
          date: t.date,
          icon: t.icon
        })),
        byCategory: expensesByCategory
      },
      trends: {
        monthly: Object.entries(monthlyData).map(([month, data]) => ({
          month,
          income: Math.round(data.income * 100) / 100,
          expenses: Math.round(data.expenses * 100) / 100,
          net: Math.round((data.income - data.expenses) * 100) / 100
        }))
      }
    });

  } catch (error) {
    console.error('AI all-transactions error:', error);
    res.status(500).json({ message: 'Error retrieving transaction data for AI' });
  }
});

module.exports = router; 