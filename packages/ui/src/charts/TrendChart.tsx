'use client';

import { INR, lakh } from '@cz/domain';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { axisTick, tooltipItem, tooltipLabel, tooltipStyle } from './chartStyle';

export interface TrendChartProps {
  data: readonly { label: string; value: number }[];
  height?: number;
  money?: boolean;
  area?: boolean;
}

export function TrendChart({ data, height = 200, money = true, area }: Readonly<TrendChartProps>) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 6, right: 8, left: money ? 0 : -18, bottom: 0 }}>
        <CartesianGrid stroke="var(--cz-color-chart-grid)" strokeDasharray="3 4" vertical={false} />
        <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
        <YAxis tick={axisTick} tickFormatter={money ? lakh : undefined} axisLine={false} tickLine={false} width={money ? 44 : 30} />
        <Tooltip
          contentStyle={tooltipStyle}
          itemStyle={tooltipItem}
          labelStyle={tooltipLabel}
          formatter={(value) => [money ? INR(Number(value)) : String(value), '']}
          separator=""
          cursor={{ stroke: 'var(--cz-color-border-strong)' }}
        />
        {area && <Area type="monotone" dataKey="value" fill="var(--cz-color-chart-fill)" stroke="none" fillOpacity={0.7} />}
        <Line
          type="monotone"
          dataKey="value"
          stroke="var(--cz-color-chart-line)"
          strokeWidth={2.4}
          dot={{ r: 2.6, fill: 'var(--cz-color-chart-line)', strokeWidth: 0 }}
          activeDot={{ r: 4 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
