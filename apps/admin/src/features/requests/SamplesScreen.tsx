'use client';

import type { SampleRequest } from '@cz/contracts';
import { fmtDate, SAMPLE_STATUSES, type SampleStatus } from '@cz/domain';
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
import { useSampleStatus, useSamples } from './queries';
import { DispatchDialog } from './DispatchDialog';
import { RemarksDialog } from './RemarksDialog';

// Each request moves one step on; only a waiting request can be turned down.
const NEXT: Partial<Record<SampleStatus, SampleStatus>> = { Requested: 'Approved', Approved: 'Dispatched', Dispatched: 'Closed' };

const renderSampleRefCell = (s: SampleRequest) => <Text weight="bold">{s.ref}</Text>;
const renderRaisedCell = (s: SampleRequest) => (
  <Stack gap={0}>
    <span>{fmtDate(s.createdAt)}</span>
    <Text size={10.5} tone="soft">
      {s.raisedBy}
    </Text>
  </Stack>
);
const renderRequestedForCell = (s: SampleRequest) => (
  <Stack gap={2}>
    <div>{s.forSelf ? <Badge tone="brand">{`Self · ${s.agentName}`}</Badge> : <span>{s.business}</span>}</div>
    {(s.city || s.mobile || s.contact) && (
      <Text size={10.5} tone="soft">
        {[s.city, s.contact, s.mobile].filter(Boolean).join(' · ')}
      </Text>
    )}
  </Stack>
);
const renderAgentCell = (s: SampleRequest) => s.agentName ?? <Badge tone="info">Direct</Badge>;
const renderFabricsCell = (s: SampleRequest) => (
  <Inline gap={4}>
    {s.products.map((p) => (
      <Badge key={p.id} tone="mute">
        {p.name}
      </Badge>
    ))}
  </Inline>
);
const renderStatusCell = (s: SampleRequest) => <StatusChip state={s.status} kind="sample" />;

interface SampleRemarksCellProps {
  notes: string;
  onOpen: () => void;
}
function SampleRemarksCell({ notes, onOpen }: Readonly<SampleRemarksCellProps>) {
  return <NoteButton text={notes} onOpen={onOpen} />;
}

interface SampleActionButtonsProps {
  sample: SampleRequest;
  onDispatch: () => void;
  onMove: (next: SampleStatus, message: string) => void;
  onReject: () => void;
}
function SampleActionButtons({ sample: s, onDispatch, onMove, onReject }: Readonly<SampleActionButtonsProps>) {
  const next = NEXT[s.status];
  return (
    <Inline gap={6} justify="end" nowrap>
      {(s.address || s.contact) && (
        <Button size="sm" variant="ghost" icon="MapPin" title="View courier delivery address" onClick={onDispatch}>
          Address
        </Button>
      )}
      {next === 'Dispatched' && (
        <Button size="sm" variant="outline" icon="Truck" onClick={onDispatch}>
          Mark dispatched
        </Button>
      )}
      {next && next !== 'Dispatched' && (
        <Button size="sm" variant="outline" onClick={() => onMove(next, `Sample marked ${next.toLowerCase()}`)}>
          {`Mark ${next.toLowerCase()}`}
        </Button>
      )}
      {s.status === 'Requested' && (
        <Button size="sm" variant="dangerGhost" onClick={onReject}>
          Reject
        </Button>
      )}
    </Inline>
  );
}

function buildSampleColumns(
  onRemarks: (s: SampleRequest) => void,
  onDispatch: (s: SampleRequest) => void,
  onMove: (s: SampleRequest, next: SampleStatus, message: string) => void,
  onReject: (s: SampleRequest) => void,
): DataColumn<SampleRequest>[] {
  return [
    { header: 'Sample no.', cell: renderSampleRefCell },
    { header: 'Raised', cell: renderRaisedCell },
    { header: 'Requested for', cell: renderRequestedForCell },
    { header: 'Agent', cell: renderAgentCell },
    { header: 'Fabrics', cell: renderFabricsCell },
    { header: 'Remarks', cell: (s) => <SampleRemarksCell notes={s.notes} onOpen={() => onRemarks(s)} /> },
    { header: 'Status', cell: renderStatusCell },
    {
      header: '',
      cell: (s) => (
        <SampleActionButtons
          sample={s}
          onDispatch={() => onDispatch(s)}
          onMove={(next, message) => onMove(s, next, message)}
          onReject={() => onReject(s)}
        />
      ),
    },
  ];
}

