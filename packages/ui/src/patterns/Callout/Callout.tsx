import type { ReactNode } from 'react';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import styles from './Callout.module.css';

export type CalloutTone = 'info' | 'success' | 'pending' | 'error' | 'mute';

export interface CalloutProps {
  icon: IconName;
  tone?: CalloutTone;
  children: ReactNode;
}

// The prototype's inline notice box: subtle panel, coloured icon, small mid-tone copy; it spans a whole form grid.
export function Callout({ icon, tone = 'info', children }: Readonly<CalloutProps>) {
  return (
    <div className={styles.callout}>
      <span className={styles[tone]}>
        <Icon name={icon} size={14} />
      </span>
      <div>{children}</div>
    </div>
  );
}
