'use client';

import { type ReactNode, useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Field } from '../../components/Field/Field';
import { TextInput } from '../../components/TextInput/TextInput';
import { Icon } from '../../foundations/Icon/Icon';
import { AuthShell } from '../AuthShell/AuthShell';
import styles from './LoginShell.module.css';

export interface LoginShellProps {
  portal: string;
  sub: string;
  userLabel: string;
  userType?: 'email' | 'text';
  helper?: ReactNode;
  error?: string;
  busy?: boolean;
  onSubmit: (user: string, password: string) => void;
}

export function LoginShell({ portal, sub, userLabel, userType = 'text', helper, error, busy, onSubmit }: Readonly<LoginShellProps>) {
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [missing, setMissing] = useState<{ user?: string; password?: string }>({});
  const submit = () => {
    const next = { user: user.trim() ? undefined : `Enter your ${userLabel.toLowerCase()}`, password: password ? undefined : 'Enter your password' };
    setMissing(next);
    if (!next.user && !next.password) onSubmit(user.trim(), password);
  };
  return (
    <AuthShell title={portal} sub={sub}>
      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field label={userLabel} error={missing.user}>
          <TextInput value={user} onChange={setUser} type={userType} autoComplete="username" />
        </Field>
        <Field label="Password" error={missing.password ?? error}>
          <TextInput value={password} onChange={setPassword} type="password" autoComplete="current-password" />
        </Field>
        <Button type="submit" size="lg" full iconRight="ArrowRight" disabled={busy}>
          Sign in
        </Button>
        {helper && (
          <div className={styles.helper}>
            <Icon name="Info" size={14} color="var(--cz-color-info)" />
            <span>{helper}</span>
          </div>
        )}
      </form>
    </AuthShell>
  );
}
