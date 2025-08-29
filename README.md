# 💰 AI Finance - Expense Tracker & Financial Analytics

A modern, intelligent expense tracking application with AI-powered insights, real-time analytics, and comprehensive financial management tools.

## 🚀 Features

### 📊 **Financial Dashboard**
- **Real-time Balance Tracking**: Live updates of income, expenses, and net balance
- **Interactive Charts**: Cash flow trends, category breakdown, and spending analytics
- **Quick Actions**: Add income/expenses with custom categories
- **Financial Metrics**: Savings rate, growth tracking, and budget utilization

### 🤖 **AI-Powered Insights**
- **Smart Categorization**: AI automatically categorizes transactions
- **Financial Insights**: Personalized spending analysis and recommendations
- **Budget Recommendations**: AI-generated budget plans based on spending patterns
- **Question & Answer**: Ask AI questions about your financial data
- **Saved Responses**: All AI interactions are stored for future reference

### 📱 **Modern UI/UX**
- **Dark/Light Mode**: Toggle between themes
- **Multi-language Support**: Spanish and English
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Real-time Updates**: WebSocket-powered live data synchronization
- **Smooth Animations**: Framer Motion for delightful interactions

### 🔐 **Security & Privacy**
- **JWT Authentication**: Secure user authentication
- **Data Encryption**: All sensitive data is encrypted
- **Privacy Controls**: User data protection and export options
- **Session Management**: Secure session handling

## 🛠️ Tech Stack

### **Frontend**
- **React 18** with Vite for fast development
- **Zustand** for state management
- **Framer Motion** for animations
- **Tailwind CSS** for styling
- **Recharts** for data visualization
- **Socket.io** for real-time updates
- **React Hot Toast** for notifications

### **Backend**
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Socket.io** for real-time communication
- **OpenAI API** for AI features
- **Multer** for file uploads
- **Express Validator** for input validation

### **AI Integration**
- **OpenAI GPT-3.5-turbo** for financial insights
- **Custom AI Models** for transaction categorization
- **Intelligent Budget Planning** based on spending patterns
- **Personalized Recommendations** for financial optimization

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB
- OpenAI API Key

### Backend Setup
```bash
cd backend
npm install
cp config.example.env .env
# Edit .env with your configuration
npm start
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Environment Variables

**⚠️ IMPORTANTE**: El archivo `.env` contiene información sensible y NO debe subirse a GitHub.

1. **Copia el archivo de ejemplo**:
   ```bash
   cd backend
   cp config.example.env .env
   ```

2. **Edita el archivo `.env`** con tus valores reales:
   ```env
   # Server Configuration
   NODE_ENV=development
   PORT=5000

   # Database
   MONGODB_URI=mongodb://localhost:27017/finance-tracker

   # JWT Configuration
   JWT_SECRET=your_super_secret_jwt_key_here
   JWT_EXPIRES_IN=7d

   # OpenAI Configuration
   OPENAI_API_KEY=your_openai_api_key_here

   # Client URL for CORS
   CLIENT_URL=http://localhost:3000
   ```

3. **Variables del Frontend** (en `vite.config.js`):
   ```javascript
   VITE_API_URL=http://localhost:5000
   ```

**🔒 Seguridad**: 
- El archivo `.env` está incluido en `.gitignore` para evitar que se suba a GitHub
- Nunca compartas tu archivo `.env` con valores reales
- Usa diferentes valores para desarrollo y producción

## 🎯 Key Features

### **1. Intelligent Transaction Management**
- **Smart Categories**: AI suggests categories for new transactions
- **Custom Categories**: Add your own categories
- **Real-time Sync**: Changes appear instantly across all devices
- **Bulk Operations**: Edit and delete multiple transactions

### **2. Advanced Analytics**
- **Cash Flow Trends**: Visualize income vs expenses over time
- **Category Breakdown**: See spending patterns by category
- **Monthly Comparisons**: Track progress month over month
- **Budget Tracking**: Monitor spending against budgets

### **3. AI Financial Assistant**
- **Smart Insights**: Get personalized financial advice
- **Budget Recommendations**: AI suggests optimal budget allocations
- **Spending Analysis**: Understand your financial patterns
- **Question & Answer**: Ask AI about your finances

### **4. User Experience**
- **Multi-language**: Switch between Spanish and English
- **Theme Toggle**: Light and dark mode support
- **Responsive Design**: Works on all screen sizes
- **Real-time Updates**: Live data synchronization

## 🔧 Configuration

### **Language Settings**
- Navigate to Settings → Language
- Choose between Spanish and English
- Changes apply immediately across the app

### **Theme Settings**
- Navigate to Settings → Appearance
- Toggle between Light and Dark themes
- Theme preference is saved automatically

### **AI Features**
- All AI responses are automatically saved
- View saved responses in AI Insights section
- Customize AI usage limits in settings

## 📊 Data Structure

### **Transaction Model**
```javascript
{
  user: ObjectId,
  type: 'income' | 'expense',
  amount: Number,
  description: String,
  category: String,
  date: Date,
  icon: String,
  isDeleted: Boolean
}
```

### **AI Response Model**
```javascript
{
  user: ObjectId,
  type: 'insights' | 'budget' | 'question' | 'categorization',
  question: String,
  response: Mixed,
  metadata: {
    tokens: Number,
    cost: Number,
    model: String,
    timestamp: Date
  }
}
```

## 🚀 Deployment

### **Backend Deployment**
```bash
# Production build
npm run build

# Environment setup
NODE_ENV=production
MONGODB_URI=your_production_mongodb_uri
JWT_SECRET=your_production_jwt_secret
OPENAI_API_KEY=your_openai_api_key
```

### **Frontend Deployment**
```bash
# Build for production
npm run build

# Deploy to your preferred hosting service
# (Vercel, Netlify, AWS, etc.)
```

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Server-side validation for all inputs
- **Rate Limiting**: API rate limiting to prevent abuse
- **Data Encryption**: Sensitive data encryption
- **CORS Protection**: Cross-origin request protection

## 📈 Performance Optimizations

- **Lazy Loading**: Components load on demand
- **Caching**: Intelligent data caching
- **WebSocket**: Real-time updates without polling
- **Optimized Queries**: Efficient database queries
- **Bundle Splitting**: Smaller initial load times

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the code comments

## 🎉 Acknowledgments

- **OpenAI** for AI capabilities
- **Recharts** for beautiful data visualization
- **Framer Motion** for smooth animations
- **Tailwind CSS** for utility-first styling
- **Socket.io** for real-time features

---

**Built with ❤️ for better financial management** 