'use client';

import { type BarChartProps, type DonutChartProps, Skeleton, type TrendChartProps } from '@cz/ui';
import { type ComponentProps, lazy, Suspense } from 'react';

// recharts is a large download, so the charts arrive just after the page instead of with it; the placeholder holds the chart's box.
const LazyTrendChart = lazy(() => import('@cz/ui/charts').then((charts) => ({ default: charts.TrendChart })));
const LazyBarChart = lazy(() => import('@cz/ui/charts').then((charts) => ({ default: charts.BarChart })));
const LazyDonutChart = lazy(() => import('@cz/ui/charts').then((charts) => ({ default: charts.DonutChart })));
const LazySparkline = lazy(() => import('@cz/ui/charts').then((charts) => ({ default: charts.Sparkline })));

export function TrendChart(props: Readonly<TrendChartProps>) {
  return (
    <Suspense fallback={<Skeleton height={props.height ?? 200} />}>
      <LazyTrendChart {...props} />
    </Suspense>
  );
}

export function BarChart(props: Readonly<BarChartProps>) {
  return (
    <Suspense fallback={<Skeleton height={props.height ?? 200} />}>
      <LazyBarChart {...props} />
    </Suspense>
  );
}

export function DonutChart(props: Readonly<DonutChartProps>) {
  return (
    <Suspense fallback={<Skeleton height={props.height ?? 210} />}>
      <LazyDonutChart {...props} />
    </Suspense>
  );
}

export function Sparkline(props: Readonly<ComponentProps<typeof LazySparkline>>) {
  return (
    <Suspense fallback={<Skeleton width={props.width ?? 120} height={props.height ?? 44} />}>
      <LazySparkline {...props} />
    </Suspense>
  );
}
