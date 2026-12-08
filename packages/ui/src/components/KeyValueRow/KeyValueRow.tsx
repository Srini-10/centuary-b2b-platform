import type { ReactNode } from 'react';
import { cx } from '../../cx';
import styles from './KeyValueRow.module.css';

export interface KeyValueRowProps {
  label: ReactNode;
  value: ReactNode;
  divider?: boolean;
}

// Addresses and emails wrap; figures and short values never break.
export function KeyValueRow({ label, value, divider = true }: Readonly<KeyValueRowProps>) {
  const long = typeof value === 'string' && value.length > 26;
  return (
    <div className={cx(styles.row, !divider && styles.plain)}>
      <span className={styles.label}>{label}</span>
      <span className={cx(styles.value, long && styles.long)}>{value}</span>
    </div>
  );
}
