'use client';

import type { SlipRow } from '@cz/contracts';
import { fmtDate, formatNumber, SLIP_STATUSES } from '@cz/domain';
import {
  Badge,
  Button,
  type DataColumn,
  DataTable,
  DateRange,
  EmptyState,
  FilterBar,
  Figure,
  Grid,
  Icon,
  Inline,
  KpiCard,
  SearchBar,
  Select,
  Spacer,
  Stack,
  StatusChip,
  Text,
  SkeletonTable,
} from '@cz/ui';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useListState } from '@/lib/list-state';
import { useSession } from '@/lib/session-context';
import { useDebounced } from '@/lib/use-debounced';
import { useCustomerOptions } from '../customers/queries';
import { LoadState } from '../shell/LoadState';
import { PackingSlipEditor } from './PackingSlipEditor';
import { usePackingSummary, useSlips } from './queries';

const renderSlipRefCell = (s: SlipRow) => <Text weight="bold">{s.ref}</Text>;
const renderSerialCell = (s: SlipRow) => <Text mono>{s.serialNo}</Text>;
const renderDateCell = (s: SlipRow) => fmtDate(s.date);
const renderOrderCell = (s: SlipRow) => s.orderRef;
const renderPartyCell = (s: SlipRow) => s.business;
const renderPackingTypeCell = (s: SlipRow) => <Badge tone="mute">{s.packingType}</Badge>;
const renderQualitiesCell = (s: SlipRow) => s.qualities;
const renderPiecesCell = (s: SlipRow) => <Figure>{s.pieces}</Figure>;
const renderMetresCell = (s: SlipRow) => <Figure weight="semi">{s.metres} m</Figure>;
const renderStatusCell = (s: SlipRow) => (
  <Inline gap={5} nowrap>
    {s.status === 'Cancelled' ? (
      <StatusChip state="Cancelled" />
    ) : (
      <Badge tone={s.status === 'Completed' ? 'ok' : 'warn'}>{s.status}</Badge>
    )}
    {s.status === 'Cancelled' && s.cancelReason && <Badge tone="warn">{s.cancelReason}</Badge>}
  </Inline>
);
const renderChevronCell = () => <Icon name="ChevronRight" size={15} tone="faint" />;

// Every slip raised against an order; the invoice is priced from the slip, so metres here are what left the mill.
// Packing slips come from Tally Delivery Notes; set true only to re-enable app-side draft slip creation.
const ALLOW_APP_SLIP_ACTIONS = false;

export function PackingScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { can } = useSession();
  const [q, setQ] = useListState('packing.q', '');
  const [customerId, setCustomerId] = useListState('packing.party', '');
  const [status, setStatus] = useListState('packing.status', '');
  const [from, setFrom] = useListState('packing.from', '');
  const [to, setTo] = useListState('packing.to', '');
  const search = useDebounced(q);
  const slips = useSlips({
    q: search || undefined,
    customerId: customerId || undefined,
    status: (status || undefined) as SlipRow['status'] | undefined,
    from: from || undefined,
    to: to || undefined,
  });
  const summary = usePackingSummary();
  const customers = useCustomerOptions();
  const activeFilters = (q ? 1 : 0) + (status ? 1 : 0) + (customerId ? 1 : 0) + (from || to ? 1 : 0);
  const reset = () => {
    setQ('');
    setStatus('');
    setCustomerId('');
    setFrom('');
    setTo('');
  };
  // The editor follows the address, so a slip can be linked to and survives a reload.
  const open = (query: string | null) => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  const slipId = params.get('slip');

  const columns: DataColumn<SlipRow>[] = [
    { header: 'Slip no.', cell: renderSlipRefCell },
    { header: 'Serial', cell: renderSerialCell },
    { header: 'Date', cell: renderDateCell },
    { header: 'Order', cell: renderOrderCell },
    { header: 'Party', cell: renderPartyCell },
    { header: 'Packing', cell: renderPackingTypeCell },
    { header: 'Qualities', right: true, cell: renderQualitiesCell },
    { header: 'Pieces', right: true, cell: renderPiecesCell },
    { header: 'Total metres', right: true, cell: renderMetresCell },
    { header: 'Status', cell: renderStatusCell },
    { header: '', cell: renderChevronCell },
  ];

  return (
    <Stack gap={12}>
      <Grid min={190} stretch>
        <KpiCard icon="PackageOpen" label="Awaiting packing" value={summary.data ? summary.data.awaitingPacking : '—'} sub="Approved orders" />
        <KpiCard icon="FileText" label="Draft slips" value={summary.data ? summary.data.drafts : '—'} sub="Not yet completed" />
        <KpiCard icon="Ruler" label="Metres packed" value={summary.data ? formatNumber(summary.data.metresPacked) : '—'} sub="Across active slips" />
      </Grid>
      <FilterBar active={activeFilters} onReset={reset}>
        <SearchBar value={q} onChange={setQ} placeholder="Search slip, serial or order" width={215} />
        <Select
          value={customerId}
          onChange={setCustomerId}
          placeholder="All parties"
          width={178}
          options={(customers.data?.items ?? []).map((c) => ({ value: c.id, label: c.business }))}
        />
        <Select value={status} onChange={setStatus} placeholder="Any status" width={160} options={[...SLIP_STATUSES]} />
        <DateRange
          from={from}
          to={to}
          onChange={(nextFrom, nextTo) => {
            setFrom(nextFrom);
            setTo(nextTo);
          }}
          compact
        />
        <Spacer />
        {ALLOW_APP_SLIP_ACTIONS && can('dispatch') && (
          <Select
            value=""
            onChange={(orderId) => orderId && open(`slip=new&order=${orderId}`)}
            placeholder="+ New slip for order…"
            width={220}
            options={(summary.data?.packable ?? []).map((o) => ({ value: o.id, label: `${o.ref} · ${o.business}` }))}
          />
        )}
      </FilterBar>
      <LoadState query={slips} loading={<SkeletonTable rows={6} cols={6} />}>
        {(page) => (
          <DataTable
            minWidth={1020}
            columns={columns}
            rows={page.items}
            rowKey={(s) => s.id}
            onRowClick={(s) => open(`slip=${s.id}`)}
            empty={
              <EmptyState
                icon="PackageOpen"
                title="No packing slips"
                body={activeFilters ? 'No slips match these filters.' : 'Packing slips and delivery notes raised in Tally appear here after each sync.'}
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
      {slipId && (slipId !== 'new' || ALLOW_APP_SLIP_ACTIONS) && (
        <PackingSlipEditor
          slipId={slipId === 'new' ? null : slipId}
          orderId={params.get('order')}
          onSaved={(slip) => open(`slip=${slip.id}`)}
          onClose={() => open(null)}
        />
      )}
    </Stack>
  );
}
