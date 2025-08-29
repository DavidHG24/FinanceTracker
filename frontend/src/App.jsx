import { useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import useAuthStore from './store/authStore'
import useThemeStore from './store/themeStore'
import { useSocket } from './hooks/useSocket'

// Layout Components
import DashboardLayout from './components/layout/DashboardLayout'
import AuthLayout from './components/layout/AuthLayout'

// Auth Pages
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'

// Dashboard Pages
import Dashboard from './pages/Dashboard'
import Wallet from './pages/Wallet'
import PayableAccounts from './pages/PayableAccounts'
import Transactions from './pages/Transactions'
import Analytics from './pages/Analytics'
import AIInsights from './pages/AIInsights'
import Search from './pages/Search'
import Settings from './pages/Settings'
import Profile from './pages/Profile'


// Other Pages
import NotFound from './pages/NotFound'
import Loading from './components/ui/Loading'

// Auth Guard Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthStore()
  
  if (isLoading) {
    return <Loading />
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  
  return children
}

// Public Route Component (redirect if authenticated)
const PublicRoute = ({ children }) => {
  const { isAuthenticated } = useAuthStore()
  
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }
  
  return children
}

function App() {
  const [isInitialized, setIsInitialized] = useState(false)
  const { initializeAuth, isAuthenticated, token } = useAuthStore()
  const { initializeTheme } = useThemeStore()
  
  // Initialize WebSocket connection for authenticated users
  const { connected } = useSocket(isAuthenticated ? token : null)

  useEffect(() => {
    // Initialize authentication and theme on app start
    initializeAuth()
    initializeTheme()
    setIsInitialized(true)
  }, [initializeAuth, initializeTheme])

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loading size="lg" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AnimatePresence mode="wait">
        <Routes>
          {/* Auth Routes */}
          <Route path="/login" element={
            <PublicRoute>
              <AuthLayout>
                <Login />
              </AuthLayout>
            </PublicRoute>
          } />
          
          <Route path="/register" element={
            <PublicRoute>
              <AuthLayout>
                <Register />
              </AuthLayout>
            </PublicRoute>
          } />

          {/* Protected Dashboard Routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Dashboard />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/wallet" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Wallet />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/income" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Wallet type="income" />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/expense" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Wallet type="expense" />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/payable-accounts" element={
            <ProtectedRoute>
              <DashboardLayout>
                <PayableAccounts />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/transactions" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Transactions />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/analytics" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Analytics />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/ai-insights" element={
            <ProtectedRoute>
              <DashboardLayout>
                <AIInsights />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/search" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Search />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/settings" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Settings />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Profile />
              </DashboardLayout>
            </ProtectedRoute>
          } />



          {/* Redirect root to appropriate page */}
          <Route path="/" element={
            <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />
          } />

          {/* 404 Page */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AnimatePresence>

      {/* WebSocket Connection Status (Dev only) - Movido para no empalmarse con sidebar */}
      {import.meta.env.DEV && isAuthenticated && (
        <div className="fixed bottom-4 right-4 z-50">
          <div className={`px-3 py-1 rounded-full text-xs font-medium shadow-lg ${
            connected 
              ? 'bg-success-100 text-success-800 border border-success-200' 
              : 'bg-warning-100 text-warning-800 border border-warning-200'
          }`}>
            🔌 {connected ? 'Connected' : 'Disconnected'}
          </div>
        </div>
      )}
    </div>
  )
}

export default App 

