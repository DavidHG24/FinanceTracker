import { Link, useLocation, useNavigate } from 'react-router-dom'
import { 
  Home, 
  Wallet, 
  Layers, 
  FileText, 
  Search,
  Settings, 
  LogOut,
  TrendingUp,
  Sun,
  Moon,
  Brain,
  CreditCard
} from 'lucide-react'
import useAuthStore from '../../store/authStore'
import useThemeStore from '../../store/themeStore'
import { UPLOADS_URL } from '../../lib/config'

const DashboardLayout = ({ children }) => {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const { theme, toggleTheme } = useThemeStore()
  
  // Force update timestamp: ${new Date().toISOString()}

  // NEW NAVIGATION CONFIGURATION - Updated 2024
  const navigation = [
    { 
      name: 'Dashboard', 
      href: '/dashboard', 
      icon: Home 
    },
    { 
      name: 'Wallet', 
      href: '/wallet', 
      icon: Wallet 
    },
    { 
      name: 'Income', 
      href: '/income', 
      icon: TrendingUp 
    },
    { 
      name: 'Expense', 
      href: '/expense', 
      icon: Layers 
    }
  ]

  const bottomNavigation = [
    { 
      name: 'Setting', 
      href: '/settings', 
      icon: Settings 
    }
  ]

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen neon-bg">
      {/* Sidebar - always visible */}

      {/* Sidebar */}
      <div className="w-64 modern-sidebar h-screen">
        {/* Sidebar content for authenticated users */}
        <div className="flex flex-col h-full">
          {/* App logo */}
          <div className="flex items-center h-16 px-6 border-b border-white/10 flex-shrink-0">
            <div className="flex items-center">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-neon">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
              <span className="ml-3 text-lg font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                AI Finance
              </span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 overflow-y-auto">
            <div className="space-y-2">
            {/* Dashboard */}
            <Link to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
              <Home className="mr-3 h-5 w-5 text-gray-500" />
              <span className="text-sm font-medium">Dashboard</span>
            </Link>
            
            {/* Wallet Group */}
            <div className="space-y-1">
              <Link to="/wallet" className={`nav-link ${location.pathname === '/wallet' ? 'active' : ''}`}>
                <Wallet className="mr-3 h-5 w-5 text-gray-500" />
                <span className="text-sm font-medium">Wallet</span>
              </Link>
              
              {/* Sub-items */}
              <div className="ml-6 space-y-1">
                <Link to="/income" className={`nav-link ${location.pathname === '/income' ? 'active' : ''}`}>
                  <TrendingUp className="mr-3 h-4 w-4 text-gray-400" />
                  <span className="text-xs font-medium">Income</span>
                </Link>
                
                <Link to="/expense" className={`nav-link ${location.pathname === '/expense' ? 'active' : ''}`}>
                  <Layers className="mr-3 h-4 w-4 text-gray-400" />
                  <span className="text-xs font-medium">Expense</span>
                </Link>
                
                <Link to="/payable-accounts" className={`nav-link ${location.pathname === '/payable-accounts' ? 'active' : ''}`}>
                  <CreditCard className="mr-3 h-4 w-4 text-gray-400" />
                  <span className="text-xs font-medium">Payable Accounts</span>
                </Link>
              </div>
            </div>
            
            {/* AI Insights */}
            <Link to="/ai-insights" className={`nav-link ${location.pathname === '/ai-insights' ? 'active' : ''}`}>
              <Brain className="mr-3 h-5 w-5 text-gray-500" />
              <span className="text-sm font-medium">🤖 AI Insights</span>
            </Link>
            </div>
          </nav>

          {/* Bottom navigation */}
          <div className="border-t border-white/10 dark:border-gray-600 p-4 flex-shrink-0">
            <div className="space-y-1">
              {/* Setting */}
              <Link to="/settings" className={`nav-link ${location.pathname === '/settings' ? 'active' : ''}`}>
                <Settings className="mr-3 h-5 w-5 text-gray-500" />
                <span className="text-sm font-medium">Setting</span>
              </Link>
              

              
              {/* Log Out */}
              <button
                onClick={handleLogout}
                className="nav-link w-full text-left"
              >
                <LogOut className="mr-3 h-5 w-5 text-gray-500" />
                <span className="text-sm font-medium">Log Out</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main content with left margin for fixed sidebar */}
      <div className="ml-64 flex flex-col min-h-screen">
        {/* Header */}
        <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-b border-white/20 dark:border-gray-600/20 shadow-lg">
          <div className="flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center">
              {/* No sidebar toggle needed on desktop */}
            </div>

            <div className="flex items-center space-x-4">
              {/* User menu */}
              <div className="relative">
                <div className="flex items-center space-x-3">
                  {user?.profilePhoto ? (
                    <div className="h-8 w-8 rounded-full overflow-hidden shadow-lg">
                      <img
                        src={`${UPLOADS_URL}/${user.profilePhoto}`}
                        alt={user?.name || 'User'}
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                          const fallback = e.currentTarget.nextElementSibling
                          if (fallback) fallback.style.display = 'flex'
                        }}
                      />
                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg" style={{ display: 'none' }}>
                        <span className="text-sm font-bold text-white">
                          {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
                      <span className="text-sm font-bold text-white">
                        {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                      </span>
                    </div>
                  )}
                  <div className="hidden lg:block">
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{user?.name || 'User Name'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto dashboard-scroll">
          <div className="p-8">
            <div className="dashboard-card max-w-7xl mx-auto">
              <div className="p-8">
                {children}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout