import { useEffect, useState, useRef } from 'react'
import { io } from 'socket.io-client'
import toast from 'react-hot-toast'

// Singleton socket manager
class SocketManager {
  constructor() {
    this.socket = null
    this.token = null
    this.listeners = new Map()
    this.connectionState = 'disconnected'
    this.connectionAttempts = 0
    this.maxReconnectionAttempts = 5
  }

  connect(token) {
    // If already connected with same token, return existing socket
    if (this.socket && this.token === token && this.connectionState === 'connected') {
      return this.socket
    }

    // If different token, disconnect first
    if (this.socket && this.token !== token) {
      this.disconnect()
    }

    // If same token but disconnected, try to reconnect
    if (this.token === token && this.socket) {
      this.socket.connect()
      return this.socket
    }

    this.token = token
    this.connectionState = 'connecting'
    this.connectionAttempts = 0

    // Create socket connection with better configuration
    this.socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      auth: { token },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: this.maxReconnectionAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      forceNew: false, // Prevent multiple connections
      transports: ['websocket', 'polling'] // Prefer WebSocket, fallback to polling
    })

    // Setup event listeners
    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket.id)
      this.connectionState = 'connected'
      this.connectionAttempts = 0
      
      // Join user-specific room
      this.socket.emit('join-user-room', token)
      
      // Notify all listeners
      this.notifyListeners('connection-change', { connected: true })
    })

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason)
      this.connectionState = 'disconnected'
      
      // Notify all listeners
      this.notifyListeners('connection-change', { connected: false })
      
      // Only attempt reconnection if it wasn't a manual disconnect
      if (reason === 'io server disconnect' && this.connectionAttempts < this.maxReconnectionAttempts) {
        this.connectionAttempts++
        console.log(`Reconnection attempt ${this.connectionAttempts}/${this.maxReconnectionAttempts}`)
        setTimeout(() => {
          if (this.socket) {
            this.socket.connect()
          }
        }, 1000 * this.connectionAttempts) // Exponential backoff
      }
    })

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error)
      this.connectionState = 'error'
      
      if (error.message === 'Authentication error') {
        toast.error('WebSocket authentication failed')
      }
      
      // Notify all listeners
      this.notifyListeners('connection-change', { connected: false, error: error.message })
    })

    // Real-time transaction events
    this.socket.on('transaction-created', (transaction) => {
      console.log('New transaction received:', transaction)
      this.notifyListeners('transaction-created', transaction)
    })

    this.socket.on('transaction-updated', (transaction) => {
      console.log('Transaction updated:', transaction)
      this.notifyListeners('transaction-updated', transaction)
    })

    this.socket.on('transaction-deleted', (data) => {
      console.log('Transaction deleted:', data)
      this.notifyListeners('transaction-deleted', data)
    })

    this.socket.on('transactions-bulk-created', (data) => {
      console.log('Bulk transactions created:', data)
      this.notifyListeners('transactions-bulk-created', data)
    })

    // AI insights events
    this.socket.on('ai-insight-generated', (insight) => {
      console.log('AI insight received:', insight)
      this.notifyListeners('ai-insight-generated', insight)
    })

    // Budget alerts
    this.socket.on('budget-alert', (alert) => {
      console.log('Budget alert received:', alert)
      this.notifyListeners('budget-alert', alert)
    })

    // General notifications
    this.socket.on('notification', (notification) => {
      console.log('Notification received:', notification)
      this.notifyListeners('notification', notification)
    })

    return this.socket
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
      this.token = null
      this.connectionState = 'disconnected'
      this.connectionAttempts = 0
    }
  }

  addListener(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event).add(callback)
    
    // Return cleanup function
    return () => {
      const eventListeners = this.listeners.get(event)
      if (eventListeners) {
        eventListeners.delete(callback)
      }
    }
  }

  removeListener(event, callback) {
    const eventListeners = this.listeners.get(event)
    if (eventListeners) {
      eventListeners.delete(callback)
    }
  }

  notifyListeners(event, data) {
    const eventListeners = this.listeners.get(event)
    if (eventListeners) {
      eventListeners.forEach(callback => {
        try {
          callback(data)
        } catch (error) {
          console.error('Error in socket listener:', error)
        }
      })
    }
  }

  emit(event, data) {
    if (this.socket && this.connectionState === 'connected') {
      this.socket.emit(event, data)
    } else {
      console.warn('Socket not connected, cannot emit event:', event)
    }
  }

  getConnectionState() {
    return this.connectionState
  }

  getSocket() {
    return this.socket
  }

  isConnected() {
    return this.connectionState === 'connected' && this.socket?.connected
  }
}

// Create singleton instance
const socketManager = new SocketManager()

export const useSocket = (token) => {
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState(null)
  const [socket, setSocket] = useState(null)
  const cleanupRef = useRef(null)

  useEffect(() => {
    if (!token) {
      setConnected(false)
      setError(null)
      setSocket(null)
      return
    }

    // Connect using singleton manager
    const socketInstance = socketManager.connect(token)
    setSocket(socketInstance)

    // Listen for connection changes
    const cleanupConnection = socketManager.addListener('connection-change', ({ connected, error }) => {
      setConnected(connected)
      setError(error || null)
    })

    // Set initial connection state
    setConnected(socketManager.getConnectionState() === 'connected')

    // Store cleanup function
    cleanupRef.current = () => {
      cleanupConnection()
    }

    return () => {
      if (cleanupRef.current) {
        cleanupRef.current()
      }
    }
  }, [token])

  // Function to emit events
  const emit = (event, data) => {
    socketManager.emit(event, data)
  }

  // Function to subscribe to events
  const on = (event, handler) => {
    return socketManager.addListener(event, handler)
  }

  // Function to unsubscribe from events
  const off = (event, handler) => {
    socketManager.removeListener(event, handler)
  }

  // Function to manually reconnect
  const reconnect = () => {
    if (token) {
      socketManager.connect(token)
    }
  }

  return {
    connected,
    error,
    emit,
    on,
    off,
    reconnect,
    socket
  }
}

export default useSocket

// Hook for specific real-time data subscriptions
export const useRealtimeData = (dataType, dependencies = []) => {
  const [lastUpdate, setLastUpdate] = useState(null)

  useEffect(() => {
    const handleUpdate = () => {
      setLastUpdate(new Date())
    }

    // Listen for specific data updates
    window.addEventListener(`refetch-${dataType}`, handleUpdate)

    return () => {
      window.removeEventListener(`refetch-${dataType}`, handleUpdate)
    }
  }, dependencies)

  return lastUpdate
} 