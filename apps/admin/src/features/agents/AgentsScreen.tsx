'use client';

import type { Agent, Credentials } from '@cz/contracts';
import { INRc } from '@cz/domain';
import {
  Avatar,
  Badge,
  Button,
  CredentialsDialog,
  type DataColumn,
  DataTable,
  DateRange,
  EmptyState,
  Figure,
  FilterBar,
  IconButton,
  MultiSelect,
  RowActions,
  SearchBar,
  Select,
  Stack,
  TableTitle,
  Text,
  useConfirm,
  useToast,
  SkeletonTable,
} from '@cz/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useListState } from '@/lib/list-state';
import { useDebounced } from '@/lib/use-debounced';
import { LoadState } from '../shell/LoadState';
import { useAgentOptions, useAgents, useResetAgentPassword, useSetAgentActive } from './queries';

type Issued = Credentials & { title: string };

const renderAgentNameCell = (a: Agent) => {
  const groupSuffix = a.tallyLedgerGroup ? ` · ${a.tallyLedgerGroup}` : '';
  return <TableTitle leading={<Avatar name={a.name} />} title={a.name} sub={`${a.agency || '—'} · ${a.loginId}${groupSuffix}`} />;
};
const renderTerritoryCell = (a: Agent) => a.territory;
const renderMobileCell = (a: Agent) => a.mobile;
const renderGstPanCell = (a: Agent) => (
  <Text size={11.5} mono>
    {a.gstPan || '—'}
  </Text>
);
const renderCustomersCell = (a: Agent) => a.customerCount;
const renderMtdSalesCell = (a: Agent) => <Figure weight="semi">{INRc(a.mtdSales)}</Figure>;
const renderYtdSalesCell = (a: Agent) => <Figure weight="bold">{INRc(a.ytdSales)}</Figure>;
const renderStatusCell = (a: Agent) => (
  <Badge tone={a.status === 'active' ? 'ok' : 'mute'}>{a.status === 'active' ? 'Active' : 'Inactive'}</Badge>
);

interface AgentRowActionsProps {
  agent: Agent;
  onReset: () => void;
  onToggle: () => void;
}
function AgentRowActions({ agent: a, onReset, onToggle }: Readonly<AgentRowActionsProps>) {
  return (
    <RowActions>
      <IconButton name="KeyRound" title="Reset password" onClick={onReset} />
      <IconButton
        name={a.status === 'active' ? 'Ban' : 'CheckCircle2'}
        tone={a.status === 'active' ? 'danger' : undefined}
        title={a.status === 'active' ? 'Deactivate' : 'Activate'}
        onClick={onToggle}
      />
    </RowActions>
  );
}

function buildAgentColumns(onReset: (a: Agent) => void, onToggle: (a: Agent) => void): DataColumn<Agent>[] {
  return [
    { header: 'Agent', cell: renderAgentNameCell },
    { header: 'Territory', cell: renderTerritoryCell },
    { header: 'Mobile', cell: renderMobileCell },
    { header: 'GST / PAN', cell: renderGstPanCell },
    { header: 'Customers', right: true, cell: renderCustomersCell },
    { header: 'MTD sales', right: true, cell: renderMtdSalesCell },
    { header: 'YTD sales', right: true, cell: renderYtdSalesCell },
    { header: 'Status', cell: renderStatusCell },
    {
      header: '',
      cell: (a) => <AgentRowActions agent={a} onReset={() => onReset(a)} onToggle={() => onToggle(a)} />,
    },
  ];
}

