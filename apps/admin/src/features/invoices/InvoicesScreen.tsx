'use client';

import type { InvoiceRow, ProformaRow } from '@cz/contracts';
import { fmtDate, INR } from '@cz/domain';
import {
  Badge,
  Button,
  type DataColumn,
  DataTable,
  EmptyState,
  Figure,
  Icon,
  Inline,
  ReminderPill,
  SegmentedControl,
  Spacer,
  Stack,
  StatusChip,
  Text,
  SkeletonTable,
} from '@cz/ui';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { BillingFilterBar } from '../billing/BillingFilterBar';
import { useListState } from '@/lib/list-state';
import { useDebounced } from '@/lib/use-debounced';
import { useAgentOptions } from '../agents/queries';
import { useCustomerOptions } from '../customers/queries';
import { LoadState } from '../shell/LoadState';
import { InvoiceDrawer } from './InvoiceDrawer';
import { useInvoices, useProformas } from './queries';

type InvoiceBookTab = 'tax' | 'proforma';

const BOOK_TABS: { key: InvoiceBookTab; label: string }[] = [
  { key: 'tax', label: 'Tax Invoices' },
  { key: 'proforma', label: 'Proforma Invoices' },
];

const renderInvoiceNumberCell = (i: InvoiceRow) => <Text weight="bold">{i.number}</Text>;
const renderDateCell = (i: InvoiceRow) => fmtDate(i.date);
const renderCustomerCell = (i: InvoiceRow) => i.business;
const renderOrderCell = (i: InvoiceRow) => i.orderRef;
const renderTotalCell = (i: InvoiceRow) => <Figure weight="semi">{INR(i.total)}</Figure>;
const renderPaidCell = (i: InvoiceRow) => <Figure>{INR(i.paid)}</Figure>;
const renderPayStatusCell = (i: InvoiceRow) => <StatusChip state={i.payStatus} kind="pay" />;
const renderChevronCell = () => <Icon name="ChevronRight" size={15} tone="faint" />;

const renderProformaSlipCell = (p: ProformaRow) => (
  <Inline gap={6} align="center" nowrap>
    <Text weight="bold">{p.tallyNumber || p.slipRef}</Text>
    {p.source === 'tally' && <Badge tone="info">Tally</Badge>}
  </Inline>
);
const renderProformaDateCell = (p: ProformaRow) => fmtDate(p.date);
const renderProformaCustomerCell = (p: ProformaRow) => p.business;
const renderProformaOrderCell = (p: ProformaRow) => (
  <Inline gap={6} align="center" nowrap>
    <Text size={12.5}>{p.orderRef}</Text>
    {p.orderStatus && <StatusChip state={p.orderStatus} />}
  </Inline>
);
const renderProformaPackedCell = (p: ProformaRow) => (
  <Figure>{p.orderedMetres > 0 ? `${p.packedMetres} / ${p.orderedMetres} m` : `${p.packedMetres} m`}</Figure>
);
const renderProformaTotalCell = (p: ProformaRow) => <Figure weight="semi">{INR(p.total)}</Figure>;
const renderProformaPaidCell = (p: ProformaRow) => <Figure>{INR(p.paid)}</Figure>;
const renderProformaPayStatusCell = (p: ProformaRow) => <StatusChip state={p.payStatus} kind="pay" />;
const renderProformaTallyInvCell = (p: ProformaRow) => (
  <Text size={12} tone={p.tallyInvoiceNumber ? undefined : 'faint'}>
    {p.tallyInvoiceNumber ?? '—'}
  </Text>
);

interface ReminderCellProps {
  remindersOn: boolean;
  reminder?: { tone: 'ok' | 'soon' | 'urgent' | 'overdue'; text: string } | null;
}
function ReminderCell({ remindersOn, reminder }: Readonly<ReminderCellProps>) {
  if (!remindersOn) {
    return (
      <Text size={11} tone="faint">
        Off
      </Text>
    );
  }
  return reminder ? <ReminderPill tone={reminder.tone} text={reminder.text} size="sm" /> : null;
}

