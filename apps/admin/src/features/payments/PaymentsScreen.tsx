'use client';

import type { PaymentQueueRow, PaymentRecord, PaymentsOverview } from '@cz/contracts';
import { fmtDT, INR } from '@cz/domain';
import {
  Badge,
  Button,
  type DataColumn,
  DataTable,
  EmptyState,
  Figure,
  Grid,
  KpiCard,
  QueueCard,
  QueueRow,
  ReminderPill,
  Select,
  SkeletonQueue,
  SkeletonTable,
  Stack,
  StatusChip,
  Text,
  useConfirm,
  useToast,
} from '@cz/ui';
import { type ReactNode, useState } from 'react';
import { BillingFilterBar } from '../billing/BillingFilterBar';
import { useListState } from '@/lib/list-state';
import { useSession } from '@/lib/session-context';
import { useDebounced } from '@/lib/use-debounced';
import { useAgentOptions } from '../agents/queries';
import { useCustomerOptions } from '../customers/queries';
import { useInvoiceCommand, usePayments } from '../invoices/queries';
import { LoadState } from '../shell/LoadState';
import { RecordPaymentDialog } from './RecordPaymentDialog';

// Parties pay outside the platform: the office records each receipt, verifies a fully paid invoice and closes it.
export function PaymentsScreen() {
  const [q, setQ] = useListState('payments.q', '');
  const [invoiceId, setInvoiceId] = useListState('payments.invoice', '');
  const [customerId, setCustomerId] = useListState('payments.party', '');
  const [agentIds, setAgentIds] = useListState<string[]>('payments.agents', []);
  const [payStatus, setPayStatus] = useListState('payments.pay', '');
  const [payMode, setPayMode] = useListState('payments.mode', '');
  const [from, setFrom] = useListState('payments.from', '');
  const [to, setTo] = useListState('payments.to', '');
  const search = useDebounced(q);
  const overview = usePayments({
    q: search || undefined,
    invoiceId: invoiceId || undefined,
    customerId: customerId || undefined,
    agentIds: agentIds.join(',') || undefined,
    payStatus: (payStatus || undefined) as PaymentQueueRow['payStatus'] | undefined,
    payMode: (payMode || undefined) as PaymentQueueRow['payMode'] | undefined,
    from: from || undefined,
    to: to || undefined,
  });
  const agents = useAgentOptions();
  const customers = useCustomerOptions();
  const activeFilters =
    (q ? 1 : 0) + (invoiceId ? 1 : 0) + (customerId ? 1 : 0) + (agentIds.length ? 1 : 0) + (payStatus ? 1 : 0) + (payMode ? 1 : 0) + (from || to ? 1 : 0);
  const reset = () => {
    setQ('');
    setInvoiceId('');
    setCustomerId('');
    setAgentIds([]);
    setPayStatus('');
    setPayMode('');
    setFrom('');
    setTo('');
  };
  const clear = activeFilters ? (
    <Button size="sm" variant="outline" onClick={reset}>
      Clear filters
    </Button>
  ) : undefined;
  const data = overview.data;

  return (
    <Stack gap={12}>
      <Grid min={190} stretch>
        <KpiCard icon="IndianRupee" label="Total outstanding" value={data ? INR(data.outstanding) : '—'} sub="Recalculates as you verify" />
        <KpiCard icon="Hourglass" label="Awaiting verification" value={data ? data.queue.length : '—'} sub="Invoices in queue" />
        <KpiCard icon="ShieldCheck" label="Verified / closed" value={data ? data.settledThisQuarter : '—'} sub="This quarter" />
      </Grid>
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
        extra={
          <Select
            value={invoiceId}
            onChange={setInvoiceId}
            placeholder="All invoices"
            width={178}
            options={(data?.invoices ?? []).map((i) => ({ value: i.id, label: `${i.number} · ${i.business}` }))}
          />
        }
      />
      <LoadState
        query={overview}
        loading={
          <Stack gap={12}>
            <SkeletonQueue rows={4} />
            <SkeletonQueue rows={2} />
            <SkeletonTable rows={6} cols={9} />
          </Stack>
        }
      >
        {(view) => <PaymentBooks view={view} clear={clear} filtered={activeFilters > 0} />}
      </LoadState>
    </Stack>
  );
}

