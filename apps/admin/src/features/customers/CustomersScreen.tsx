'use client';

import type { Credentials, Customer } from '@cz/contracts';
import { INR } from '@cz/domain';
import {
  Avatar,
  Badge,
  Button,
  Callout,
  CredentialsDialog,
  type DataColumn,
  DataTable,
  EmptyState,
  Figure,
  FilterBar,
  Icon,
  Inline,
  MultiSelect,
  SearchBar,
  Select,
  Spacer,
  Stack,
  TableTitle,
  Text,
  useConfirm,
  useToast,
  SkeletonTable,
} from '@cz/ui';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useListState } from '@/lib/list-state';
import { useSession } from '@/lib/session-context';
import { useDebounced } from '@/lib/use-debounced';
import { useAgentOptions } from '../agents/queries';
import { LoadState } from '../shell/LoadState';
import { CustomerDrawer } from './CustomerDrawer';
import {
  exportCustomers,
  useCustomer,
  useCustomerOptions,
  useCustomers,
  useImportTallyParties,
  useResetCustomerPassword,
  useSetCustomerActive,
  useTallyParties,
} from './queries';
import { TransferDialog } from './TransferDialog';

type Issued = Credentials & { title: string };

const renderCustomerCell = (c: Customer) => <TableTitle leading={<Avatar name={c.business} />} title={c.business} sub={`${c.city} · ${c.loginId}`} />;
const renderContactCell = (c: Customer) => <TableTitle plain title={c.contact} sub={c.mobile} />;
const renderGstCell = (c: Customer) => (
  <Text size={11.5} mono>
    {c.gstNo || '—'}
  </Text>
);
const renderCategoryCell = (c: Customer) => <Badge tone={c.agentId ? 'mute' : 'info'}>{c.agentId ? 'Agent' : 'Direct'}</Badge>;
const renderAgentCell = (c: Customer) => c.agentName ?? <Text tone="faint">—</Text>;
const renderGroupCell = (c: Customer) => c.tallyLedgerGroup || <Text tone="faint">—</Text>;
const renderOutstandingCell = (c: Customer) => (
  <Figure weight="semi" tone={c.outstanding > 0 ? 'primary' : 'soft'}>
    {INR(c.outstanding)}
  </Figure>
);
const renderPaymentCell = (c: Customer) => (c.latePayer ? <Badge tone="err">Late payer</Badge> : <Badge tone="ok">On time</Badge>);
const renderStatusCell = (c: Customer) => <Badge tone={c.status === 'active' ? 'ok' : 'mute'}>{c.status === 'active' ? 'Active' : 'Inactive'}</Badge>;
const renderActionCell = () => <Icon name="ChevronRight" size={15} tone="faint" />;

const columns: DataColumn<Customer>[] = [
  { header: 'Customer', cell: renderCustomerCell },
  { header: 'Contact', cell: renderContactCell },
  { header: 'GST no.', cell: renderGstCell },
  { header: 'Category', cell: renderCategoryCell },
  { header: 'Agent', cell: renderAgentCell },
  { header: 'Tally group', cell: renderGroupCell },
  { header: 'Outstanding', right: true, cell: renderOutstandingCell },
  { header: 'Payment', cell: renderPaymentCell },
  { header: 'Status', cell: renderStatusCell },
  { header: '', cell: renderActionCell },
];

