# AI Finance - Expense Tracker & Financial Analytics

A modern expense tracking application with AI-powered insights, real-time analytics, and comprehensive financial management tools.

## Features

- **Real-time Balance Tracking**: Live updates of income, expenses, and net balance
- **AI-Powered Insights**: Smart categorization and personalized financial recommendations
- **Interactive Analytics**: Cash flow trends, category breakdown, and spending patterns
- **Multi-language Support**: Spanish and English
- **Dark/Light Mode**: Toggle between themes
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Real-time Updates**: WebSocket-powered live data synchronization

## Tech Stack

### Frontend
- React 18 with Vite
- Zustand for state management
- Tailwind CSS for styling
- Recharts for data visualization
- Socket.io for real-time updates

### Backend
- Node.js with Express.js
- MongoDB with Mongoose
- JWT for authentication
- OpenAI API for AI features
- Socket.io for real-time communication

## Installation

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

**IMPORTANT**: The `.env` file contains sensitive information and should NOT be uploaded to GitHub.

1. **Copy the example file**:
   ```bash
   cd backend
   cp config.example.env .env
   ```

2. **Edit the `.env` file** with your real values:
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

3. **Frontend Variables** (in `vite.config.js`):
   ```javascript
   VITE_API_URL=http://localhost:5000
   ```

## Key Features

### Intelligent Transaction Management
- AI suggests categories for new transactions
- Custom categories support
- Real-time synchronization across devices
- Bulk operations for multiple transactions

### Advanced Analytics
- Cash flow trends visualization
- Category breakdown analysis
- Monthly comparisons
- Budget tracking

### AI Financial Assistant
- Personalized financial advice
- Budget recommendations
- Spending pattern analysis
- Question & Answer about finances


