import type { ReactNode } from 'react';
import { cx } from '../../cx';
import styles from './PromoBanner.module.css';

export interface PromoBannerProps {
  eyebrow: string;
  title: ReactNode;
  body?: ReactNode;
  compact?: boolean;
}

export function PromoBanner({ eyebrow, title, body, compact }: Readonly<PromoBannerProps>) {
  return (
    <div className={cx(styles.banner, compact && styles.compact)}>
      <span className={styles.bubble} aria-hidden />
      <div className={styles.eyebrow}>{eyebrow}</div>
      <div className={styles.title}>{title}</div>
      {body && <div className={styles.body}>{body}</div>}
    </div>
  );
}
