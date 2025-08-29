import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'

const DashboardPieChart = ({ balance, income, expenses }) => {
  // Prepare data for the pie chart
  const data = [
    {
      name: 'Total Balance',
      value: Math.abs(balance),
      color: '#8B5CF6' // Purple for balance
    },
    {
      name: 'Total Expenses',
      value: Math.abs(expenses),
      color: '#EF4444' // Red for expenses
    },
    {
      name: 'Total Income',
      value: Math.abs(income),
      color: '#F97316' // Orange for income
    }
  ].filter(item => item.value > 0) // Only show items with positive values

  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500 dark:text-gray-400">
        No wallet data available
      </div>
    )
  }

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  return (
    <div className="h-80 relative">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={false} // Remove labels from pie slices
            outerRadius={120}
            innerRadius={80} // Create donut effect
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value) => [`$${value.toFixed(2)}`, 'Amount']}
            contentStyle={{
              backgroundColor: 'var(--tw-color-gray-800)',
              border: '1px solid var(--tw-color-gray-600)',
              borderRadius: '8px',
              color: 'var(--tw-color-gray-100)'
            }}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
      
      {/* Center text overlay */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="text-center">
          <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Total Balance</div>
          <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
            {formatCurrency(balance)}
          </div>
        </div>
      </div>
    </div>
  )
}

export default DashboardPieChart 