'use client';

import type { SessionUser } from '@cz/contracts';
import { ROLES } from '@cz/domain';
import { AdminShell, CompanySwitcher, ThemeSwitcher } from '@cz/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Fragment, type ReactNode, useState } from 'react';
import { api } from '@/lib/api-client';
import { workIn } from '@/lib/company';
import { clearListState } from '@/lib/list-state';
import { NAV_GROUPS, NAV_ITEMS, navKeyForPath } from '@/lib/navigation';
import { useNavBadges } from '../orders/queries';
import type { Session } from '@/lib/session';
import { SessionProvider } from '@/lib/session-context';

export function PortalShell({ session, company, children }: Readonly<{ session: Session; company: string | null; children: ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const role = ROLES[session.role];
  const me = useQuery({ queryKey: ['me'], queryFn: async () => (await api.get<{ user: SessionUser }>('/v1/auth/me')).user, staleTime: 30_000 });
  const [chosen, setChosen] = useState(company);
  const companies = me.data?.companies ?? [];
  // Use the cookie-chosen company immediately while /v1/auth/me loads, then validate against allowed companies.
  const companyId = me.data
    ? (companies.some((c) => c.id === chosen) ? chosen : (me.data.defaultCompanyId ?? null))
    : chosen;
  if (companyId) workIn(companyId);
  const badges = useNavBadges(companyId !== null);
  // An order opened from another menu keeps that menu highlighted (?from=requests, ?from=customers).
  const current = navKeyForPath(pathname, useSearchParams().get('from'), role.nav) ?? 'dashboard';

  const signOut = async () => {
    await api.post('/v1/auth/web/logout');
    router.replace('/login');
    router.refresh();
  };

  // Switching company keeps the menu but starts its screen afresh: no data, filters or open record of the other company survives.
  const switchCompany = (id: string) => {
    if (id === companyId) return;
    workIn(id);
    setChosen(id);
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
    clearListState();
    router.replace(NAV_ITEMS.find((item) => item.key === current)?.href ?? '/dashboard');
  };

  return (
    <AdminShell
      items={NAV_ITEMS.filter((item) => role.nav.includes(item.key))}
      groups={NAV_GROUPS}
      current={current}
      title={NAV_ITEMS.find((item) => item.key === current)?.label ?? ''}
      user={{ name: session.name, roleLabel: role.label }}
      badges={badges.data}
      onSignOut={signOut}
      onChangePassword={() => router.push('/account/password')}
      beforeProfile={companyId && <CompanySwitcher companies={companies} value={companyId} onChange={switchCompany} />}
      footer={<ThemeSwitcher />}
      link={Link}
    >
      {companyId ? (
        <SessionProvider session={{ ...session, companyId, companies }}>
          <Fragment key={companyId}>{children}</Fragment>
        </SessionProvider>
      ) : null}
    </AdminShell>
  );
}
