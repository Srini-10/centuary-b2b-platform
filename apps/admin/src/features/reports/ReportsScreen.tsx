'use client';

import type { ReportChart, ReportRow, ReportTab } from '@cz/contracts';
import { REPORT_TABS } from '@cz/contracts';
import { fmtDate, fyStart, INR, INRc, type Unit } from '@cz/domain';
import {
  Badge,
  Button,
  Card,
  type DataColumn,
  DataTable,
  DateRange,
  EmptyState,
  Figure,
  FilterBar,
  Grid,
  type IconName,
  Inline,
  KpiCard,
  MultiSelect,
  SearchBar,
  SectionTitle,
  SegmentedControl,
  Select,
  sem,
  Stack,
  StatusChip,
  Text,
  useToast,
  SkeletonKpiRow,
  SkeletonTable,
} from '@cz/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useListState } from '@/lib/list-state';
import { useSession } from '@/lib/session-context';
import { useDebounced } from '@/lib/use-debounced';
import { useAgentOptions } from '../agents/queries';
import { useCustomerOptions } from '../customers/queries';
import { BarChart, DonutChart, TrendChart } from '../shell/charts';
import { LoadState } from '../shell/LoadState';
import { exportReport, useReport } from './queries';

const PAGE_SIZE = 25;

const UNIT_SUFFIX: Record<Unit, string> = {
  Kgs: 'kg',
  Pieces: 'pcs',
  Pairs: 'pair',
  Bundles: 'bdl',
  Meters: 'm',
};

const TAB_LABELS: Record<ReportTab, string> = {
  sales: 'Sales',
  product: 'Product',
  customer: 'Customer',
  agent: 'Agent',
  outstanding: 'Outstanding',
  revenue: 'Revenue',
  'order-status': 'Order Status',
  'customer-purchase': 'Customer Purchase',
};

const TAB_OPTIONS = REPORT_TABS.map((key) => ({ key, label: TAB_LABELS[key] }));

const SEARCHABLE: Record<ReportTab, boolean> = {
  sales: false,
  product: true,
  customer: true,
  agent: true,
  outstanding: true,
  revenue: false,
  'order-status': false,
  'customer-purchase': true,
};

const SEARCH_PLACEHOLDER: Partial<Record<ReportTab, string>> = {
  product: 'Search product or short no.',
  customer: 'Search customer or agent',
  agent: 'Search agent or territory',
  outstanding: 'Search customer or agent',
  'customer-purchase': 'Search order or request',
};

const ASC_DEFAULT_SORTS = new Set(['name', 'month', 'status']);

const METRIC_ICONS: Record<string, IconName> = {
  sales: 'TrendingUp',
  invoices: 'ReceiptIndianRupee',
  customers: 'Users',
  average: 'ChartNoAxesColumn',
  collected: 'Wallet',
  receipts: 'Landmark',
  outstanding: 'Wallet',
  open: 'Clock4',
  dispatched: 'Truck',
  cancelled: 'Ban',
  products: 'Package',
  orderValue: 'IndianRupee',
  orders: 'ShoppingCart',
  agents: 'UserCog',
};

const STATUS_COLORS: Record<string, string> = {
  'Pending Approval': sem.pending,
  Approved: sem.success,
  Packed: sem.teal,
  'Proforma Invoice': sem.cyan,
  'Payment Confirmed': sem.teal,
  'Invoice Generated': sem.cyan,
  Dispatched: sem.indigo,
  Closed: sem.slate,
  Rejected: sem.error,
  'On Hold': sem.orange,
  Cancelled: sem.gray,
};

const fallbackPeriod = (tab: ReportTab) => {
  if (tab === 'outstanding') return `As at ${fmtDate(Date.now())}`;
  const start = fyStart(Date.now()).slice(0, 4);
  return `FY ${start}–${String(Number(start) + 1).slice(2)}`;
};

function metricValue(value: number, format: 'money' | 'count') {
  return format === 'money' ? INRc(value) : value.toLocaleString('en-IN');
}

function ChartView({ chart }: Readonly<{ chart: ReportChart }>) {
  if (chart.kind === 'donut') {
    return (
      <DonutChart
        height={260}
        data={chart.points.map((point) => ({ label: point.label, value: point.value, color: STATUS_COLORS[point.label] ?? sem.slate }))}
      />
    );
  }
  if (chart.kind === 'bar') {
    return <BarChart data={chart.points} height={260} money={chart.format === 'money'} horizontal={chart.horizontal} />;
  }
  return <TrendChart data={chart.points} height={260} money={chart.format === 'money'} area />;
}

