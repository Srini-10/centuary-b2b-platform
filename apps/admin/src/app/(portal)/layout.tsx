import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { PortalShell } from '@/features/shell/PortalShell';
import { COMPANY_COOKIE } from '@/lib/company';
import { parseSession, SESSION_HEADER } from '@/lib/session';

export interface PortalLayoutProps {
  children: ReactNode;
}

export default async function PortalLayout({ children }: Readonly<PortalLayoutProps>) {
  const session = parseSession((await headers()).get(SESSION_HEADER));
  if (!session) redirect('/login');
  return (
    <PortalShell session={session} company={(await cookies()).get(COMPANY_COOKIE)?.value ?? null}>
      {children}
    </PortalShell>
  );
}
