'use client';

import type { Session } from '@cz/contracts';
import { LoginShell } from '@cz/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, api } from '@/lib/api-client';
import { clearListState } from '@/lib/list-state';

const HOME = '/dashboard';

// Only a path on this site: resolving against our origin catches '//host', '/\host' and stray tabs, which browsers all read as another site.
function safeNext(next?: string) {
  if (!next?.startsWith('/')) return HOME;
  try {
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin ? url.pathname + url.search + url.hash : HOME;
  } catch {
    return HOME;
  }
}

export interface LoginScreenProps {
  next?: string;
}

export function LoginScreen({ next }: Readonly<LoginScreenProps>) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const signIn = async (email: string, password: string) => {
    setBusy(true);
    setError(undefined);
    try {
      const { user } = await api.post<Session>('/v1/auth/web/login', { email, password });
      // Whoever signs in next on this tab never sees the last user's cached data or filters.
      queryClient.clear();
      clearListState();
      router.replace(user.mustChangePassword ? '/account/password' : safeNext(next));
      router.refresh();
    } catch (error_) {
      setError(error_ instanceof ApiError ? (Object.values(error_.fieldErrors)[0] ?? error_.message) : 'Could not reach the server.');
      setBusy(false);
    }
  };

  return (
    <LoginShell
      portal="Centuary Admin Portal"
      sub="Orders, catalog, payments and reports"
      userLabel="Email"
      userType="email"
      error={error}
      busy={busy}
      onSubmit={signIn}
    />
  );
}
