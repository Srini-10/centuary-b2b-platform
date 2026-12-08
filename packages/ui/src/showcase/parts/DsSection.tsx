import type { ReactNode } from 'react';
import styles from './parts.module.css';

export interface DsSectionProps {
  id: string;
  number: string;
  title: string;
  sub?: ReactNode;
  children: ReactNode;
}

export function DsSection({ id, number, title, sub, children }: Readonly<DsSectionProps>) {
  return (
    <section id={`ds-${id}`} className={styles.section}>
      <div className={styles.heading}>
        <span className={styles.number}>{number}</span>
        <h2 className={styles.title}>{title}</h2>
      </div>
      {sub && <div className={styles.sub}>{sub}</div>}
      {children}
    </section>
  );
}
