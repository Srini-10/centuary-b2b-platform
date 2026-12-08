'use client';

import { SELLER, todayLine } from '@cz/domain';
import type { ReactNode } from 'react';
import { Card } from '../../components/Card/Card';
import { Icon } from '../../foundations/Icon/Icon';
import { Logo } from '../../foundations/Logo/Logo';
import { WovenMotif } from '../../foundations/WovenMotif/WovenMotif';
import { useNow } from '../../hooks/useNow';
import styles from './AuthShell.module.css';

export interface AuthShellProps {
  title: string;
  sub: string;
  children: ReactNode;
}

export function AuthShell({ title, sub, children }: Readonly<AuthShellProps>) {
  const now = useNow();
  return (
    <div className={styles.shell}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Logo size={64} wordmark={false} />
          <div className={styles.heading}>
            <div className={styles.title}>{title}</div>
            <div className={styles.sub}>{sub}</div>
            <div className={styles.date}>
              <Icon name="CalendarDays" size={13} />
              <span suppressHydrationWarning>{todayLine(now)}</span>
            </div>
          </div>
        </div>
        <Card pad="roomy">{children}</Card>
        <WovenMotif className={styles.woven} />
        <div className={styles.footer}>
          {SELLER.name}
          <br />
          {SELLER.addr}
          <br />
          GST NO: {SELLER.gstin}
        </div>
      </div>
    </div>
  );
}
