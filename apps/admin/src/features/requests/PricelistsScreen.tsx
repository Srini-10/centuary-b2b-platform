'use client';

import type { PricelistRequest } from '@cz/contracts';
import { fmtDate, PRICELIST_STATUSES, type PricelistStatus } from '@cz/domain';
import {
  Badge,
  Button,
  type DataColumn,
  DataTable,
  EmptyState,
  FilterBar,
  Grid,
  Inline,
  KpiCard,
  NoteButton,
  SearchBar,
  Select,
  Spacer,
  Stack,
  StatusChip,
  Text,
  useConfirm,
  useToast,
  SkeletonTable,
} from '@cz/ui';
import { useState } from 'react';
import { useListState } from '@/lib/list-state';
import { useDebounced } from '@/lib/use-debounced';
import { useAgentOptions } from '../agents/queries';
import { LoadState } from '../shell/LoadState';
import { usePricelistStatus, usePricelists } from './queries';
import { RemarksDialog } from './RemarksDialog';

const categoryNames = (p: PricelistRequest) => (p.categories.length ? p.categories.map((c) => c.name) : ['All categories']);

// Rate-card requests from parties and agents; marking one sent keeps the card as sent for the requester to open.
const renderRequestRefCell = (p: PricelistRequest) => <Text weight="bold">{p.ref}</Text>;
const renderRaisedCell = (p: PricelistRequest) => (
  <Stack gap={0}>
    <span>{fmtDate(p.createdAt)}</span>
    <Text size={10.5} tone="soft">
      {p.raisedBy}
    </Text>
  </Stack>
);
const renderRequestedForCell = (p: PricelistRequest) =>
  p.forSelf ? <Badge tone="brand">{`Self · ${p.agentName}`}</Badge> : p.business;
const renderAgentCell = (p: PricelistRequest) => p.agentName ?? <Badge tone="info">Direct</Badge>;
const renderCategoriesCell = (p: PricelistRequest) => (
  <Inline gap={4}>
    {categoryNames(p).map((name) => (
      <Badge key={name} tone="mute">
        {name}
      </Badge>
    ))}
  </Inline>
);
const renderStatusCell = (p: PricelistRequest) => <StatusChip state={p.status} kind="pricelist" />;

interface RemarksCellProps {
  notes: string;
  onOpen: () => void;
}
function RemarksCell({ notes, onOpen }: Readonly<RemarksCellProps>) {
  return <NoteButton text={notes} onOpen={onOpen} />;
}

interface ActionButtonsProps {
  request: PricelistRequest;
  onPrint: () => void;
  onSend: () => void;
  onClose: () => void;
  onReject: () => void;
}
function ActionButtons({ request: p, onPrint, onSend, onClose, onReject }: Readonly<ActionButtonsProps>) {
  const whoName = p.forSelf ? (p.agentName ?? '') : (p.business ?? '');
  return (
    <Inline gap={6} justify="end" nowrap>
      {p.status === 'Requested' && (
        <Button size="sm" variant="outline" icon="Printer" onClick={onPrint}>
          {`Print for ${whoName.split(' ')[0]}`}
        </Button>
      )}
      {p.status === 'Requested' && (
        <Button size="sm" icon="Send" onClick={onSend}>
          Mark sent
        </Button>
      )}
      {p.status === 'Sent' && (
        <Button size="sm" variant="outline" onClick={onClose}>
          Close
        </Button>
      )}
      {p.status === 'Requested' && (
        <Button size="sm" variant="dangerGhost" onClick={onReject}>
          Reject
        </Button>
      )}
    </Inline>
  );
}