export function AgentsScreen() {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useListState('agents.q', '');
  const [ids, setIds] = useListState<string[]>('agents.ids', []);
  const [territory, setTerritory] = useListState('agents.territory', '');
  const [group, setGroup] = useListState('agents.group', '');
  const [creditorGroup, setCreditorGroup] = useListState('agents.creditorGroup', '');
  const [status, setStatus] = useListState('agents.status', '');
  const [from, setFrom] = useListState('agents.from', '');
  const [to, setTo] = useListState('agents.to', '');
  const [issued, setIssued] = useState<Issued | null>(null);
  const search = useDebounced(q);
  const agents = useAgents({
    q: search || undefined,
    ids: ids.join(',') || undefined,
    territory: territory || undefined,
    tallyLedgerGroup: group || undefined,
    sundryCreditorGroup: creditorGroup || undefined,
    status: (status || undefined) as Agent['status'] | undefined,
    joinedFrom: from || undefined,
    joinedTo: to || undefined,
  });
  const options = useAgentOptions();
  const resetPassword = useResetAgentPassword();
  const setActive = useSetAgentActive();
  const activeFilters =
    (q ? 1 : 0) +
    (ids.length ? 1 : 0) +
    (territory ? 1 : 0) +
    (group ? 1 : 0) +
    (creditorGroup ? 1 : 0) +
    (status ? 1 : 0) +
    (from || to ? 1 : 0);

  const reset = () => {
    setQ('');
    setIds([]);
    setTerritory('');
    setGroup('');
    setCreditorGroup('');
    setStatus('');
    setFrom('');
    setTo('');
  };

  const askReset = (agent: Agent) =>
    confirm({
      title: 'Reset agent password?',
      confirmLabel: 'Reset password',
      body: `${agent.name} will need the new temporary password to sign in.`,
      onConfirm: () => resetPassword.mutate(agent.id, { onSuccess: (credentials) => setIssued({ title: 'Password reset', ...credentials }), onError: (error) => toast(error.message, 'err') }),
    });

  const askToggle = (agent: Agent) => {
    const active = agent.status === 'active';
    confirm({
      title: active ? 'Deactivate agent?' : 'Activate agent?',
      danger: active,
      confirmLabel: active ? 'Deactivate' : 'Activate',
      body: active ? `${agent.name} will lose access to the agent app. Their customers stay assigned.` : `${agent.name} will regain access to the agent app.`,
      onConfirm: () => setActive.mutate({ id: agent.id, active: !active }, { onSuccess: () => toast(active ? 'Agent deactivated' : 'Agent activated'), onError: (error) => toast(error.message, 'err') }),
    });
  };

  const columns = buildAgentColumns(askReset, askToggle);

  return (
    <Stack gap={12}>
      <FilterBar active={activeFilters} onReset={reset}>
        <SearchBar value={q} onChange={setQ} placeholder="Search agent or agency" width={228} />
        <MultiSelect
          value={ids}
          onChange={setIds}
          placeholder="All agents"
          label="Agent"
          width={160}
          options={(options.data?.items ?? []).map((agent) => ({ value: agent.id, label: agent.name }))}
        />
        <Select value={territory} onChange={setTerritory} placeholder="All territories" width={172} options={(options.data?.territories ?? []).map((t) => ({ value: t, label: t }))} />
        <Select
          value={group}
          onChange={setGroup}
          placeholder="All Tally groups"
          width={172}
          options={(options.data?.tallyLedgerGroups ?? []).map((name) => ({ value: name, label: name }))}
        />
        <Select
          value={creditorGroup}
          onChange={setCreditorGroup}
          placeholder="All Sundry Creditor groups"
          width={220}
          options={(options.data?.sundryCreditorGroups ?? []).map((name) => ({ value: name, label: name }))}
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
        <DateRange
          from={from}
          to={to}
          onChange={(start, end) => {
            setFrom(start);
            setTo(end);
          }}
          compact
        />
      </FilterBar>
      <LoadState query={agents} loading={<SkeletonTable rows={6} cols={6} />}>
        {(page) => (
          <DataTable
            minWidth={900}
            columns={columns}
            rows={page.items}
            rowKey={(a) => a.id}
            onRowClick={(a) => router.push(`/agents/${a.id}`)}
            empty={
              <EmptyState
                icon="UserCog"
                title="No agents match"
                body={activeFilters ? 'Try a different search, territory or date range.' : 'No agents found.'}
                action={
                  activeFilters ? (
                    <Button variant="outline" size="sm" onClick={reset}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        )}
      </LoadState>
      {issued && <CredentialsDialog title={issued.title} loginId={issued.loginId} password={issued.password} onClose={() => setIssued(null)} />}
    </Stack>
  );
}
