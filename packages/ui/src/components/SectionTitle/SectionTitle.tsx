import type { ReactNode } from 'react';
import styles from './SectionTitle.module.css';

export interface SectionTitleProps {
  children: ReactNode;
  right?: ReactNode;
}

export function SectionTitle({ children, right }: Readonly<SectionTitleProps>) {
  return (
    <div className={styles.row}>
      <div className={styles.title}>{children}</div>
      {right}
    </div>
  );
}
