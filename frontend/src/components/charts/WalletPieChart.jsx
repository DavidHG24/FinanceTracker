import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'

const WalletPieChart = ({ balance, income, expenses }) => {
  // Prepare data for the pie chart
  const data = [
    {
      name: 'Total Balance',
      value: Math.abs(balance),
      color: '#3B82F6' // Blue for balance
    },
    {
      name: 'Total Expenses',
      value: Math.abs(expenses),
      color: '#EF4444' // Red for expenses
    },
    {
      name: 'Total Income',
      value: Math.abs(income),
      color: '#10B981' // Green for income
    }
  ].filter(item => item.value > 0) // Only show items with positive values

  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500 dark:text-gray-400">
        No wallet data available
      </div>
    )
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            outerRadius={80}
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
    </div>
  )
}

export default WalletPieChart 