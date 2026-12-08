import type { CSSProperties } from 'react';
import styles from './Skeleton.module.css';

export interface SkeletonProps {
  width?: number | string;
  height?: number;
  radius?: number;
}

export function Skeleton({ width = '100%', height = 12, radius = 6 }: Readonly<SkeletonProps>) {
  const size = { '--sk-w': typeof width === 'number' ? `${width}px` : width, '--sk-h': `${height}px`, '--sk-r': `${radius}px` } as CSSProperties;
  return <div className={styles.skeleton} style={size} aria-hidden />;
}

export interface SkeletonCardProps {
  lines?: number;
  height?: number;
}

// Reserves the same box the real card will occupy, so first paint does not jump.
export function SkeletonCard({ lines = 3, height }: Readonly<SkeletonCardProps>) {
  return (
    <div className={styles.card} style={height ? ({ '--sk-card-h': `${height}px` } as CSSProperties) : undefined} aria-busy>
      <div className={styles.head}>
        <span className={styles.tile}>
          <Skeleton width={34} height={34} radius={9} />
        </span>
        <div className={styles.headText}>
          <Skeleton width="55%" height={9} />
          <Skeleton width="32%" height={14} />
        </div>
      </div>
      {Array.from({ length: Math.max(0, lines - 1) }, (_, i) => (
        <Skeleton key={i} width={i % 2 ? '72%' : '88%'} height={8} />
      ))}
    </div>
  );
}

export interface SkeletonGridProps {
  count?: number;
  lines?: number;
  min?: number;
}

export function SkeletonGrid({ count = 6, lines = 2, min = 170 }: Readonly<SkeletonGridProps>) {
  return (
    <div className={styles.grid} style={{ '--min': `${min}px` } as CSSProperties}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} lines={lines} />
      ))}
    </div>
  );
}

export function SkeletonKpiRow({ count = 3, min = 190 }: Readonly<{ count?: number; min?: number }>) {
  return <SkeletonGrid count={count} lines={2} min={min} />;
}

export function SkeletonTable({ rows = 7, cols = 6 }: Readonly<{ rows?: number; cols?: number }>) {
  const widths = ['68%', '82%', '54%', '74%', '46%', '62%', '78%', '50%', '40%'];
  return (
    <div className={styles.tableFrame} aria-busy>
      <div className={styles.tableHead} style={{ '--sk-cols': cols } as CSSProperties}>
        {Array.from({ length: cols }, (_, c) => (
          <Skeleton key={c} width={widths[c % widths.length]} height={10} radius={4} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className={styles.tableRow} style={{ '--sk-cols': cols } as CSSProperties}>
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} width={widths[(r + c) % widths.length]} height={c === 0 ? 12 : 10} radius={c === cols - 1 ? 999 : 5} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonQueue({ rows = 4 }: Readonly<{ rows?: number }>) {
  return (
    <div className={styles.card} aria-busy>
      <div className={styles.queueHead}>
        <Skeleton width={180} height={14} radius={6} />
        <Skeleton width="55%" height={10} radius={5} />
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={styles.queueRow}>
          <div className={styles.queueText}>
            <Skeleton width={i % 2 ? '42%' : '54%'} height={13} radius={5} />
            <Skeleton width={i % 2 ? '64%' : '72%'} height={10} radius={5} />
          </div>
          <div className={styles.queueActions}>
            <Skeleton width={88} height={24} radius={999} />
            <Skeleton width={110} height={30} radius={8} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonDetail({ rows = 4 }: Readonly<{ rows?: number }>) {
  return (
    <div className={styles.detailStack} aria-busy>
      <SkeletonCard lines={3} />
      <div className={styles.detailGrid}>
        <SkeletonCard lines={4} />
        <SkeletonCard lines={4} />
      </div>
      <SkeletonTable rows={rows} cols={5} />
    </div>
  );
}

export function SkeletonTally() {
  return (
    <div className={styles.tallyGrid} aria-busy>
      <SkeletonCard lines={6} height={340} />
      <SkeletonCard lines={6} height={340} />
      <SkeletonCard lines={5} height={300} />
      <SkeletonCard lines={5} height={300} />
    </div>
  );
}
