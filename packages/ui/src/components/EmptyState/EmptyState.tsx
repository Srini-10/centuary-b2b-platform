import type { ReactNode } from 'react';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import styles from './EmptyState.module.css';

export interface EmptyStateProps {
  icon?: IconName;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ icon = 'Search', title, body, action }: Readonly<EmptyStateProps>) {
  return (
    <div className={styles.empty}>
      <div className={styles.tile}>
        <Icon name={icon} size={24} />
      </div>
      <div className={styles.title}>{title}</div>
      {body && <div className={styles.body}>{body}</div>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
