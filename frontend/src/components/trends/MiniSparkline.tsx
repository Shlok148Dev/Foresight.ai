'use client';

import { useMemo } from 'react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';

interface MiniSparklineProps {
  color?: string;
  data?: number[];
}

export default function MiniSparkline({
  color = '#6366f1',
  data,
}: MiniSparklineProps) {
  const chartData = useMemo(() => {
    const points = data || Array.from({ length: 7 }, () => Math.floor(Math.random() * 80) + 10);
    return points.map((val, idx) => ({ name: idx.toString(), value: val }));
  }, [data]);

  const uniqueId = useMemo(() => `sparkline-grad-${Math.random().toString(36).substring(2, 9)}`, []);

  return (
    <div className="w-full h-12">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={uniqueId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.25} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.5}
            fillOpacity={1}
            fill={`url(#${uniqueId})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
