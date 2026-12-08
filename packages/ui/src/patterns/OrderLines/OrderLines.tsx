import type { ReactNode } from 'react';
import { Card } from '../../components/Card/Card';
import { SectionTitle } from '../../components/SectionTitle/SectionTitle';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './OrderLines.module.css';

export interface OrderLineView {
  key: string;
  name: string;
  detail: string;
  rate: string;
  amount: string;
  rejectReason?: string | null;
}

export interface OrderLinesProps {
  title: string;
  lines: readonly OrderLineView[];
  footer: ReactNode;
}

// The office's line-items card: rejected lines are struck through with their reason, totals sit in the shaded footer.
export function OrderLines({ title, lines, footer }: Readonly<OrderLinesProps>) {
  return (
    <Card pad={0}>
      <div className={styles.head}>
        <SectionTitle>{title}</SectionTitle>
      </div>
      {lines.map((line) => {
        const rejected = line.rejectReason != null;
        return (
          <div key={line.key} className={cx(styles.row, rejected && styles.rejected)}>
            <div className={styles.text}>
              <div className={styles.name}>{line.name}</div>
              <div className={styles.detail}>{line.detail}</div>
              {rejected && (
                <div className={styles.reason}>
                  <Icon name="XCircle" size={12} />
                  {line.rejectReason}
                </div>
              )}
            </div>
            <div className={styles.money}>
              <div className={styles.rate}>{line.rate}</div>
              <div className={styles.amount}>{line.amount}</div>
            </div>
          </div>
        );
      })}
      <div className={styles.foot}>{footer}</div>
    </Card>
  );
}
