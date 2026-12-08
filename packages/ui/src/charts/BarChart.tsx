'use client';

import { INR, lakh } from '@cz/domain';
import { Bar, CartesianGrid, BarChart as Chart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTheme } from '../theme/ThemeProvider';
import { axisTick, tooltipItem, tooltipLabel, tooltipStyle } from './chartStyle';

export interface BarChartProps {
  data: readonly { label: string; value: number }[];
  height?: number;
  money?: boolean;
  horizontal?: boolean;
}

const truncateAxisLabel = (value: unknown) => {
  const text =
    typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
      ? String(value)
      : '';
  return text.length > 18 ? `${text.slice(0, 17)}…` : text;
};

export function BarChart({ data, height = 200, money = true, horizontal }: Readonly<BarChartProps>) {
  const { theme } = useTheme();
  const valueAxis = { tick: axisTick, tickFormatter: money ? lakh : undefined, axisLine: false, tickLine: false };
  return (
    <ResponsiveContainer width="100%" height={height}>
      <Chart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 6, right: 8, left: horizontal ? 10 : 0, bottom: 0 }}>
        <CartesianGrid stroke="var(--cz-color-chart-grid)" strokeDasharray="3 4" vertical={Boolean(horizontal)} horizontal={!horizontal} />
        {horizontal ? (
          <>
            <XAxis type="number" {...valueAxis} />
            <YAxis type="category" dataKey="label" tick={axisTick} tickFormatter={truncateAxisLabel} axisLine={false} tickLine={false} width={120} />
          </>
        ) : (
          <>
            <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis {...valueAxis} width={money ? 44 : 30} />
          </>
        )}
        <Tooltip
          contentStyle={tooltipStyle}
          itemStyle={tooltipItem}
          labelStyle={tooltipLabel}
          formatter={(value) => [money ? INR(Number(value)) : String(value), '']}
          separator=""
          cursor={{ fill: 'var(--cz-color-bg-inset)' }}
        />
        <Bar dataKey="value" fill="var(--cz-color-chart-bar)" radius={theme === 'modern' ? [7, 7, 0, 0] : [3, 3, 0, 0]} maxBarSize={38} />
      </Chart>
    </ResponsiveContainer>
  );
}
