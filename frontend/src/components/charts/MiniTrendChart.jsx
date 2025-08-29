import { LineChart, Line, ResponsiveContainer } from 'recharts'

const MiniTrendChart = ({ data, color = '#10B981' }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-16 w-full bg-gray-100 dark:bg-gray-600 rounded flex items-center justify-center">
        <div className="text-xs text-gray-400">No data</div>
      </div>
    )
  }

  return (
    <div className="h-16 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <Line 
            type="monotone" 
            dataKey="value" 
            stroke={color}
            strokeWidth={2}
            dot={false}
            activeDot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default MiniTrendChart