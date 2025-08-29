import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Brain, MessageCircle, Lightbulb, TrendingUp, Send, Loader2, DollarSign, PieChart, X, Clock } from 'lucide-react'
import { apiHelpers } from '../lib/api'
import toast from 'react-hot-toast'

const AIInsights = () => {
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  
  // Historial de respuestas de IA con persistencia en localStorage
  const [aiHistory, setAiHistory] = useState(() => {
    const saved = localStorage.getItem('aiHistory')
    return saved ? JSON.parse(saved) : []
  })

  // Guardar historial en localStorage cada vez que cambie
  useEffect(() => {
    localStorage.setItem('aiHistory', JSON.stringify(aiHistory))
  }, [aiHistory])

  const addToHistory = (type, data, question = null) => {
    const newEntry = {
      id: Date.now(),
      type,
      data,
      question,
      timestamp: new Date(),
    }
    setAiHistory(prev => [newEntry, ...prev])
  }

  const removeFromHistory = (id) => {
    setAiHistory(prev => prev.filter(entry => entry.id !== id))
  }

  const clearAllHistory = () => {
    setAiHistory([])
    localStorage.removeItem('aiHistory')
    toast.success('History cleared')
  }

  const generateInsights = async () => {
    setLoading(true)
    try {
      const response = await apiHelpers.ai.getInsights({ focus: 'spending' })
      addToHistory('insights', response.data.insights)
      toast.success('Insights generated successfully!')
    } catch (error) {
      toast.error('Error generating insights: ' + (error.response?.data?.message || 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  const generateBudgetRecommendations = async () => {
    setLoading(true)
    try {
      const response = await apiHelpers.ai.getBudgetRecommendations()
      addToHistory('budget', response.data.budgetPlan)
      toast.success('Budget recommendations generated!')
    } catch (error) {
      toast.error('Error generating recommendations: ' + (error.response?.data?.message || 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  const askAI = async () => {
    if (!question.trim()) {
      toast.error('Please write a question')
      return
    }

    setLoading(true)
    try {
      const response = await apiHelpers.ai.askQuestion(question.trim())
      addToHistory('chat', response.data, question.trim())
      toast.success('Response received!')
      setQuestion('')
    } catch (error) {
      toast.error('Error consulting AI: ' + (error.response?.data?.message || 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const renderHistoryEntry = (entry) => {
    switch (entry.type) {
      case 'chat':
        return (
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center">
                <MessageCircle className="h-4 w-4 text-blue-600 mr-2" />
                <span className="text-sm font-medium text-blue-900">AI Question</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">{formatTimestamp(entry.timestamp)}</span>
                <button
                  onClick={() => removeFromHistory(entry.id)}
                  className="text-gray-400 hover:text-red-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="font-medium text-blue-900 mb-2">Question: {entry.question}</p>
            <p className="text-blue-800">{entry.data.answer}</p>
          </div>
        )

      case 'insights':
        return (
          <div className="p-4 bg-green-50 rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <TrendingUp className="h-4 w-4 text-green-600 mr-2" />
                <span className="text-sm font-medium text-green-900">Financial Insights</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">{formatTimestamp(entry.timestamp)}</span>
                <button
                  onClick={() => removeFromHistory(entry.id)}
                  className="text-gray-400 hover:text-red-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="space-y-3">
              {entry.data.insights?.map((insight, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg border-l-4 ${
                    insight.importance === 'high' ? 'border-red-500 bg-red-50' :
                    insight.importance === 'medium' ? 'border-yellow-500 bg-yellow-50' :
                    'border-green-500 bg-green-50'
                  }`}
                >
                  <h4 className="font-medium mb-1 text-sm">{insight.title}</h4>
                  <p className="text-xs text-gray-700">{insight.message}</p>
                  <span className={`inline-block px-2 py-1 text-xs rounded mt-1 ${
                    insight.type === 'warning' ? 'bg-red-100 text-red-800' :
                    insight.type === 'recommendation' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {insight.type}
                  </span>
                </div>
              ))}
              {entry.data.summary && (
                <div className="p-3 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-1 text-sm">General Summary</h4>
                  <p className="text-xs text-gray-700">{entry.data.summary}</p>
                  {entry.data.score && (
                    <div className="mt-2">
                      <span className="text-xs font-medium">Score: </span>
                      <span className={`font-bold text-xs ${entry.data.score >= 80 ? 'text-green-600' : entry.data.score >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                        {entry.data.score}/100
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )

      case 'budget':
        return (
          <div className="p-4 bg-purple-50 rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <PieChart className="h-4 w-4 text-purple-600 mr-2" />
                <span className="text-sm font-medium text-purple-900">Budget Plan</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">{formatTimestamp(entry.timestamp)}</span>
                <button
                  onClick={() => removeFromHistory(entry.id)}
                  className="text-gray-400 hover:text-red-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            
            {entry.data.budget && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                {Object.entries(entry.data.budget).map(([category, data]) => (
                  <div key={category} className="p-3 bg-white rounded-lg border">
                    <h4 className="font-medium capitalize mb-2 text-sm">{category.replace('_', ' ')}</h4>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>Recommended:</span>
                        <span className="font-medium">${data.recommended}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Current:</span>
                        <span>${data.current_average}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Change:</span>
                        <span className={data.change_needed < 0 ? 'text-red-600' : 'text-green-600'}>
                          ${data.change_needed}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {entry.data.recommendations && (
              <div className="space-y-2">
                <h4 className="font-medium text-sm">Recommendations:</h4>
                {entry.data.recommendations.map((rec, index) => (
                  <div key={index} className="p-2 bg-blue-50 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium capitalize text-xs">{rec.category}</span>
                      <span className={`px-2 py-1 text-xs rounded ${
                        rec.priority === 'high' ? 'bg-red-100 text-red-800' :
                        rec.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {rec.priority}
                      </span>
                    </div>
                    <p className="text-xs text-gray-700">{rec.strategy}</p>
                  </div>
                ))}
              </div>
            )}

            {entry.data.summary && (
              <div className="mt-3 p-3 bg-green-50 rounded-lg">
                <h4 className="font-medium mb-1 text-sm">General Strategy:</h4>
                <p className="text-xs text-gray-700">{entry.data.summary}</p>
              </div>
            )}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">🤖 AI Insights</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Intelligent financial analysis with ChatGPT
          </p>
        </div>
      </div>

      {/* Chat con AI */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card mb-6"
      >
        <div className="card-body">
          <div className="flex items-center mb-4">
            <MessageCircle className="h-5 w-5 text-blue-600 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">💬 Ask your Financial Assistant</h3>
          </div>
          
          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ex: What category do I spend the most on? How can I save more?"
              className="input flex-1"
              onKeyPress={(e) => e.key === 'Enter' && askAI()}
            />
            <button
              onClick={askAI}
              disabled={loading || !question.trim()}
              className="btn btn-primary flex items-center"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
              Ask
            </button>
          </div>
        </div>
      </motion.div>

      {/* Botones de Acción */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Insights Financieros */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="card"
        >
          <div className="card-body text-center">
            <TrendingUp className="h-12 w-12 text-green-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">📊 Financial Analysis</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">Get insights about your spending patterns</p>
            <button
              onClick={generateInsights}
              disabled={loading}
              className="btn btn-success w-full"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Generate Insights
            </button>
          </div>
        </motion.div>

        {/* Recomendaciones de Presupuesto */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="card"
        >
          <div className="card-body text-center">
            <PieChart className="h-12 w-12 text-purple-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">💰 Budget Plan</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">Receive personalized budget recommendations</p>
            <button
              onClick={generateBudgetRecommendations}
              disabled={loading}
              className="btn btn-primary w-full"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Create Budget
            </button>
          </div>
        </motion.div>
      </div>

      {/* Historial de Respuestas de IA */}
      {aiHistory.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card"
        >
          <div className="card-body">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">📋 Response History ({aiHistory.length})</h3>
              <button
                onClick={clearAllHistory}
                className="text-sm text-gray-500 hover:text-red-500"
              >
                Clear all
              </button>
            </div>
            <div className="space-y-4">
              {aiHistory.map((entry) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  {renderHistoryEntry(entry)}
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}

export default AIInsights