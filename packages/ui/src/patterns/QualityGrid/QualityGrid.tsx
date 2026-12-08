import type { ReactNode } from 'react';
import styles from './QualityGrid.module.css';

export interface QualityGridProps {
  children: ReactNode;
}

// The office order form's quality row: fabric, cut and cut piece side by side, stacked on phones.
export function QualityGrid({ children }: Readonly<QualityGridProps>) {
  return <div className={styles.grid}>{children}</div>;
}
