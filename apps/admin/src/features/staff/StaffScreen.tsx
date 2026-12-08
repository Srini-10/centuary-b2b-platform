'use client';

import type { Credentials, Salesperson, StaffUser } from '@cz/contracts';
import { fmtDT, ROLES } from '@cz/domain';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CredentialsDialog,
  type DataColumn,
  DataTable,
  IconButton,
  Inline,
  ListRow,
  RowActions,
  SectionTitle,
  Spacer,
  Stack,
  TableTitle,
  Text,
  Toggle,
  useConfirm,
  useToast,
  SkeletonTable,
} from '@cz/ui';
import { useState } from 'react';
import { useSession } from '@/lib/session-context';
import { LoadState } from '../shell/LoadState';
import { useResetStaffPassword, useSaveSalesperson, useSetStaffActive, useStaff } from './queries';
import { SalespersonDialog } from './SalespersonDialog';
import { StaffDialog } from './StaffDialog';

type Issued = Credentials & { title: string };

const renderStaffMemberCell = (u: StaffUser) => (
  <TableTitle leading={<Avatar name={u.name} />} title={u.name} sub={u.email} />
);

const renderRoleCell = (u: StaffUser) => ROLES[u.role].label;

const renderLastLoginCell = (u: StaffUser) =>
  u.lastLoginAt ? fmtDT(u.lastLoginAt) : <Text tone="faint">Never</Text>;

const renderStatusCell = (u: StaffUser) => (
  <Inline gap={6}>
    <Badge tone={u.status === 'active' ? 'ok' : 'mute'}>{u.status === 'active' ? 'Active' : 'Inactive'}</Badge>
    {u.mustChangePassword && <Badge tone="warn">Password change due</Badge>}
  </Inline>
);

function StaffRowActions({
  user,
  currentUserId,
  onEdit,
  onReset,
  onToggle,
}: Readonly<{
  user: StaffUser;
  currentUserId: string;
  onEdit: (u: StaffUser) => void;
  onReset: (u: StaffUser) => void;
  onToggle: (u: StaffUser) => void;
}>) {
  return (
    <RowActions>
      <IconButton name="Pencil" title="Edit staff user" onClick={() => onEdit(user)} />
      <IconButton name="KeyRound" title="Reset password" onClick={() => onReset(user)} />
      {user.id !== currentUserId && (
        <IconButton
          name={user.status === 'active' ? 'Ban' : 'CheckCircle2'}
          tone={user.status === 'active' ? 'danger' : undefined}
          title={user.status === 'active' ? 'Deactivate' : 'Activate'}
          onClick={() => onToggle(user)}
        />
      )}
    </RowActions>
  );
}

// New in production: the office's own logins, managed like agents (create, reset, activate/deactivate).
function buildStaffColumns(
  currentUserId: string,
  onEdit: (u: StaffUser) => void,
  onReset: (u: StaffUser) => void,
  onToggle: (u: StaffUser) => void,
): DataColumn<StaffUser>[] {
  return [
    { header: 'Staff member', cell: renderStaffMemberCell },
    { header: 'Role', cell: renderRoleCell },
    { header: 'Last sign-in', cell: renderLastLoginCell },
    { header: 'Status', cell: renderStatusCell },
    {
      header: '',
      cell: (u) => (
        <StaffRowActions
          user={u}
          currentUserId={currentUserId}
          onEdit={onEdit}
          onReset={onReset}
          onToggle={onToggle}
        />
      ),
    },
  ];
}

export function StaffScreen() {
  const { id: me } = useSession();
  const toast = useToast();
  const confirm = useConfirm();
  const staff = useStaff();
  const resetPassword = useResetStaffPassword();
  const setActive = useSetStaffActive();
  const saveSalesperson = useSaveSalesperson();
  const [editing, setEditing] = useState<StaffUser | 'new' | null>(null);
  const [person, setPerson] = useState<Salesperson | 'new' | null>(null);
  const [issued, setIssued] = useState<Issued | null>(null);

  const askReset = (user: StaffUser) =>
    confirm({
      title: 'Reset staff password?',
      confirmLabel: 'Reset password',
      body: `${user.name} will need the new temporary password to sign in.`,
      onConfirm: () => resetPassword.mutate(user.id, { onSuccess: (credentials) => setIssued({ title: 'Password reset', ...credentials }), onError: (error) => toast(error.message, 'err') }),
    });

  const askToggle = (user: StaffUser) => {
    const active = user.status === 'active';
    confirm({
      title: active ? 'Deactivate staff user?' : 'Activate staff user?',
      danger: active,
      confirmLabel: active ? 'Deactivate' : 'Activate',
      body: active ? `${user.name} will be signed out and lose access to the admin portal.` : `${user.name} will regain access to the admin portal.`,
      onConfirm: () => setActive.mutate({ id: user.id, active: !active }, { onSuccess: () => toast(active ? 'Staff user deactivated' : 'Staff user activated'), onError: (error) => toast(error.message, 'err') }),
    });
  };

  const columns = buildStaffColumns(me, setEditing, askReset, askToggle);

  return (
    <Stack gap={12}>
      <Inline gap={9}>
        <Text size={12.5} tone="soft">
          Office logins for the admin portal. Each role opens only its own modules.
        </Text>
        <Spacer />
        <Button icon="Plus" onClick={() => setEditing('new')}>
          Add staff user
        </Button>
      </Inline>
      <LoadState query={staff} loading={<SkeletonTable rows={6} cols={5} />}>
        {(list) => (
          <Stack gap={12}>
            <DataTable minWidth={760} columns={columns} rows={list.items} rowKey={(u) => u.id} />
            <Card>
              <SectionTitle
                right={
                  <Button size="sm" variant="outline" icon="Plus" onClick={() => setPerson('new')}>
                    Add salesperson
                  </Button>
                }
              >
                Salespersons
              </SectionTitle>
              <Text size={11.5} tone="soft" block>
                The names the office picks from when it places an order on a party&apos;s behalf.
              </Text>
              {list.salespersons.map((p) => (
                <ListRow
                  key={p.id}
                  icon="UserRound"
                  title={p.name}
                  sub={p.active ? 'Active' : 'Inactive'}
                  right={
                    <RowActions>
                      <IconButton name="Pencil" title="Rename" onClick={() => setPerson(p)} />
                      <Toggle
                        on={p.active}
                        label={p.active ? `Deactivate ${p.name}` : `Activate ${p.name}`}
                        onChange={(on) =>
                          saveSalesperson.mutate({ id: p.id, input: { name: p.name, active: on } }, { onSuccess: () => toast(on ? 'Salesperson activated' : 'Salesperson deactivated'), onError: (error) => toast(error.message, 'err') })
                        }
                      />
                    </RowActions>
                  }
                />
              ))}
            </Card>
          </Stack>
        )}
      </LoadState>
      {editing && (
        <StaffDialog
          user={editing === 'new' ? null : editing}
          self={editing !== 'new' && editing.id === me}
          onClose={() => setEditing(null)}
          onIssued={(credentials) => {
            setEditing(null);
            setIssued({ title: 'Staff login credentials', ...credentials });
          }}
        />
      )}
      {person && <SalespersonDialog person={person === 'new' ? null : person} onClose={() => setPerson(null)} />}
      {issued && <CredentialsDialog title={issued.title} loginId={issued.loginId} password={issued.password} onClose={() => setIssued(null)} />}
    </Stack>
  );
}
