import { cx } from '../../cx';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import styles from './ReminderPill.module.css';

export type ReminderTone = 'overdue' | 'urgent' | 'soon' | 'ok';

const ICONS: Record<ReminderTone, IconName> = { overdue: 'AlertTriangle', urgent: 'AlarmClock', soon: 'Clock4', ok: 'CalendarClock' };

export interface ReminderPillProps {
  tone: ReminderTone;
  text: string;
  size?: 'md' | 'sm';
}

export function ReminderPill({ tone, text, size = 'md' }: Readonly<ReminderPillProps>) {
  return (
    <span className={cx(styles.pill, styles[tone], size === 'sm' && styles.sm)}>
      <Icon name={ICONS[tone]} size={size === 'sm' ? 11 : 12} strokeWidth={2.4} />
      {text}
    </span>
  );
}
