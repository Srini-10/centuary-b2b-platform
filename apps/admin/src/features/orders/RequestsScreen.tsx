'use client';

import type { OrderRow } from '@cz/contracts';
import { fmtDate, INR, INRc } from '@cz/domain';
import {
  Badge,
  Button,
  type DataColumn,
  DataTable,
  EmptyState,
  Figure,
  FilterBar,
  Grid,
  Icon,
  Inline,
  KpiCard,
  MultiSelect,
  RowActions,
  SearchBar,
  SectionTitle,
  Stack,
  StatusChip,
  Text,
  useConfirm,
  useToast,
  SkeletonTable,
} from '@cz/ui';
import { useRouter } from 'next/navigation';
import { useListState } from '@/lib/list-state';
import { useSession } from '@/lib/session-context';
import { useDebounced } from '@/lib/use-debounced';
import { useAgentOptions } from '../agents/queries';
import { LoadState } from '../shell/LoadState';
import { useOrders, useOrderCommand, usePendingSummary } from './queries';

const renderRequestNoCell = (o: OrderRow) => <Text weight="bold">{o.requestNo}</Text>;
const renderRaisedCell = (o: OrderRow) => fmtDate(o.placedAt);
const renderPartyCell = (o: OrderRow) => o.business;
const renderAgentCell = (o: OrderRow) => o.agentName ?? <Badge tone="info">Direct</Badge>;
const renderPlacedByCell = (o: OrderRow) => (
  <Text size={11.5} tone="mid">
    {o.placedBy}
  </Text>
);
const renderItemsCell = (o: OrderRow) => o.itemCount;
const renderValueCell = (o: OrderRow) => <Figure weight="semi">{INR(o.value)}</Figure>;
const renderStatusCell = (o: OrderRow) => <StatusChip state={o.status} />;
const renderChevronCell = () => <Icon name="ChevronRight" size={15} tone="faint" />;

// Both tables read the same columns; only their last cell differs.
const requestColumns: DataColumn<OrderRow>[] = [
  { header: 'Request no.', cell: renderRequestNoCell },
  { header: 'Raised', cell: renderRaisedCell },
  { header: 'Party', cell: renderPartyCell },
  { header: 'Agent', cell: renderAgentCell },
  { header: 'Placed by', cell: renderPlacedByCell },
  { header: 'Items', right: true, cell: renderItemsCell },
  { header: 'Value', right: true, cell: renderValueCell },
  { header: 'Status', cell: renderStatusCell },
];

interface ReRequestActionProps {
  order: OrderRow;
}

// A rejected request is put back into the queue as it stands; its row's own version guards against a decision made elsewhere.
function ReRequestAction({ order }: Readonly<ReRequestActionProps>) {
  const toast = useToast();
  const confirm = useConfirm();
  const command = useOrderCommand(order.id);
  return (
    <RowActions>
      <Button
        size="sm"
        variant="outline"
        icon="RotateCcw"
        busy={command.isPending}
        onClick={() =>
          confirm({
            title: 'Re-request this order?',
            confirmLabel: 'Re-request',
            body: `${order.requestNo} for ${order.business} goes back to awaiting approval with all its lines.`,
            onConfirm: () =>
              command.mutate(
                { action: 're-request', body: { version: order.version } },
                {
                  onSuccess: () => toast(`${order.requestNo} re-requested — awaiting approval`),
                  onError: (error) => toast(error.message, 'err'),
                },
              ),
          })
        }
      >
        Re-request
      </Button>
    </RowActions>
  );
}

// Requests waiting on a decision, and below them the rejected ones the office can send back through approval.
function buildRequestColumns(): DataColumn<OrderRow>[] {
  return [...requestColumns, { header: '', cell: renderChevronCell }];
}

function buildRejectedColumns(canApprove: boolean): DataColumn<OrderRow>[] {
  return [
    ...requestColumns,
    { header: '', cell: (o) => (canApprove ? <ReRequestAction order={o} /> : renderChevronCell()) },
  ];
}

export function RequestsScreen() {
  const router = useRouter();
  const { can, roleLabel } = useSession();
  const [q, setQ] = useListState('requests.q', '');
  const [agentIds, setAgentIds] = useListState<string[]>('requests.agents', []);
  const search = useDebounced(q);
  const filters = { q: search || undefined, agentIds: agentIds.join(',') || undefined };
  const requests = useOrders({ stage: 'requests', ...filters });
  const rejected = useOrders({ stage: 'rejected', ...filters });
  const summary = usePendingSummary();
  const agents = useAgentOptions();
  const activeFilters = (q ? 1 : 0) + (agentIds.length ? 1 : 0);
  const open = (o: OrderRow) => router.push(`/orders/${o.id}?from=requests`);

  const columns = buildRequestColumns();
  const rejectedColumns = buildRejectedColumns(can('approve'));

  return (
    <Stack gap={12}>
      <Grid min={190} stretch>
        <KpiCard icon="Inbox" label="Awaiting approval" value={summary.data ? summary.data.count : '—'} sub="Requests to decide" />
        <KpiCard
          icon="IndianRupee"
          label="Request value"
          value={summary.data ? INRc(summary.data.value) : '—'}
          sub="If all approved"
        />
      </Grid>
      <FilterBar
        active={activeFilters}
        onReset={() => {
          setQ('');
          setAgentIds([]);
        }}
      >
        <SearchBar value={q} onChange={setQ} placeholder="Search request or party" width={235} />
        <MultiSelect
          value={agentIds}
          onChange={setAgentIds}
          placeholder="All agents"
          label="Agent"
          width={168}
          options={(agents.data?.items ?? []).map((agent) => ({ value: agent.id, label: agent.name }))}
        />
      </FilterBar>
      <LoadState query={requests} loading={<SkeletonTable rows={6} cols={6} />}>
        {(page) => (
          <DataTable
            minWidth={980}
            columns={columns}
            rows={page.items}
            rowKey={(o) => o.id}
            onRowClick={open}
            empty={
              <EmptyState
                icon="Inbox"
                title="No open requests"
                body={
                  activeFilters
                    ? 'No requests match these filters.'
                    : 'Requests from parties, agents and salespersons land here for approval.'
                }
              />
            }
          />
        )}
      </LoadState>
      <LoadState query={rejected} loading={<SkeletonTable rows={4} cols={5} />}>
        {(page) => (
          <Stack gap={9}>
            <SectionTitle
              right={
                page.total ? (
                  <Badge tone="err">{`${page.total} rejected`}</Badge>
                ) : (
                  <Text size={11.5} tone="soft">
                    Nothing rejected
                  </Text>
                )
              }
            >
              Rejected requests
            </SectionTitle>
            <Text size={11.5} tone="soft" block>
              Turned-down requests stay here. Re-requesting one sends it back to the list above with all its lines, ready to
              approve; open a row for the reason it was rejected.
            </Text>
            <DataTable
              minWidth={980}
              columns={rejectedColumns}
              rows={page.items}
              rowKey={(o) => o.id}
              onRowClick={open}
              empty={
                <EmptyState
                  icon="CheckCircle2"
                  title="No rejected requests"
                  body={
                    activeFilters
                      ? 'No rejected request matches these filters.'
                      : 'Requests the office rejects are set aside here, where they can be re-requested.'
                  }
                />
              }
            />
          </Stack>
        )}
      </LoadState>
      {!can('approve') && (
        <Inline gap={6}>
          <Icon name="Lock" size={13} tone="soft" />
          <Text size={11.5} tone="soft">
            The {roleLabel} role can raise and track requests, but only an admin approves them.
          </Text>
        </Inline>
      )}
    </Stack>
  );
}
