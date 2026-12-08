'use client';

import { Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { tooltipItem, tooltipStyle } from './chartStyle';
import styles from './DonutChart.module.css';

export interface DonutSlice {
  readonly label: string;
  readonly value: number;
  readonly color: string;
}

export interface DonutChartProps {
  readonly data: readonly DonutSlice[];
  readonly height?: number;
}

const renderLegendText = (label: string) => <span className={styles.legend}>{label}</span>;

export function DonutChart({ data, height = 210 }: Readonly<DonutChartProps>) {
  const pieData = data.map((slice) => ({ ...slice, fill: slice.color }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={pieData}
          dataKey="value"
          nameKey="label"
          innerRadius="55%"
          outerRadius="82%"
          paddingAngle={2}
          stroke="var(--cz-color-bg-surface)"
        />
        <Tooltip contentStyle={tooltipStyle} itemStyle={tooltipItem} />
        <Legend formatter={renderLegendText} iconSize={9} />
      </PieChart>
    </ResponsiveContainer>
  );
}
