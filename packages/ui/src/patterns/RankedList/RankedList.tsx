import type { ReactNode } from 'react';
import { Card } from '../../components/Card/Card';
import styles from './RankedList.module.css';

export interface RankedItem {
  key: string;
  title: string;
  sub: string;
  value: ReactNode;
}

export interface RankedListProps {
  title: string;
  items: readonly RankedItem[];
  empty: string;
}

// A numbered top-N card, like the customer drawer's "Top 10 products purchased".
export function RankedList({ title, items, empty }: Readonly<RankedListProps>) {
  return (
    <Card pad={0}>
      <div className={styles.title}>{title}</div>
      {items.length === 0 ? (
        <div className={styles.empty}>{empty}</div>
      ) : (
        items.map((item, index) => (
          <div key={item.key} className={styles.row}>
            <span className={styles.rank}>{index + 1}</span>
            <div className={styles.text}>
              <div className={styles.name}>{item.title}</div>
              <div className={styles.sub}>{item.sub}</div>
            </div>
            <b className={styles.value}>{item.value}</b>
          </div>
        ))
      )}
    </Card>
  );
}