export function SamplesScreen() {
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useListState('samples.q', '');
  const [agentId, setAgentId] = useListState('samples.agent', '');
  const [status, setStatus] = useListState('samples.status', '');
  const [remarks, setRemarks] = useState<SampleRequest | null>(null);
  const [dispatching, setDispatching] = useState<SampleRequest | null>(null);
  const search = useDebounced(q);
  const samples = useSamples({ q: search || undefined, agentId: agentId || undefined, status: (status || undefined) as SampleStatus | undefined });
  const agents = useAgentOptions();
  const step = useSampleStatus();
  const activeFilters = (q ? 1 : 0) + (status ? 1 : 0) + (agentId ? 1 : 0);
  const reset = () => {
    setQ('');
    setStatus('');
    setAgentId('');
  };
  const who = (s: SampleRequest) => (s.forSelf ? (s.agentName ?? '') : (s.business ?? ''));
  const move = (s: SampleRequest, next: SampleStatus, message: string) =>
    step.mutate({ id: s.id, status: next }, { onSuccess: () => toast(message), onError: (error) => toast(error.message, 'err') });

  const columns = buildSampleColumns(
    setRemarks,
    setDispatching,
    move,
    (s) =>
      confirm({
        title: 'Reject sample request?',
        danger: true,
        confirmLabel: 'Reject',
        body: `${s.ref} for ${who(s)} will be rejected.`,
        onConfirm: () => move(s, 'Rejected', 'Sample request rejected'),
      }),
  );

  return (
    <Stack gap={12}>
      <Grid min={190} stretch>
        <KpiCard icon="FlaskConical" label="Open requests" value={samples.data?.open ?? 0} sub="Awaiting approval" />
        <KpiCard icon="Truck" label="Sent this quarter" value={samples.data?.sentThisQuarter ?? 0} sub="Swatches dispatched" />
        <KpiCard icon="Layers" label="Qualities requested" value={samples.data?.qualitiesRequested ?? 0} sub="Across all requests" />
      </Grid>
      <FilterBar active={activeFilters} onReset={reset}>
        <SearchBar value={q} onChange={setQ} placeholder="Search sample, party or fabric" width={235} />
        <Select
          value={agentId}
          onChange={setAgentId}
          placeholder="All agents"
          width={168}
          options={(agents.data?.items ?? []).map((agent) => ({ value: agent.id, label: agent.name }))}
        />
        <Select value={status} onChange={setStatus} placeholder="Any status" width={168} options={SAMPLE_STATUSES} />
      </FilterBar>
      <LoadState query={samples} loading={<SkeletonTable rows={6} cols={6} />}>
        {(page) => (
          <DataTable
            minWidth={1000}
            columns={columns}
            rows={page.items}
            rowKey={(s) => s.id}
            empty={
              <EmptyState
                icon="FlaskConical"
                title="No sample requests"
                body={activeFilters ? 'No samples match these filters.' : 'Requests raised by agents and customers land here.'}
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
      {remarks && <RemarksDialog request={remarks} onClose={() => setRemarks(null)} />}
      {dispatching && (
        <DispatchDialog
          sample={dispatching}
          loading={step.isPending}
          onClose={() => setDispatching(null)}
          onConfirm={() => {
            if (dispatching.status === 'Approved') {
              move(dispatching, 'Dispatched', `Sample ${dispatching.ref} marked dispatched`);
            }
            setDispatching(null);
          }}
        />
      )}
    </Stack>
  );
}
