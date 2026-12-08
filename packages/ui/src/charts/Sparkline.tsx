'use client';

import { Line, LineChart, ResponsiveContainer } from 'recharts';

export interface SparklineProps {
  data: readonly number[];
  height?: number;
  width?: number;
}

export function Sparkline({ data, height = 44, width = 120 }: Readonly<SparklineProps>) {
  const points = data.map((value, index) => ({ index, value }));
  return (
    <ResponsiveContainer width={width} height={height}>
      <LineChart data={points} margin={{ top: 4, bottom: 4, left: 2, right: 2 }}>
        <Line type="monotone" dataKey="value" stroke="var(--cz-color-chart-line)" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