// The book holds only the numbered GST invoices from Tally; office copies stay on their orders.
function buildInvoiceColumns(remindersOn: boolean): DataColumn<InvoiceRow>[] {
  return [
    { header: 'Invoice', cell: renderInvoiceNumberCell },
    { header: 'Date', cell: renderDateCell },
    { header: 'Customer', cell: renderCustomerCell },
    { header: 'Order', cell: renderOrderCell },
    { header: 'Total', right: true, cell: renderTotalCell },
    { header: 'Paid', right: true, cell: renderPaidCell },
    { header: 'Payment status', cell: renderPayStatusCell },
    {
      header: 'Reminder',
      cell: (i) => <ReminderCell remindersOn={remindersOn} reminder={i.reminder} />,
    },
    { header: '', cell: renderChevronCell },
  ];
}

const PROFORMA_COLUMNS: DataColumn<ProformaRow>[] = [
  { header: 'Proforma slip', cell: renderProformaSlipCell },
  { header: 'Date', cell: renderProformaDateCell },
  { header: 'Customer', cell: renderProformaCustomerCell },
  { header: 'Order', cell: renderProformaOrderCell },
  { header: 'Packed', right: true, cell: renderProformaPackedCell },
  { header: 'Amount', right: true, cell: renderProformaTotalCell },
  { header: 'Paid', right: true, cell: renderProformaPaidCell },
  { header: 'Payment status', cell: renderProformaPayStatusCell },
  { header: 'Tax invoice', cell: renderProformaTallyInvCell },
  { header: '', cell: renderChevronCell },
];

