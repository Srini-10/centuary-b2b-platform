'use client';

import type { OrderRow } from '@cz/contracts';
import { fmtDate, INR, isPartiallyPackedMetres, ORDER_BRANCHES, ORDER_FLOW, type OrderStatus, packingProgressLabel } from '@cz/domain';
import {
  Badge,
  Button,
  type DataColumn,
  DataTable,
  DateRange,
  EmptyState,
  Figure,
  FilterBar,
  Icon,
  Inline,
  MultiSelect,
  SearchBar,
  Select,
  SkeletonTable,
  Stack,
  StatusChip,
  TagBadge,
  Text,
} from '@cz/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useListState } from '@/lib/list-state';
import { useSession } from '@/lib/session-context';
import { useDebounced } from '@/lib/use-debounced';
import { useAgentOptions } from '../agents/queries';
import { useCustomerOptions } from '../customers/queries';
import { LoadState } from '../shell/LoadState';
import { PlaceOrderDialog } from './PlaceOrderDialog';
import { useOrders } from './queries';

// Every status past the request stage, proforma states included.
const STATUSES = [
  ...new Set<OrderStatus>([...ORDER_FLOW, 'Proforma Invoice', 'Payment Confirmed', ...ORDER_BRANCHES]),
].filter((s) => s !== 'Pending Approval');

const renderRefCell = (o: OrderRow) => (
  <Stack gap={3}>
    <Text weight="bold">{o.ref}</Text>
    {o.tags.length > 0 && (
      <Inline gap={4}>
        {o.tags.map((tag) => (
          <TagBadge key={tag} tag={tag} small />
        ))}
      </Inline>
    )}
  </Stack>
);

// The order's own date is the approval that made it; the day the request was raised stays underneath.
const renderDateCell = (o: OrderRow) => (
  <Stack gap={3}>
    <Text>{fmtDate(o.orderedAt ?? o.placedAt)}</Text>
    {o.orderedAt && (
      <Text size={11} tone="soft">{`raised ${fmtDate(o.placedAt)}`}</Text>
    )}
  </Stack>
);
const renderTallyCell = (o: OrderRow) => (o.tallyVoucher ? <Figure tone="mid">{o.tallyVoucher}</Figure> : <Text size={12} tone="soft">—</Text>);
const renderPartyCell = (o: OrderRow) => o.business;
const renderAgentCell = (o: OrderRow) => o.agentName ?? <Badge tone="info">Direct</Badge>;
const renderPayModeCell = (o: OrderRow) => (
  <Inline gap={4}>
    <Badge tone={o.payMode === 'Proforma' ? 'ok' : 'mute'}>{o.payMode}</Badge>
    {o.scheduled && <Badge tone="info">Scheduled</Badge>}
  </Inline>
);
const renderItemsCell = (o: OrderRow) => o.itemCount;
const renderValueCell = (o: OrderRow) => <Figure weight="semi">{INR(o.value)}</Figure>;
const renderPackedCell = (o: OrderRow) => {
  const label = packingProgressLabel(o.orderedMetres, o.packedMetres, o.fullyPacked);
  return (
    <Figure tone={o.fullyPacked ? 'success' : o.packedMetres > 0 ? 'mid' : 'soft'}>
      {o.packedMetres > 0 ? `${o.packedMetres} m · ${label}` : label}
    </Figure>
  );
};
const isPartiallyPacked = (o: OrderRow) => isPartiallyPackedMetres(o.orderedMetres, o.packedMetres);
const renderStatusCell = (o: OrderRow) => {
  const partiallyPacked = isPartiallyPacked(o) && !['Closed', 'Cancelled', 'Rejected'].includes(o.status);
  return (
    <Inline gap={5} nowrap>
      {o.status === 'Packed' && partiallyPacked ? (
        <Badge tone="warn" icon="Package">Partially packed</Badge>
      ) : (
        <StatusChip state={o.status} />
      )}
      {o.status !== 'Packed' && partiallyPacked && <Badge tone="warn" icon="Package">Partially packed</Badge>}
      {o.status === 'Cancelled' && o.rejectReason && <Badge tone="warn">{o.rejectReason}</Badge>}
      {o.partial && <Badge tone="warn">Partial</Badge>}
    </Inline>
  );
};
const renderChevronCell = () => <Icon name="ChevronRight" size={15} tone="faint" />;

