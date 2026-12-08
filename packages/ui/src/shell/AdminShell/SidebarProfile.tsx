'use client';

import { fmtDayMonth, fmtTime, greeting } from '@cz/domain';
import { IconButton } from '../../components/IconButton/IconButton';
import { Avatar } from '../../foundations/Avatar/Avatar';
import { Icon } from '../../foundations/Icon/Icon';
import { useNow } from '../../hooks/useNow';
import styles from './SidebarProfile.module.css';

export interface SidebarProfileProps {
  name: string;
  roleLabel: string;
  onSignOut: () => void;
  onChangePassword?: () => void;
}

// Sign-out and change-password stack, so the greeting keeps the width it has beside the prototype's single button.
export function SidebarProfile({ name, roleLabel, onSignOut, onChangePassword }: Readonly<SidebarProfileProps>) {
  const now = useNow();
  return (
    <div className={styles.profile}>
      <Avatar name={name} />
      <div className={styles.body}>
        <div className={styles.greeting}>
          <span suppressHydrationWarning>{greeting(now)}</span>
          <span aria-hidden="true">👋</span>
        </div>
        <div className={styles.name}>{name.split(' ')[0]}</div>
        <div className={styles.role}>{roleLabel}</div>
        <div className={styles.clock}>
          <Icon name="Clock" size={10} />
          <span suppressHydrationWarning>
            {fmtDayMonth(now)} · {fmtTime(now)}
          </span>
        </div>
      </div>
      <div className={styles.actions}>
        <IconButton name="LogOut" title="Sign out" onClick={onSignOut} />
        {onChangePassword && <IconButton name="KeyRound" title="Change password" onClick={onChangePassword} />}
      </div>
    </div>
  );
}
