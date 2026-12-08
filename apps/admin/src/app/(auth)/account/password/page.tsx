import { headers } from 'next/headers';
import { ChangePasswordScreen } from '@/features/auth/ChangePasswordScreen';
import { parseSession, SESSION_HEADER } from '@/lib/session';

export default async function ChangePasswordPage() {
  const session = parseSession((await headers()).get(SESSION_HEADER));
  return <ChangePasswordScreen forced={session?.mustChangePassword ?? true} />;
}