export function OrdersScreen() {
  const router = useRouter();
  const { can } = useSession();
  const [placing, setPlacing] = useState(false);
  const [q, setQ] = useListState('orders.q', '');
  const [agentIds, setAgentIds] = useListState<string[]>('orders.agents', []);
  const [customerId, setCustomerId] = useListState('orders.party', '');
  const [status, setStatus] = useListState('orders.status', '');
  const [from, setFrom] = useListState('orders.from', '');
  const [to, setTo] = useListState('orders.to', '');
  const search = useDebounced(q);
  const orders = useOrders({
    stage: 'orders',
    q: search || undefined,
    agentIds: agentIds.join(',') || undefined,
    customerId: customerId || undefined,
    status: (status || undefined) as OrderStatus | undefined,
    from: from || undefined,
    to: to || undefined,
  });
  const agents = useAgentOptions();
  const customers = useCustomerOptions();
  const activeFilters =
    (q ? 1 : 0) + (status ? 1 : 0) + (agentIds.length ? 1 : 0) + (customerId ? 1 : 0) + (from || to ? 1 : 0);
  const reset = () => {
    setQ('');
    setStatus('');
    setAgentIds([]);
    setCustomerId('');
    setFrom('');
    setTo('');
  };

  const columns: DataColumn<OrderRow>[] = [
    { header: 'Order No.', cell: renderRefCell },
    { header: 'Voucher No', cell: renderTallyCell },
    { header: 'Date', cell: renderDateCell },
    { header: 'Particulars', cell: renderPartyCell },
    { header: 'Agent', cell: renderAgentCell },
    { header: 'Pay mode', cell: renderPayModeCell },
    { header: 'Items', right: true, cell: renderItemsCell },
    { header: 'Order Amount', right: true, cell: renderValueCell },
    { header: 'Packed', right: true, cell: renderPackedCell },
    { header: 'Status', cell: renderStatusCell },
    { header: '', cell: renderChevronCell },
  ];

  return (
    <Stack gap={12}>
      {can('placeOrder') && (
        <Inline justify="end">
          <Button icon="Plus" onClick={() => setPlacing(true)}>
            Place order for a party
          </Button>
        </Inline>
      )}
      <FilterBar active={activeFilters} onReset={reset}>
        <SearchBar value={q} onChange={setQ} placeholder="Search order or request" width={230} />
        <MultiSelect
          value={agentIds}
          onChange={setAgentIds}
          placeholder="All agents"
          label="Agent"
          width={168}
          options={(agents.data?.items ?? []).map((agent) => ({ value: agent.id, label: agent.name }))}
        />
        <Select
          value={customerId}
          onChange={setCustomerId}
          placeholder="All parties"
          width={178}
          options={(customers.data?.items ?? []).map((c) => ({ value: c.id, label: c.business }))}
        />
        <Select value={status} onChange={setStatus} placeholder="All except rejected" width={182} options={STATUSES} />
        <DateRange
          from={from}
          to={to}
          onChange={(nextFrom, nextTo) => {
            setFrom(nextFrom);
            setTo(nextTo);
          }}
          compact
        />
      </FilterBar>
      <LoadState query={orders} loading={<SkeletonTable rows={8} cols={9} />}>
        {(page) => (
          <DataTable
            minWidth={1050}
            columns={columns}
            rows={page.items}
            rowKey={(o) => o.id}
            onRowClick={(o) => router.push(`/orders/${o.id}`)}
            empty={
              <EmptyState
                icon="ClipboardList"
                title="No orders match"
                body="Try another status, agent, party or date range."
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
      {placing && <PlaceOrderDialog onClose={() => setPlacing(false)} />}
    </Stack>
  );
}
