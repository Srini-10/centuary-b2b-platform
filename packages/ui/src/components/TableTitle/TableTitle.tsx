import type { ReactNode } from 'react';
import styles from './TableTitle.module.css';

export interface TableTitleProps {
  title: ReactNode;
  sub?: ReactNode;
  leading?: ReactNode;
  plain?: boolean;
}

// A table's lead cell: optional avatar, a semibold name and the small line under it.
export function TableTitle({ title, sub, leading, plain }: Readonly<TableTitleProps>) {
  return (
    <div className={styles.cell}>
      {leading}
      <div>
        <div className={plain ? undefined : styles.title}>{title}</div>
        {sub && <div className={styles.sub}>{sub}</div>}
      </div>
    </div>
  );
}
