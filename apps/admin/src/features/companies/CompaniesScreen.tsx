'use client';

import type { Company } from '@cz/contracts';
import { fmtDT } from '@cz/domain';
import { Badge, type DataColumn, DataTable, IconButton, Inline, RowActions, SkeletonTable, Stack, TableTitle, Text, Toggle, useConfirm, useToast } from '@cz/ui';
import { useState } from 'react';
import { LoadState } from '../shell/LoadState';
import { CompanyDrawer } from './CompanyDrawer';
import { inputOf, useCompanies, useReReadHistory, useUpdateCompany } from './queries';

const renderTallyCompanyCell = (c: Company) => (
  <TableTitle title={c.tallyName} sub={c.letterhead.name || c.snapshot.mailingName || '—'} />
);
const renderGstinCell = (c: Company) => c.letterhead.gstin || c.snapshot.gstin || <Text tone="faint">—</Text>;
const renderStateCell = (c: Company) => c.snapshot.state || <Text tone="faint">—</Text>;
const renderInTallyCell = (c: Company) => (
  <Inline gap={6}>
    <Badge tone={c.loaded ? 'ok' : 'mute'}>{c.loaded ? 'Loaded' : 'Not loaded'}</Badge>
    {c.isDefault && <Badge tone="info">Default</Badge>}
  </Inline>
);
const renderLastSyncCell = (c: Company) => (c.lastSyncAt ? fmtDT(c.lastSyncAt) : <Text tone="faint">Never</Text>);

function renderPendingPushCell(c: Company) {
  if (!c.pendingPush) {
    return <Text tone="faint">None</Text>;
  }
  const pluralSuffix = c.pendingPush === 1 ? '' : 's';
  return `${c.pendingPush} change${pluralSuffix}`;
}

interface CompanyActionsProps {
  company: Company;
  disabled: boolean;
  onEdit: () => void;
  onToggle: (on: boolean) => void;
  onReRead: () => void;
}
function CompanyActions({ company: c, disabled, onEdit, onToggle, onReRead }: Readonly<CompanyActionsProps>) {
  return (
    <RowActions>
      <IconButton name="Pencil" title="Edit company" onClick={onEdit} />
      {c.enabled && <IconButton name="RefreshCw" title="Read the whole book again" onClick={onReRead} />}
      <Toggle
        on={c.enabled}
        disabled={disabled}
        label={c.enabled ? `Switch off ${c.tallyName}` : `Switch on ${c.tallyName}`}
        onChange={onToggle}
      />
    </RowActions>
  );
}

// New in production (A11): the companies loaded in TallyPrime; the office switches on those the platform works with.
function buildCompanyColumns(
  updating: boolean,
  onEdit: (id: string) => void,
  onToggle: (c: Company, on: boolean) => void,
  onReRead: (c: Company) => void,
): DataColumn<Company>[] {
  return [
    { header: 'Tally company', cell: renderTallyCompanyCell },
    { header: 'GSTIN', cell: renderGstinCell },
    { header: 'State', cell: renderStateCell },
    { header: 'In Tally', cell: renderInTallyCell },
    { header: 'Last sync', cell: renderLastSyncCell },
    { header: 'Waiting for Tally', cell: renderPendingPushCell },
    {
      header: '',
      cell: (c) => (
        <CompanyActions
          company={c}
          disabled={c.isDefault || updating}
          onEdit={() => onEdit(c.id)}
          onToggle={(on) => onToggle(c, on)}
          onReRead={() => onReRead(c)}
        />
      ),
    },
  ];
}

export function CompaniesScreen() {
  const toast = useToast();
  const confirm = useConfirm();
  const companies = useCompanies();
  const update = useUpdateCompany();
  const reread = useReReadHistory();
  // Held by id and read from the live list, so a sync that reads Tally's ledgers while the drawer is open fills its pickers.
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = companies.data?.items.find((c) => c.id === editingId) ?? null;

  // Switching a company on needs its letterhead name, so a blank one opens the drawer instead.
  const toggle = (company: Company, on: boolean) => {
    if (on && !company.letterhead.name && !company.snapshot.mailingName && !company.snapshot.formalName) return setEditingId(company.id);
    update.mutate(
      { id: company.id, input: inputOf(company, { enabled: on, letterhead: { ...company.letterhead, name: company.letterhead.name || company.snapshot.mailingName || company.snapshot.formalName } }) },
      { onSuccess: () => toast(on ? `${company.tallyName} switched on` : `${company.tallyName} switched off`), onError: (failure) => toast(failure.message, 'err') },
    );
  };

  // Reads the company's whole Tally book again, from its first day; the connector only reads, nothing is written into Tally.
  const reReadHistory = (company: Company) =>
    confirm({
      title: 'Read the whole book again?',
      confirmLabel: 'Read history',
      body: `${company.tallyName}'s invoices, payments and parties will be read again from its first day in Tally. Nothing is written into Tally.`,
      onConfirm: () =>
        reread.mutate(company.id, {
          onSuccess: () => toast(`${company.tallyName} will be read from its first day on the next sync`),
          onError: (failure) => toast(failure.message, 'err'),
        }),
    });

  const columns = buildCompanyColumns(update.isPending, setEditingId, toggle, reReadHistory);

  return (
    <Stack gap={12}>
      <Text size={12.5} tone="soft">
        Companies appear here once the Tally connector finds them loaded in TallyPrime. Switch on those the platform works with; each keeps its own catalogue, orders, invoices and letterhead.
      </Text>
      <LoadState query={companies} loading={<SkeletonTable rows={6} cols={6} />}>{(list) => <DataTable minWidth={900} columns={columns} rows={list.items} rowKey={(c) => c.id} />}</LoadState>
      {editing && <CompanyDrawer key={editing.id} company={editing} onClose={() => setEditingId(null)} />}
    </Stack>
  );
}
