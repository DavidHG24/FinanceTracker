import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from 'react-query'
// import { ReactQueryDevtools } from 'react-query/devtools' // Ocultas temporalmente
import { Toaster } from 'react-hot-toast'
import App from './App.jsx'
import './index.css'

// Create a React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 10 * 60 * 1000, // 10 minutes - más tiempo = menos lag
      cacheTime: 15 * 60 * 1000, // Cache más largo
      refetchInterval: false, // No refetch automático
    },
    mutations: {
      retry: 1,
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')).render(
  // Strict Mode deshabilitado temporalmente para reducir lag en desarrollo
  // <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000, // Reducido para menos lag
            style: {
              background: '#363636',
              color: '#fff',
            },
            success: {
              duration: 2000, // Más corto
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              duration: 4000, // Más corto
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
      </BrowserRouter>
      {/* React Query DevTools - Ocultas temporalmente */}
      {/* {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />} */}
    </QueryClientProvider>
  // </React.StrictMode>
) 