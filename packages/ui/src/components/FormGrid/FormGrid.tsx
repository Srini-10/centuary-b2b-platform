import type { ReactNode } from 'react';
import styles from './FormGrid.module.css';

export interface FormGridProps {
  children: ReactNode;
}

// Two field columns (one on phones); fields marked wide span both.
export function FormGrid({ children }: Readonly<FormGridProps>) {
  return <div className={styles.grid}>{children}</div>;
}