function buildPricelistColumns(
  onRemarks: (p: PricelistRequest) => void,
  onPrint: (categories?: string) => void,
  onMove: (p: PricelistRequest, next: PricelistStatus, message: string) => void,
  onReject: (p: PricelistRequest) => void,
): DataColumn<PricelistRequest>[] {
  return [
    { header: 'Request no.', cell: renderRequestRefCell },
    { header: 'Raised', cell: renderRaisedCell },
    { header: 'Requested for', cell: renderRequestedForCell },
    { header: 'Agent', cell: renderAgentCell },
    { header: 'Categories', cell: renderCategoriesCell },
    { header: 'Remarks', cell: (p) => <RemarksCell notes={p.notes} onOpen={() => onRemarks(p)} /> },
    { header: 'Status', cell: renderStatusCell },
    {
      header: '',
      cell: (p) => (
        <ActionButtons
          request={p}
          onPrint={() => onPrint(p.categories.map((c) => c.id).join(','))}
          onSend={() => onMove(p, 'Sent', `Pricelist marked sent to ${p.forSelf ? (p.agentName ?? '') : (p.business ?? '')}`)}
          onClose={() => onMove(p, 'Closed', 'Request closed')}
          onReject={() => onReject(p)}
        />
      ),
    },
  ];
}

export function PricelistsScreen() {
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useListState('pricelists.q', '');
  const [agentId, setAgentId] = useListState('pricelists.agent', '');
  const [status, setStatus] = useListState('pricelists.status', '');
  const [remarks, setRemarks] = useState<PricelistRequest | null>(null);
  const search = useDebounced(q);
  const lists = usePricelists({ q: search || undefined, agentId: agentId || undefined, status: (status || undefined) as PricelistStatus | undefined });
  const agents = useAgentOptions();
  const step = usePricelistStatus();
  const activeFilters = (q ? 1 : 0) + (status ? 1 : 0) + (agentId ? 1 : 0);
  const reset = () => {
    setQ('');
    setStatus('');
    setAgentId('');
  };
  const who = (p: PricelistRequest) => (p.forSelf ? (p.agentName ?? '') : (p.business ?? ''));
  const move = (p: PricelistRequest, next: PricelistStatus, message: string) =>
    step.mutate({ id: p.id, status: next }, { onSuccess: () => toast(message), onError: (error) => toast(error.message, 'err') });
  const print = (categories?: string) => {
    const qs = categories ? `?categories=${categories}` : '';
    window.open(`/print/pricelist/current${qs}`, '_blank');
  };

  const columns = buildPricelistColumns(
    setRemarks,
    print,
    move,
    (p) =>
      confirm({
        title: 'Reject pricelist request?',
        danger: true,
        confirmLabel: 'Reject',
        body: `${p.ref} for ${who(p)} will be rejected.`,
        onConfirm: () => move(p, 'Rejected', 'Pricelist request rejected'),
      }),
  );

  return (
    <Stack gap={12}>
      <Grid min={190} stretch>
        <KpiCard icon="FileSpreadsheet" label="Open requests" value={lists.data?.open ?? 0} sub="Awaiting the rate card" />
        <KpiCard icon="Send" label="Sent this quarter" value={lists.data?.sentThisQuarter ?? 0} sub="Pricelists shared" />
        <KpiCard icon="Package" label="Qualities priced" value={lists.data?.qualitiesPriced ?? 0} sub="Active in the catalogue" />
      </Grid>
      <FilterBar active={activeFilters} onReset={reset}>
        <SearchBar value={q} onChange={setQ} placeholder="Search request, party or category" width={250} />
        <Select
          value={agentId}
          onChange={setAgentId}
          placeholder="All agents"
          width={168}
          options={(agents.data?.items ?? []).map((agent) => ({ value: agent.id, label: agent.name }))}
        />
        <Select value={status} onChange={setStatus} placeholder="Any status" width={168} options={PRICELIST_STATUSES} />
        <Spacer />
        <Button variant="outline" icon="Printer" onClick={() => print()}>
          Print current pricelist
        </Button>
      </FilterBar>
      <LoadState query={lists} loading={<SkeletonTable rows={6} cols={6} />}>
        {(page) => (
          <DataTable
            minWidth={980}
            columns={columns}
            rows={page.items}
            rowKey={(p) => p.id}
            empty={
              <EmptyState
                icon="FileSpreadsheet"
                title="No pricelist requests"
                body={activeFilters ? 'No requests match these filters.' : 'Requests raised by parties and agents land here.'}
                action={
                  activeFilters ? (
                    <Button size="sm" variant="outline" onClick={reset}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        )}
      </LoadState>
      {remarks && <RemarksDialog request={remarks} categories={categoryNames(remarks).join(', ')} onClose={() => setRemarks(null)} />}
    </Stack>
  );
}
