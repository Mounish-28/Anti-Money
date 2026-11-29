import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

interface TypologyBarChartProps {
  data: Array<{ category: string; count: number; amount: number; percentage: number }>;
}

export const TypologyBarChart: React.FC<TypologyBarChartProps> = ({ data }) => {
  const formatted = (data || []).map((d) => ({
    ...d,
    shortName: d.category.length > 18 ? d.category.substring(0, 16) + '...' : d.category,
  }));

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart layout="vertical" data={formatted} margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis type="number" stroke="#64748b" tick={{ fontSize: 11 }} />
          <YAxis type="category" dataKey="shortName" stroke="#64748b" tick={{ fontSize: 10 }} width={110} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f172a',
              borderColor: '#334155',
              borderRadius: '0.75rem',
              color: '#f8fafc',
              fontSize: '12px',
            }}
            formatter={(val: any, name: any, item: any) => [
              `${val} cases (${item.payload.percentage}%)`,
              'Detected Incidents',
            ]}
          />
          <Bar dataKey="count" fill="#6366f1" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
