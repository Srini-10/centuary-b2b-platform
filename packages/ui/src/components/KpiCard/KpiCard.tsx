'use client';

import type { CSSProperties } from 'react';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import { useTheme } from '../../theme/ThemeProvider';
import { themeValues } from '../../theme/tokens.gen';
import { Card } from '../Card/Card';
import styles from './KpiCard.module.css';

export interface KpiCardProps {
  readonly icon: IconName;
  readonly label: string;
  readonly value: string | number;
  readonly sub?: string;
  readonly onClick?: () => void;
}

function kpiWeight(ratio: number, weight: number): number {
  if (ratio > 0.9) return weight;
  if (ratio > 0.75) return Math.max(650, weight - 50);
  return Math.max(600, weight - 100);
}

function kpiSpacing(ratio: number): string {
  if (ratio > 0.9) return '0';
  if (ratio > 0.75) return '-0.01em';
  return '-0.02em';
}

// The numeral holds one line in the ~98px text column; long figures step down in size and weight instead of wrapping.
function fit(value: string | number, base: number, weight: number) {
  const chars = String(value).length;
  const needed = chars * base * 0.55;
  const size = needed <= 98 ? base : Math.max(base * 0.45, 98 / (chars * 0.55));
  const ratio = size / base;
  return {
    '--kpi-size': `${size}px`,
    '--kpi-weight': kpiWeight(ratio, weight),
    '--kpi-spacing': kpiSpacing(ratio),
  } as CSSProperties;
}

export function KpiCard({ icon, label, value, sub, onClick }: Readonly<KpiCardProps>) {
  const { theme } = useTheme();
  const kpi = themeValues[theme].light.type.kpi;
  return (
    <Card onClick={onClick} hoverable={Boolean(onClick)} className={styles.card}>
      <div className={styles.row}>
        <span className={styles.tile}>
          <Icon name={icon} size={18} strokeWidth={2.2} />
        </span>
        <div className={styles.text}>
          <div className={styles.label}>{label}</div>
          <div className={styles.value} style={fit(value, kpi.s, kpi.w)}>
            {value}
          </div>
          {sub && <div className={styles.sub}>{sub}</div>}
        </div>
        {onClick && (
          <span className={styles.chevron}>
            <Icon name="ChevronRight" size={15} />
          </span>
        )}
      </div>
    </Card>
  );
}
