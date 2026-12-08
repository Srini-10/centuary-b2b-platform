import type { ReactNode } from 'react';
import { Card } from '../../components/Card/Card';
import { SectionTitle } from '../../components/SectionTitle/SectionTitle';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './TableCard.module.css';

export interface TableCardProps {
  title: string;
  note?: string;
  children: ReactNode;
  className?: string;
}

// A table under a padded card title, with an optional note line, like the Tally sync and error logs.
export function TableCard({ title, note, children, className }: Readonly<TableCardProps>) {
  return (
    <Card pad={0} className={className}>
      <div className={styles.head}>
        <SectionTitle>{title}</SectionTitle>
      </div>
      {note && (
        <div className={styles.note}>
          <Icon name="Info" size={13} />
          <span>{note}</span>
        </div>
      )}
      <div className={styles.body}>{children}</div>
    </Card>
  );
}
