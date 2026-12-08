import type { ReactNode } from 'react';
import { Card } from '../../components/Card/Card';
import { Avatar } from '../../foundations/Avatar/Avatar';
import styles from './ProfileHeader.module.css';

export interface ProfileHeaderProps {
  name: string;
  line: string;
  detail: string;
  status?: ReactNode;
}

// The agent detail's opening card: large avatar, name and two lines of identity.
export function ProfileHeader({ name, line, detail, status }: Readonly<ProfileHeaderProps>) {
  return (
    <Card>
      <div className={styles.row}>
        <Avatar name={name} size={52} />
        <div className={styles.text}>
          <div className={styles.name}>{name}</div>
          <div className={styles.line}>{line}</div>
          <div className={styles.detail}>{detail}</div>
        </div>
        {status}
      </div>
    </Card>
  );
}