const money = (value: number | undefined) => <Figure weight="semi">{INR(value ?? 0)}</Figure>;
const quantity = (value: number | undefined, unit: Unit | undefined) => {
  const suffix = unit ? (UNIT_SUFFIX[unit] ?? '') : '';
  const formatted = (value ?? 0).toLocaleString('en-IN');
  return suffix ? `${formatted} ${suffix}` : formatted;
};

function columnsFor(tab: ReportTab): DataColumn<ReportRow>[] {
  if (tab === 'sales') {
    return [
      { header: 'Month', cell: (row) => <Text weight="semi">{row.label}</Text>, sort: 'month' },
      { header: 'Invoices', right: true, cell: (row) => row.invoices ?? 0, sort: 'invoices' },
      { header: 'Net sales', right: true, cell: (row) => money(row.value), sort: 'value' },
      { header: 'Outstanding', right: true, cell: (row) => money(row.outstanding), sort: 'outstanding' },
    ];
  }
  if (tab === 'product') {
    return [
      {
        header: 'Product',
        cell: (row) => (
          <Stack gap={2}>
            <Text weight="semi">{row.label}</Text>
            {row.sub && (
              <Text size={11} tone="soft">
                {row.sub}
              </Text>
            )}
          </Stack>
        ),
        sort: 'name',
      },
      { header: 'Quantity', right: true, cell: (row) => <Figure>{quantity(row.quantity, row.unit)}</Figure>, sort: 'quantity' },
      { header: 'Orders', right: true, cell: (row) => row.orders ?? 0, sort: 'orders' },
      { header: 'Line value', right: true, cell: (row) => money(row.value), sort: 'value' },
    ];
  }
  if (tab === 'customer') {
    return [
      { header: 'Customer', cell: (row) => <Text weight="semi">{row.label}</Text>, sort: 'name' },
      { header: 'Agent', cell: (row) => row.sub ?? <Badge tone="info">Direct</Badge> },
      { header: 'Orders', right: true, cell: (row) => row.orders ?? 0, sort: 'orders' },
      { header: 'Order value', right: true, cell: (row) => money(row.value), sort: 'value' },
    ];
  }
  if (tab === 'agent') {
    return [
      { header: 'Agent', cell: (row) => <Text weight="semi">{row.label}</Text>, sort: 'name' },
      { header: 'Territory', cell: (row) => row.sub || <Text tone="faint">—</Text> },
      { header: 'Orders', right: true, cell: (row) => row.orders ?? 0, sort: 'orders' },
      { header: 'Invoices', right: true, cell: (row) => row.invoices ?? 0, sort: 'invoices' },
      { header: 'Sales', right: true, cell: (row) => money(row.value), sort: 'value' },
    ];
  }
  if (tab === 'outstanding') {
    return [
      { header: 'Customer', cell: (row) => <Text weight="semi">{row.label}</Text>, sort: 'name' },
      { header: 'Agent', cell: (row) => row.sub ?? <Badge tone="info">Direct</Badge> },
      { header: 'Invoices', right: true, cell: (row) => row.invoices ?? 0, sort: 'invoices' },
      { header: 'Outstanding', right: true, cell: (row) => money(row.outstanding), sort: 'outstanding' },
    ];
  }
  if (tab === 'revenue') {
    return [
      { header: 'Month', cell: (row) => <Text weight="semi">{row.label}</Text>, sort: 'month' },
      { header: 'Receipts', right: true, cell: (row) => row.receipts ?? 0, sort: 'receipts' },
      { header: 'Collected', right: true, cell: (row) => money(row.collected), sort: 'collected' },
    ];
  }
  if (tab === 'order-status') {
    return [
      { header: 'Status', cell: (row) => (row.status ? <StatusChip state={row.status} /> : row.label), sort: 'status' },
      { header: 'Orders', right: true, cell: (row) => row.orders ?? 0, sort: 'orders' },
      { header: 'Order value', right: true, cell: (row) => money(row.value), sort: 'value' },
    ];
  }
  return [
    { header: 'Order', cell: (row) => <Text weight="semi">{row.label}</Text> },
    { header: 'Date', cell: (row) => (row.date ? fmtDate(row.date) : '—'), sort: 'date' },
    { header: 'Items', right: true, cell: (row) => row.items ?? 0, sort: 'items' },
    { header: 'Status', cell: (row) => (row.status ? <StatusChip state={row.status} /> : '—') },
    { header: 'Value', right: true, cell: (row) => money(row.value), sort: 'value' },
  ];
}