export function CustomersScreen() {
  const { can, companyId } = useSession();
  const editable = can('manageMasters');
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const pathname = usePathname();
  const selectedId = useSearchParams().get('c');
  const parties = useTallyParties(companyId);
  const importParties = useImportTallyParties();
  const [q, setQ] = useListState('customers.q', '');
  const [type, setType] = useListState('customers.type', '');
  const [agentIds, setAgentIds] = useListState<string[]>('customers.agents', []);
  const [group, setGroup] = useListState('customers.group', '');
  const [customerId, setCustomerId] = useListState('customers.party', '');
  const [status, setStatus] = useListState('customers.status', '');
  const [dialog, setDialog] = useState<'transfer' | null>(null);
  const [issued, setIssued] = useState<Issued | null>(null);
  const search = useDebounced(q);
  const filters = {
    q: search || undefined,
    type: (type || undefined) as 'direct' | 'agent' | undefined,
    agentIds: agentIds.join(',') || undefined,
    tallyLedgerGroup: group || undefined,
    customerId: customerId || undefined,
    status: (status || undefined) as Customer['status'] | undefined,
  };
  const customers = useCustomers(filters);
  const agents = useAgentOptions();
  const options = useCustomerOptions();
  const selected = useCustomer(selectedId);
  const resetPassword = useResetCustomerPassword();
  const setActive = useSetCustomerActive();
  const activeFilters = (q ? 1 : 0) + (type ? 1 : 0) + (agentIds.length ? 1 : 0) + (group ? 1 : 0) + (customerId ? 1 : 0) + (status ? 1 : 0);
  // The drawer follows ?c= so a customer can be linked to and survives a reload.
  const select = (id: string | null) => router.replace(id ? `${pathname}?c=${id}` : pathname, { scroll: false });
  const open = customers.data?.items.find((c) => c.id === selectedId) ?? selected.data;

  const reset = () => {
    setQ('');
    setType('');
    setAgentIds([]);
    setGroup('');
    setCustomerId('');
    setStatus('');
  };

  const exportList = () =>
    exportCustomers(filters).then(
      () => toast('Customer list exported as CSV'),
      (error: Error) => toast(error.message, 'err'),
    );

  const askToggle = (customer: Customer) => {
    const active = customer.status === 'active';
    confirm({
      title: active ? 'Deactivate customer?' : 'Activate customer?',
      danger: active,
      confirmLabel: active ? 'Deactivate' : 'Activate',
      body: active ? `${customer.business} will no longer be able to sign in or place orders.` : `${customer.business} will regain ordering access.`,
      onConfirm: () => setActive.mutate({ id: customer.id, active: !active }, { onSuccess: () => toast(active ? 'Customer deactivated' : 'Customer activated'), onError: (error) => toast(error.message, 'err') }),
    });
  };

  const askReset = (customer: Customer) =>
    confirm({
      title: 'Reset customer credentials?',
      confirmLabel: 'Reset password',
      body: `${customer.business} will need the new temporary password to sign in.`,
      onConfirm: () => resetPassword.mutate(customer.id, { onSuccess: (credentials) => setIssued({ title: 'Credentials reset', ...credentials }), onError: (error) => toast(error.message, 'err') }),
    });

  return (
    <Stack gap={12}>
      {editable && (parties.data?.items.length ?? 0) > 0 && (
        <Callout icon="Users" tone="info">
          <Inline gap={12} align="center">
            <Text>
              <strong>{parties.data!.items.length} party ledger{parties.data!.items.length === 1 ? '' : 's'}</strong> found in Tally (Sundry Debtors) ready to import.
            </Text>
            <Button
              size="sm"
              icon="UserPlus"
              disabled={importParties.isPending}
              onClick={() =>
                confirm({
                  title: 'Import Tally parties?',
                  confirmLabel: 'Import all',
                  body: `This will create ${parties.data!.items.length} customer account${parties.data!.items.length === 1 ? '' : 's'} and logins directly from Tally's Sundry Debtors.`,
                  onConfirm: () =>
                    importParties.mutate(undefined, {
                      onSuccess: (res) => toast(`Imported ${res.imported} customer${res.imported === 1 ? '' : 's'} from Tally`),
                      onError: (err) => toast(err.message, 'err'),
                    }),
                })
              }
            >
              Import all from Tally
            </Button>
          </Inline>
        </Callout>
      )}
      <FilterBar active={activeFilters} onReset={reset}>
        <SearchBar value={q} onChange={setQ} placeholder="Search business or GST no." width={242} />
        <Select
          value={type}
          onChange={setType}
          placeholder="All categories"
          width={180}
          options={[
            { value: 'direct', label: 'Direct parties' },
            { value: 'agent', label: 'Agent customers' },
          ]}
        />
        <MultiSelect
          value={agentIds}
          onChange={setAgentIds}
          placeholder="All agents"
          label="Agent"
          width={168}
          options={(agents.data?.items ?? []).map((agent) => ({ value: agent.id, label: agent.name }))}
        />
        <Select
          value={group}
          onChange={setGroup}
          placeholder="All Tally groups"
          width={172}
          options={(options.data?.tallyLedgerGroups ?? []).map((name) => ({ value: name, label: name }))}
        />
        <Select
          value={customerId}
          onChange={setCustomerId}
          placeholder="All customers"
          width={180}
          options={(options.data?.items ?? []).map((c) => ({ value: c.id, label: c.business }))}
        />
        <Select
          value={status}
          onChange={setStatus}
          placeholder="Any status"
          width={152}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
        />
        <Spacer />
        <Button variant="outline" icon="Download" onClick={exportList}>
          Export list
        </Button>
      </FilterBar>
      <LoadState query={customers} loading={<SkeletonTable rows={8} cols={7} />}>
        {(page) => (
          <DataTable
            minWidth={900}
            columns={columns}
            rows={page.items}
            rowKey={(c) => c.id}
            onRowClick={(c) => select(c.id)}
            empty={
              <EmptyState
                icon="Users"
                title="No customers match"
                body="Try a different search or clear the filters."
                action={
                  <Button variant="outline" size="sm" onClick={reset}>
                    Clear filters
                  </Button>
                }
              />
            }
          />
        )}
      </LoadState>
      {open && (
        <CustomerDrawer
          customer={open}
          editable={editable}
          onClose={() => select(null)}
          actions={{
            onReset: () => askReset(open),
            onTransfer: () => setDialog('transfer'),
            onToggle: () => askToggle(open),
          }}
        />
      )}
      {dialog === 'transfer' && selected.data && <TransferDialog customer={selected.data} onClose={() => setDialog(null)} />}
      {issued && <CredentialsDialog title={issued.title} loginId={issued.loginId} password={issued.password} onClose={() => setIssued(null)} />}
    </Stack>
  );
}
