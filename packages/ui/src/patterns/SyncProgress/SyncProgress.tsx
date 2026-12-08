import type { CSSProperties } from 'react';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './SyncProgress.module.css';

export interface SyncProgressProps {
  step: string;
  pct: number;
}

// A sync under way: its current step beside a turning icon, over a bar that fills as it goes.
export function SyncProgress({ step, pct }: Readonly<SyncProgressProps>) {
  return (
    <div>
      <progress value={pct} max={100} aria-label={step} className={styles.srOnly}>
        {pct}%
      </progress>
      <div className={styles.step}>
        <span className={styles.spin}>
          <Icon name="RefreshCw" size={14} tone="primary" />
        </span>
        {step}
      </div>
      <div className={styles.track} aria-hidden="true">
        <div className={styles.fill} style={{ '--pct': `${pct}%` } as CSSProperties} />
      </div>
    </div>
  );
}
