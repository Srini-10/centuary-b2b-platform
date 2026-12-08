import { ROLES } from '@cz/domain';
import { EmptyState } from '@cz/ui';
import { headers } from 'next/headers';
import { parseSession, SESSION_HEADER } from '@/lib/session';

export default async function NoAccessPage() {
  const session = parseSession((await headers()).get(SESSION_HEADER));
  const label = session ? ROLES[session.role].label : 'current';
  return <EmptyState icon="Lock" title="No access" body={`The ${label} role cannot open this module.`} />;
}