const renderInvoiceNoCell = (r: PaymentRecord) => <Text weight="bold">{r.invoiceNumber}</Text>;
const renderCustomerCell = (r: PaymentRecord) => r.business;
const renderAgentCell = (r: PaymentRecord) => r.agentName ?? <Badge tone="info">Direct</Badge>;
const renderMethodCell = (r: PaymentRecord) => <Badge tone="mute">{r.method}</Badge>;
const renderRefCell = (r: PaymentRecord) => (
  <Text mono size={11.5}>
    {r.ref}
  </Text>
);
const renderAmountCell = (r: PaymentRecord) => <Figure weight="semi">{INR(r.amount)}</Figure>;
const renderReceivedAtCell = (r: PaymentRecord) => fmtDT(r.receivedAt);
const renderNotesCell = (r: PaymentRecord) => (
  <Text size={11.5} tone={r.notes ? undefined : 'soft'}>
    {r.notes || '—'}
  </Text>
);
const renderPayStatusCell = (r: PaymentRecord) => <StatusChip state={r.payStatus} kind="pay" />;

export interface PaymentBooksProps {
  view: PaymentsOverview;
  clear?: ReactNode;
  filtered: boolean;
}

function PaymentBooks({ view, clear, filtered }: Readonly<PaymentBooksProps>) {
  // Held by id and read from the live queue, so the dialog books against the invoice's current version and paid amount.
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const byInvoice = new Map<string, PaymentRecord[]>();
  for (const r of view.records) {
    const list = byInvoice.get(r.invoiceId) ?? [];
    list.push(r);
    byInvoice.set(r.invoiceId, list);
  }
  const recording = view.queue.find((inv) => inv.id === recordingId) ?? null;
  const viewing = [...view.queue, ...view.settled].find((inv) => inv.id === viewingId) ?? null;
  const records: DataColumn<PaymentRecord>[] = [
    { header: 'Invoice', cell: renderInvoiceNoCell },
    { header: 'Customer', cell: renderCustomerCell },
    { header: 'Agent', cell: renderAgentCell },
    { header: 'Method', cell: renderMethodCell },
    { header: 'Reference', cell: renderRefCell },
    { header: 'Amount', right: true, cell: renderAmountCell },
    { header: 'Received on', cell: renderReceivedAtCell },
    { header: 'Narration', cell: renderNotesCell },
    { header: 'Invoice status', cell: renderPayStatusCell },
  ];
  return (
    <>
      <QueueCard title="Pending verification queue" note="Customers pay outside the platform — record and verify the receipt here. No payments are collected in-app.">
        {view.queue.length === 0 ? (
          <EmptyState icon="ShieldCheck" title="Queue is clear" body={filtered ? 'No invoices match these filters.' : 'Every invoice is verified or closed.'} action={clear} />
        ) : (
          view.queue.map((inv) => (
            <QueueItem key={inv.id} invoice={inv} payments={byInvoice.get(inv.id) ?? []} onRecord={() => setRecordingId(inv.id)} onView={() => setViewingId(inv.id)} />
          ))
        )}
      </QueueCard>
      <QueueCard title="Verified & closed">
        {view.settled.length === 0 ? (
          <EmptyState icon="ShieldCheck" title="Nothing here yet" />
        ) : (
          view.settled.map((inv) => <SettledItem key={inv.id} invoice={inv} payments={byInvoice.get(inv.id) ?? []} onView={() => setViewingId(inv.id)} />)
        )}
      </QueueCard>
      <QueueCard title="Payment records" note="Each receipt recorded against its invoice, so a payment can always be traced back to the bill it settles.">
        <DataTable
          minWidth={1080}
          columns={records}
          rows={view.records}
          rowKey={(r) => r.id}
          empty={
            <EmptyState
              icon="Landmark"
              title="No payments recorded"
              body={filtered ? 'No receipts match these filters.' : 'Recorded receipts appear here once a payment is entered.'}
              action={clear}
            />
          }
        />
      </QueueCard>
      {recording && <RecordDialog invoice={recording} history={byInvoice.get(recording.id) ?? []} onClose={() => setRecordingId(null)} />}
      {viewing && <RecordPaymentDialog invoice={viewing} history={byInvoice.get(viewing.id) ?? []} viewOnly onClose={() => setViewingId(null)} />}
    </>
  );
}

