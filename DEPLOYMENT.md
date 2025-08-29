# Deployment Guide - AI Finance Manager

## Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud service like MongoDB Atlas)
- OpenAI API Key

## Environment Setup

### Backend Environment Variables
Create a `.env` file in the `backend` directory:

```env
# Server Configuration
NODE_ENV=production
PORT=5000

# Database
MONGODB_URI=your_mongodb_connection_string

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Client URL for CORS
CLIENT_URL=https://your-frontend-domain.com
```

### Frontend Environment Variables
Update the `VITE_API_URL` in your deployment platform to point to your backend URL.

## Deployment Options

### Option 1: Vercel (Frontend) + Railway/Render (Backend)

#### Frontend (Vercel)
1. Connect your GitHub repository to Vercel
2. Set build command: `cd frontend && npm install && npm run build`
3. Set output directory: `frontend/dist`
4. Add environment variable: `VITE_API_URL=https://your-backend-url.com`

#### Backend (Railway/Render)
1. Connect your GitHub repository
2. Set build command: `cd backend && npm install`
3. Set start command: `cd backend && npm start`
4. Add all environment variables from the `.env` file

### Option 2: Netlify (Frontend) + Heroku (Backend)

#### Frontend (Netlify)
1. Connect your GitHub repository to Netlify
2. Set build command: `cd frontend && npm install && npm run build`
3. Set publish directory: `frontend/dist`
4. Add environment variable: `VITE_API_URL=https://your-backend-url.com`

#### Backend (Heroku)
1. Create a new Heroku app
2. Connect your GitHub repository
3. Add MongoDB add-on
4. Set environment variables in Heroku dashboard
5. Deploy the app

### Option 3: Full Stack Deployment (Railway/Render)

1. Connect your GitHub repository
2. Set build command: `npm install && cd frontend && npm install && npm run build`
3. Set start command: `cd backend && npm start`
4. Add all environment variables
5. Configure static file serving for the frontend build

## Database Setup

### MongoDB Atlas (Recommended for production)
1. Create a MongoDB Atlas account
2. Create a new cluster
3. Get your connection string
4. Replace `MONGODB_URI` in your environment variables

### Local MongoDB
For development, you can use a local MongoDB instance:
```env
MONGODB_URI=mongodb://localhost:27017/finance-tracker
```

## Security Considerations

1. **JWT Secret**: Use a strong, random secret for JWT
2. **CORS**: Configure CORS properly for your domain
3. **Environment Variables**: Never commit `.env` files to version control
4. **API Keys**: Keep your OpenAI API key secure
5. **HTTPS**: Always use HTTPS in production

## Troubleshooting

### Common Issues
1. **CORS Errors**: Check that `CLIENT_URL` matches your frontend domain
2. **Database Connection**: Verify your MongoDB connection string
3. **Build Failures**: Ensure all dependencies are installed
4. **API Errors**: Check that all environment variables are set correctly

### Logs
Check your deployment platform's logs for detailed error information.
