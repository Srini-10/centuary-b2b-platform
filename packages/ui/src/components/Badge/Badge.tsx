import type { ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import styles from './Badge.module.css';

export type BadgeTone = 'brand' | 'solid' | 'ok' | 'warn' | 'info' | 'err' | 'mute';

export interface BadgeProps {
  tone?: BadgeTone;
  icon?: IconName;
  children: ReactNode;
}

export function Badge({ tone = 'brand', icon, children }: Readonly<BadgeProps>) {
  return (
    <span className={cx(styles.badge, styles[tone])}>
      {icon && (
        <span className={styles.icon}>
          <Icon name={icon} size={11} />
        </span>
      )}
      {children}
    </span>
  );
}
