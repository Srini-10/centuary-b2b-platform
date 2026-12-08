'use client';

import type { CompanySummary } from '@cz/contracts';
import { type Capability, ROLES } from '@cz/domain';
import { createContext, type ReactNode, useContext } from 'react';
import type { Session } from './session';

type PortalSession = Session & { companyId: string; companies: CompanySummary[] };

const SessionContext = createContext<PortalSession | null>(null);

export interface SessionProviderProps {
  session: PortalSession;
  children: ReactNode;
}

export function SessionProvider({ session, children }: Readonly<SessionProviderProps>) {
  return <SessionContext value={session}>{children}</SessionContext>;
}

// The signed-in staff member, their rights and the company they work in; the API enforces the same on every call.
export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession needs the portal shell');
  const role = ROLES[session.role];
  return { ...session, roleLabel: role.label, nav: role.nav, can: (capability: Capability) => role.can[capability] };
}
