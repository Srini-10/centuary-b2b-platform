import type { ReactNode } from 'react';
import { Card } from '../../components/Card/Card';
import { SectionTitle } from '../../components/SectionTitle/SectionTitle';
import { cx } from '../../cx';
import styles from './QueueCard.module.css';

export interface QueueCardProps {
  title: string;
  note?: string;
  children: ReactNode;
}

// A card of work rows under a titled head with its note, like the payments verification queue.
export function QueueCard({ title, note, children }: Readonly<QueueCardProps>) {
  return (
    <Card pad={0}>
      <div className={styles.head}>
        <SectionTitle>{title}</SectionTitle>
        {note && <div className={styles.note}>{note}</div>}
      </div>
      {children}
    </Card>
  );
}

export interface QueueRowProps {
  title: string;
  meta: string;
  badge?: ReactNode;
  sub: ReactNode;
  // Settled rows sit a little tighter with a lighter title.
  settled?: boolean;
  children?: ReactNode;
}

export function QueueRow({ title, meta, badge, sub, settled, children }: Readonly<QueueRowProps>) {
  return (
    <div className={cx(styles.row, settled && styles.settled)}>
      <div className={styles.text}>
        <div className={styles.title}>
          {title} <span className={styles.meta}>· {meta}</span>
          {badge}
        </div>
        <div className={styles.sub}>{sub}</div>
      </div>
      {children}
    </div>
  );
}
