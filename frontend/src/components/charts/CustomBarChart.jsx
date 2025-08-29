import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";

const CustomBarChart = ({ data }) => {

  // Function to alternate colors with lighter purple
  const getBarColor = (index) => {
    return index % 2 === 0 ? "#a855f7" : "#9333ea"; 
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-3 border border-gray-200 dark:border-gray-600">
          <p className="text-sm font-semibold text-purple-800 dark:text-purple-300 mb-1">
            {data.category}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Amount: <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
              ${data.amount.toLocaleString()}
            </span>
          </p>
          {data.period && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {data.period}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />

          <XAxis 
            dataKey="category" 
            tick={{ fontSize: 10, fill: "#666" }} 
            stroke="none"
            angle={-45}
            textAnchor="end"
            height={90}
            interval={0}
          />
          <YAxis 
            tick={{ fontSize: 11, fill: "#666" }} 
            stroke="none"
            tickFormatter={(value) => `$${value}`}
          />

          <Tooltip content={CustomTooltip} />

          <Bar
            dataKey="amount"
            fill="#a855f7"
            radius={[4, 4, 0, 0]}
            activeStyle={{ fill: "#9333ea" }}
          >
            {data.map((entry, index) => (
              <Cell key={index} fill={getBarColor(index)} />
            ))}
          </Bar>

        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default CustomBarChart; 