const proformaBadge = (inv: PaymentQueueRow) => (inv.payMode === 'Proforma' ? <Badge tone="ok">Proforma</Badge> : undefined);

export interface QueueItemProps {
  invoice: PaymentQueueRow;
  payments: readonly PaymentRecord[];
  onRecord: () => void;
  onView: () => void;
}

function QueueItem({ invoice: inv, payments, onRecord, onView }: Readonly<QueueItemProps>) {
  const { can } = useSession();
  const confirm = useConfirm();
  const toast = useToast();
  const command = useInvoiceCommand(inv.id);
  return (
    <QueueRow
      title={inv.number}
      meta={inv.business}
      badge={proformaBadge(inv)}
      sub={
        <>
          Total {INR(inv.total)} · Paid {INR(inv.paid)} · Balance{' '}
          <Figure weight="bold" tone="primary">
            {INR(inv.total - inv.paid)}
          </Figure>
          {payments.length > 0 && ` · ${payments.length} payment${payments.length > 1 ? 's' : ''}`}
        </>
      }
    >
      <StatusChip state={inv.payStatus} kind="pay" />
      {inv.reminder && <ReminderPill tone={inv.reminder.tone} text={inv.reminder.text} size="sm" />}
      {payments.length > 0 && (
        <Button size="sm" variant="outline" icon="Eye" onClick={onView}>
          Details
        </Button>
      )}
      {can('verifyPayment') &&
        (inv.payStatus === 'Fully Paid' ? (
          <Button
            size="sm"
            icon="ShieldCheck"
            onClick={() =>
              confirm({
                title: 'Mark payment verified?',
                confirmLabel: 'Mark verified',
                body: `Confirms ${INR(inv.paid)} received against ${inv.number}. The customer sees the invoice as Verified.`,
                onConfirm: () =>
                  command.mutate({ action: 'verify', body: { version: inv.version } }, { onSuccess: () => toast('Payment verified'), onError: (e) => toast(e.message, 'err') }),
              })
            }
          >
            Mark verified
          </Button>
        ) : (
          <Button size="sm" icon="Landmark" onClick={onRecord}>
            Record payment
          </Button>
        ))}
    </QueueRow>
  );
}

export interface SettledItemProps {
  invoice: PaymentQueueRow;
  payments: readonly PaymentRecord[];
  onView: () => void;
}

function SettledItem({ invoice: inv, payments, onView }: Readonly<SettledItemProps>) {
  const { can } = useSession();
  const confirm = useConfirm();
  const toast = useToast();
  const command = useInvoiceCommand(inv.id);
  return (
    <QueueRow
      title={inv.number}
      meta={inv.business}
      badge={proformaBadge(inv)}
      sub={`Settled ${INR(inv.paid)}${payments.length > 0 ? ` · ${payments.length} payment${payments.length > 1 ? 's' : ''}` : ''}`}
      settled
    >
      <StatusChip state={inv.payStatus} kind="pay" />
      {payments.length > 0 && (
        <Button size="sm" variant="outline" icon="Eye" onClick={onView}>
          Details
        </Button>
      )}
      {can('verifyPayment') && inv.payStatus === 'Verified' && (
        <Button
          size="sm"
          variant="outline"
          icon="Archive"
          onClick={() =>
            confirm({
              title: 'Close invoice?',
              confirmLabel: 'Close invoice',
              body: `${inv.number} will be marked Closed and archived.`,
              onConfirm: () =>
                command.mutate({ action: 'close', body: { version: inv.version } }, { onSuccess: () => toast('Invoice closed'), onError: (e) => toast(e.message, 'err') }),
            })
          }
        >
          Close
        </Button>
      )}
    </QueueRow>
  );
}

export interface RecordDialogProps {
  invoice: PaymentQueueRow;
  history: readonly PaymentRecord[];
  onClose: () => void;
}

function RecordDialog({ invoice, history, onClose }: Readonly<RecordDialogProps>) {
  const toast = useToast();
  const command = useInvoiceCommand(invoice.id);
  return (
    <RecordPaymentDialog
      invoice={invoice}
      history={history}
      onClose={onClose}
      onSave={async (input) => {
        const detail = await command.mutateAsync({ action: 'payments', body: input });
        onClose();
        toast(detail.payStatus === 'Fully Paid' ? 'Marked fully paid — outstanding updated' : 'Marked partially paid — outstanding updated');
      }}
    />
  );
}
