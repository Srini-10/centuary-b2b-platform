'use client';

import { AuthShell, Button, Field, Stack, TextInput, useToast } from '@cz/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, api } from '@/lib/api-client';

export interface ChangePasswordScreenProps {
  forced: boolean;
}

// Forced after a temporary password; otherwise opened from the sidebar, with a way back.
export function ChangePasswordScreen({ forced }: Readonly<ChangePasswordScreenProps>) {
  const router = useRouter();
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (newPassword !== confirm) return setErrors({ confirm: 'Passwords do not match' });
    setBusy(true);
    setErrors({});
    try {
      await api.post('/v1/auth/password', { currentPassword, newPassword });
      await api.post('/v1/auth/web/refresh');
      toast('Password changed');
      router.replace('/dashboard');
      router.refresh();
    } catch (error_) {
      setErrors(error_ instanceof ApiError ? { ...error_.fieldErrors, form: error_.message } : { form: 'Could not reach the server.' });
      setBusy(false);
    }
  };

  const signOut = async () => {
    await api.post('/v1/auth/web/logout');
    router.replace('/login');
    router.refresh();
  };

  return (
    <AuthShell title="Change password" sub={forced ? 'Set a new password to continue' : 'Choose a new password for your account'}>
      <Stack as="form" gap={14} onSubmit={save}>
        <Field label="Current password" error={errors.currentPassword}>
          <TextInput type="password" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
        </Field>
        <Field label="New password" hint="At least 8 characters with a letter and a number" error={errors.newPassword}>
          <TextInput type="password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password" error={errors.confirm ?? (errors.currentPassword || errors.newPassword ? undefined : errors.form)}>
          <TextInput type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </Field>
        <Button type="submit" size="lg" full iconRight="ArrowRight" disabled={busy}>
          Update password
        </Button>
        {forced ? (
          <Button variant="ghost" full onClick={signOut}>
            Sign out
          </Button>
        ) : (
          <Button variant="ghost" full icon="ArrowLeft" onClick={() => router.back()}>
            Back
          </Button>
        )}
      </Stack>
    </AuthShell>
  );
}
