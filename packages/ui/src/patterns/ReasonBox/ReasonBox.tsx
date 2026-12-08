import type { ReactNode } from 'react';
import { cx } from '../../cx';
import styles from './ReasonBox.module.css';

export interface ReasonBoxProps {
  tone: 'rejected' | 'hold';
  label: string;
  children: ReactNode;
}

// Why an order was rejected or held, in the state's own colours.
export function ReasonBox({ tone, label, children }: Readonly<ReasonBoxProps>) {
  return (
    <div className={cx(styles.box, styles[tone])}>
      <b>{label}</b> {children}
    </div>
  );
}