export function InvoicesScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [savedTab, setSavedTab] = useListState<InvoiceBookTab>('invoices.tab', 'tax');
  const [q, setQ] = useListState('invoices.q', '');
  const [customerId, setCustomerId] = useListState('invoices.party', '');
  const [agentIds, setAgentIds] = useListState<string[]>('invoices.agents', []);
  const [payStatus, setPayStatus] = useListState('invoices.pay', '');
  const [payMode, setPayMode] = useListState('invoices.mode', '');
  const [from, setFrom] = useListState('invoices.from', '');
  const [to, setTo] = useListState('invoices.to', '');

  const invParam = params.get('inv');
  const proformaOrderParam = params.get('proforma');
  const proformaIdParam = params.get('pfId');
  const slipParam = params.get('slip');
  const tab: InvoiceBookTab = proformaOrderParam ? 'proforma' : invParam ? 'tax' : savedTab;

  const search = useDebounced(q);
  const filters = {
    q: search || undefined,
    customerId: customerId || undefined,
    agentIds: agentIds.join(',') || undefined,
    payStatus: (payStatus || undefined) as InvoiceRow['payStatus'] | undefined,
    payMode: (payMode || undefined) as InvoiceRow['payMode'] | undefined,
    from: from || undefined,
    to: to || undefined,
  };
  const invoices = useInvoices(filters, tab === 'tax');
  const proformas = useProformas(filters, tab === 'proforma');
  const agents = useAgentOptions();
  const customers = useCustomerOptions();
  const activeFilters = (q ? 1 : 0) + (customerId ? 1 : 0) + (agentIds.length ? 1 : 0) + (payStatus ? 1 : 0) + (payMode ? 1 : 0) + (from || to ? 1 : 0);
  const reset = () => {
    setQ('');
    setCustomerId('');
    setAgentIds([]);
    setPayStatus('');
    setPayMode('');
    setFrom('');
    setTo('');
  };
  // The drawer follows ?inv= or ?proforma=&slip=, so any document can be linked to and survives a reload.
  const selectTax = (id: string | null) => router.replace(id ? `${pathname}?inv=${id}` : pathname, { scroll: false });
  const selectProforma = (row: ProformaRow | null) => {
    if (!row) {
      router.replace(pathname, { scroll: false });
      return;
    }
    const qs = new URLSearchParams();
    qs.set('proforma', row.orderId ?? row.id ?? row.slipId ?? '');
    if (row.slipId) qs.set('slip', row.slipId);
    if (row.source === 'tally' && row.id) qs.set('pfId', row.id);
    router.replace(`${pathname}?${qs.toString()}`, { scroll: false });
  };
  const switchTab = (next: InvoiceBookTab) => {
    setSavedTab(next);
    if (invParam || proformaOrderParam) {
      router.replace(pathname, { scroll: false });
    }
  };
  const copies = invoices.data?.officeCopies ?? 0;
  const columns = buildInvoiceColumns(Boolean(invoices.data?.remindersOn));

  return (
    <Stack gap={12}>
      <BillingFilterBar
        activeFilters={activeFilters}
        onReset={reset}
        q={q}
        onQChange={setQ}
        customerId={customerId}
        onCustomerChange={setCustomerId}
        customers={customers.data?.items ?? []}
        agentIds={agentIds}
        onAgentsChange={setAgentIds}
        agents={agents.data?.items ?? []}
        payStatus={payStatus}
        onPayStatusChange={setPayStatus}
        payMode={payMode}
        onPayModeChange={setPayMode}
        from={from}
        to={to}
        onDateChange={(nextFrom, nextTo) => {
          setFrom(nextFrom);
          setTo(nextTo);
        }}
      />
      <Inline gap={10} align="center">
        <SegmentedControl options={BOOK_TABS} value={tab} onChange={switchTab} />
        <Spacer />
        <Inline gap={6} align="center">
          <Icon name={tab === 'tax' ? 'RefreshCcwDot' : 'FileText'} size={13} tone="soft" />
          <Text size={11.5} tone="soft">
            {tab === 'tax'
              ? 'Final GST invoices are fetched from Tally — this book shows nothing the app generated itself.'
              : 'Proforma invoices reflect exact packed qualities, pieces, delivered metres, and recorded payments.'}
          </Text>
          {tab === 'tax' && copies > 0 && <Badge tone="mute">{`${copies} office cop${copies === 1 ? 'y' : 'ies'} held on their orders`}</Badge>}
        </Inline>
      </Inline>
      {tab === 'tax' ? (
        <LoadState query={invoices} loading={<SkeletonTable rows={8} cols={8} />}>
          {(page) => (
            <DataTable
              minWidth={1000}
              columns={columns}
              rows={page.items}
              rowKey={(i) => i.id}
              onRowClick={(i) => selectTax(i.id)}
              empty={
                <EmptyState
                  icon="ReceiptIndianRupee"
                  title="No invoices match"
                  body={activeFilters ? 'Try another customer, status or date range.' : 'Invoices appear here once they are raised in Tally and synced.'}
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
      ) : (
        <LoadState query={proformas} loading={<SkeletonTable rows={8} cols={8} />}>
          {(page) => (
            <DataTable
              minWidth={1050}
              columns={PROFORMA_COLUMNS}
              rows={page.items}
              rowKey={(p) => p.id ?? p.slipId ?? `${p.orderId}-${p.slipRef}`}
              onRowClick={(p) => selectProforma(p)}
              empty={
                <EmptyState
                  icon="FileText"
                  title="No proforma invoices match"
                  body={activeFilters ? 'Try another customer, status or date range.' : 'Tally PROFORMA vouchers and completed packing slips with proforma pricing appear here.'}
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
      )}
      {invParam && <InvoiceDrawer id={invParam} onClose={() => selectTax(null)} />}
      {!invParam && proformaOrderParam && (
        <InvoiceDrawer
          proformaOrderId={proformaOrderParam}
          proformaId={proformaIdParam}
          slipId={slipParam}
          initialMode="proforma"
          onClose={() => selectProforma(null)}
        />
      )}
    </Stack>
  );
}
