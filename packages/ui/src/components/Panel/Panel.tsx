import type { ReactNode } from 'react';
import { cx } from '../../cx';
import styles from './Panel.module.css';

export interface PanelProps {
  roomy?: boolean;
  shaded?: boolean;
  children: ReactNode;
}

// A bordered box inside a dialog, one per order line; "roomy" is the partial-approval decision box, "shaded" holds quoted remarks.
export function Panel({ roomy, shaded, children }: Readonly<PanelProps>) {
  return <div className={cx(styles.panel, roomy && styles.roomy, shaded && styles.shaded)}>{children}</div>;
}