export function ReportsScreen() {
  const router = useRouter();
  const { nav } = useSession();
  const toast = useToast();
  const [tab, setTab] = useListState<ReportTab>('reports.tab', 'sales');
  const [q, setQ] = useListState('reports.q', '');
  const [from, setFrom] = useListState('reports.from', '');
  const [to, setTo] = useListState('reports.to', '');
  const [agentIds, setAgentIds] = useListState<string[]>('reports.agents', []);
  const [customerId, setCustomerId] = useListState('reports.customer', '');
  const [sort, setSort] = useListState('reports.sort', '');
  const [dir, setDir] = useListState<'asc' | 'desc' | ''>('reports.dir', '');
  const [offset, setOffset] = useListState('reports.offset', 0);
  const [exporting, setExporting] = useState(false);
  const search = useDebounced(q);
  const agents = useAgentOptions();
  const customers = useCustomerOptions();
  const dates = tab !== 'outstanding';
  const filters = {
    from: dates ? from || undefined : undefined,
    to: dates ? to || undefined : undefined,
    q: SEARCHABLE[tab] ? search || undefined : undefined,
    agentIds: agentIds.join(',') || undefined,
    customerId: tab === 'customer-purchase' ? customerId || undefined : undefined,
    sort: sort || undefined,
    dir: dir || undefined,
  };
  const report = useReport(tab, {
    ...filters,
    offset,
    limit: PAGE_SIZE,
  });
  const activeFilters = (SEARCHABLE[tab] && q ? 1 : 0) + (agentIds.length ? 1 : 0) + (tab === 'customer-purchase' && customerId ? 1 : 0) + (dates && (from || to) ? 1 : 0);

  const reset = () => {
    setQ('');
    setFrom('');
    setTo('');
    setAgentIds([]);
    setCustomerId('');
    setSort('');
    setDir('');
    setOffset(0);
  };

  const chooseTab = (next: ReportTab) => {
    setTab(next);
    setQ('');
    setCustomerId('');
    setSort('');
    setDir('');
    setOffset(0);
  };

  const runExport = async () => {
    setExporting(true);
    try {
      await exportReport(tab, filters);
      toast(`${TAB_LABELS[tab]} report downloaded`);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The report could not be downloaded.', 'err');
    } finally {
      setExporting(false);
    }
  };

  const rowClickFor = (row: ReportRow) => {
    if (!row.id) return undefined;
    if ((tab === 'customer' || tab === 'outstanding') && nav.includes('customers')) {
      return () => router.push(`/customers?c=${row.id}`);
    }
    if (tab === 'agent' && nav.includes('agents')) {
      return () => router.push(`/agents/${row.id}`);
    }
    if (tab === 'customer-purchase' && (nav.includes('orders') || nav.includes('customers'))) {
      return () => router.push(`/orders/${row.id}?from=customers`);
    }
    return undefined;
  };

  const hasRowNavigation =
    ((tab === 'customer' || tab === 'outstanding') && nav.includes('customers')) ||
    (tab === 'agent' && nav.includes('agents')) ||
    (tab === 'customer-purchase' && (nav.includes('orders') || nav.includes('customers')));

  return (
    <Stack gap={12}>
      <FilterBar>
        <SegmentedControl options={TAB_OPTIONS} value={tab} onChange={chooseTab} label="Report" />
        <Button variant="outline" icon="Download" onClick={runExport} busy={exporting}>
          Export
        </Button>
      </FilterBar>
      <FilterBar active={activeFilters} onReset={reset}>
        {SEARCHABLE[tab] && (
          <SearchBar
            value={q}
            onChange={(value) => {
              setQ(value);
              setOffset(0);
            }}
            placeholder={SEARCH_PLACEHOLDER[tab] ?? 'Search this report'}
            width={240}
          />
        )}
        {tab === 'customer-purchase' && (
          <Select
            value={customerId || report.data?.selection?.customerId || ''}
            onChange={(value) => {
              setCustomerId(value);
              setOffset(0);
            }}
            placeholder="Top customer in period"
            width={220}
            options={(customers.data?.items ?? []).map((customer) => ({ value: customer.id, label: customer.business }))}
          />
        )}
        <MultiSelect
          value={agentIds}
          onChange={(value) => {
            setAgentIds(value);
            setOffset(0);
          }}
          placeholder="All agents"
          label="Agent"
          width={168}
          options={(agents.data?.items ?? []).map((agent) => ({ value: agent.id, label: agent.name }))}
        />
        {dates && (
          <DateRange
            from={from}
            to={to}
            compact
            onChange={(nextFrom, nextTo) => {
              setFrom(nextFrom);
              setTo(nextTo);
              setOffset(0);
            }}
          />
        )}
      </FilterBar>
      <LoadState
        query={report}
        loading={
          <Stack gap={12}>
            <SkeletonKpiRow count={4} />
            <SkeletonTable rows={6} cols={6} />
          </Stack>
        }
      >
        {(data) => {
          const columns = columnsFor(tab);
          const rows = data.table?.rows ?? [];
          const total = data.table?.total ?? 0;
          const page = Math.floor(offset / PAGE_SIZE) + 1;
          const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
          const titlePrefix = tab === 'customer-purchase' && data.selection ? `${TAB_LABELS[tab]} — ${data.selection.business}` : `${TAB_LABELS[tab]} report`;
          return (
            <Card>
              <Stack gap={12}>
                <SectionTitle
                  right={
                    tab === 'outstanding' ? undefined : (
                      <Badge tone="mute">{data.period.basis === 'invoice' ? 'Invoice date' : 'Order date'}</Badge>
                    )
                  }
                >
                  {titlePrefix} — {data.period.label || fallbackPeriod(tab)}
                </SectionTitle>
                <Grid min={190} stretch>
                  {data.metrics.map((metric) => (
                    <KpiCard
                      key={metric.key}
                      icon={METRIC_ICONS[metric.key] ?? 'ChartColumnIncreasing'}
                      label={metric.label}
                      value={metricValue(metric.value, metric.format)}
                      sub={metric.hint}
                    />
                  ))}
                </Grid>
                {data.chart && <ChartView chart={data.chart} />}
                <DataTable
                  minWidth={tab === 'outstanding' || tab === 'revenue' || tab === 'order-status' ? 560 : 680}
                  columns={columns}
                  rows={rows}
                  rowKey={(row) => row.id ?? row.label}
                  onRowClick={hasRowNavigation ? (row) => rowClickFor(row)?.() : undefined}
                  sort={sort || data.sort}
                  dir={dir || data.dir}
                  onSort={(key) => {
                    const active = (sort || data.sort) === key;
                    let nextDir: 'asc' | 'desc';
                    if (active) {
                      nextDir = (dir || data.dir) === 'asc' ? 'desc' : 'asc';
                    } else {
                      nextDir = ASC_DEFAULT_SORTS.has(key) ? 'asc' : 'desc';
                    }
                    setSort(key);
                    setDir(nextDir);
                    setOffset(0);
                  }}
                  empty={
                    <EmptyState
                      icon={tab === 'outstanding' ? 'CheckCircle2' : 'ChartColumnIncreasing'}
                      title={tab === 'outstanding' ? 'Nothing outstanding' : 'No data for this report'}
                      body={activeFilters ? 'Try another party, agent, search or date range.' : 'This report fills as the books are written.'}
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
                {total > PAGE_SIZE && (
                  <Inline gap={8} justify="end">
                    <Text size={11.5} tone="soft">
                      Showing {Math.min(offset + 1, total)}–{Math.min(offset + PAGE_SIZE, total)} of {total}
                    </Text>
                    <Button variant="outline" size="sm" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>
                      Previous
                    </Button>
                    <Text size={11.5} tone="soft">
                      Page {page} of {pages}
                    </Text>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={offset + PAGE_SIZE >= total}
                      onClick={() => setOffset(offset + PAGE_SIZE)}
                    >
                      Next
                    </Button>
                  </Inline>
                )}
              </Stack>
            </Card>
          );
        }}
      </LoadState>
    </Stack>
  );
}
