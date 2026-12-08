'use client';

import type { OrderDetail, TallyRun } from '@cz/contracts';
import {
  cutText,
  fmtDate,
  INR,
  isPartiallyPackedMetres,
  LOCKED_LINE_STATUSES,
  PACKABLE_STATUSES,
  packingProgressLabel,
  UNTAGGABLE_STATUSES,
  unitAbbr,
  variantText,
} from '@cz/domain';
import {
  Avatar,
  Badge,
  Button,
  Callout,
  Card,
  Figure,
  Heading,
  Icon,
  type IconName,
  Inline,
  KeyValueRow,
  ListRow,
  OrderLines,
  Overline,
  ReasonBox,
  ReasonDialog,
  RuledSection,
  SectionTitle,
  Spacer,
  Split,
  Stack,
  StatusChip,
  TagBadge,
  Text,
  type TextSize,
  Timeline,
  TotalsBlock,
  useConfirm,
  useToast,
  SkeletonDetail,
} from '@cz/ui';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Fragment, type ReactNode, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, searchParams } from '@/lib/api-client';
import { useSession } from '@/lib/session-context';
import { InvoiceDrawer } from '../invoices/InvoiceDrawer';
import { PackingSlipEditor } from '../packing/PackingSlipEditor';
import { ManualInvoiceDialog } from '../tally/ManualInvoiceDialog';
import { useManualInvoice, useSyncNow } from '../tally/queries';
import { syncResult } from '../tally/TallyScreen';
import { LoadState } from '../shell/LoadState';
import { EditLinesDialog } from './EditLinesDialog';
import { PartialApprovalDialog } from './PartialApprovalDialog';
import { ProformaVerifyDialog } from './ProformaVerifyDialog';
import { useOrder, useOrderCommand } from './queries';
import { TagDialog } from './TagDialog';
import { TallyOrderCard } from './TallyOrderCard';

type Dialog = 'reject' | 'hold' | 'partial' | 'tags' | 'lines' | 'advance' | 'lr' | 'manual' | null;
type OrderDrawerKey = 'slip' | 'inv' | 'proforma' | null;
type OrderSlipView = 'slip' | 'dn';

export interface OrderDetailScreenProps {
  id: string;
  from?: string;
}

export function OrderDetailScreen({ id, from }: Readonly<OrderDetailScreenProps>) {
  const order = useOrder(id);
  return <LoadState query={order} loading={<SkeletonDetail rows={5} />}>{(o) => <OrderView order={o} from={from} />}</LoadState>;
}

function getBackPath(from: string | undefined, nav: readonly string[], customerId: string): string {
  if (from === 'requests') {
    return '/requests';
  }
  if (from === 'customers' || !nav.includes('orders')) {
    return `/customers?c=${customerId}`;
  }
  return '/orders';
}

function renderOrderNote(icon: IconName, text: ReactNode, size: TextSize = 11.5) {
  return (
    <Inline gap={6}>
      <Icon name={icon} size={13} tone="soft" />
      <Text size={size} tone="soft">
        {text}
      </Text>
    </Inline>
  );
}

function renderNoRights(roleLabel: string, what: string) {
  return renderOrderNote('Lock', `The ${roleLabel} role cannot ${what} orders.`, 12);
}

function useOrderActionRunner(
  order: OrderDetail,
  command: ReturnType<typeof useOrderCommand>,
  setDialog: (d: Dialog) => void,
) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [running, setRunning] = useState<string | null>(null);
  const busy = running !== null || command.isPending;

  const run = async (input: Parameters<typeof command.mutate>[0], message: string, key: string = input.action) => {
    if (busy) return;
    setRunning(key);
    try {
      const currentVersion = 'version' in input.body && typeof input.body.version === 'number' ? input.body.version : order.version;
      let freshVersion = currentVersion;
      try {
        const fresh = await api.get<OrderDetail>(`/v1/orders/${order.id}`);
        freshVersion = fresh.version;
      } catch {
        // fallback to currentVersion
      }
      const updatedBody = { ...input.body, version: freshVersion };
      await command.mutateAsync({
        action: input.action,
        body: updatedBody,
      } as Parameters<typeof command.mutateAsync>[0]);
      setDialog(null);
      toast(message);
    } catch (error: unknown) {
      void queryClient.invalidateQueries({ queryKey: ['orders', 'detail', order.id] });
      toast(error instanceof Error ? error.message : 'Action failed', 'err');
    } finally {
      setRunning(null);
    }
  };

  return { running, busy, run };
}

// Set true to re-enable app-side office invoice copies, manual invoice entry, and app-side packing slip creation.
const ALLOW_APP_INVOICE_ACTIONS = false;
const ALLOW_APP_SLIP_ACTIONS = false;

function OrderTallyBanner({
  nav,
  tallySync,
  canVerifyPayment,
  onManual,
}: Readonly<{
  nav: readonly string[];
  tallySync: { busy: boolean; offline: boolean; start: () => Promise<unknown> };
  canVerifyPayment: boolean;
  onManual: () => void;
}>) {
  const toast = useToast();
  return (
    <Inline gap={8}>
      {renderOrderNote(
        'RefreshCcwDot',
        'The GST invoice is raised in Tally — the next sync pulls it and moves this order to Invoice Generated.',
      )}
      {nav.includes('tally') && (
        <Button
          size="sm"
          variant="outline"
          icon="RefreshCcwDot"
          disabled={tallySync.busy}
          onClick={() => tallySync.start().catch((error: Error) => toast(error.message, 'err'))}
        >
          Sync with Tally now
        </Button>
      )}
      {nav.includes('tally') && tallySync.offline && (
        <Text size={11} tone="soft">
          Connector offline — the sync runs when the Tally PC is back
        </Text>
      )}
      {ALLOW_APP_INVOICE_ACTIONS && canVerifyPayment && (
        <Button size="sm" variant="ghost" icon="PenLine" onClick={onManual}>
          Enter invoice manually
        </Button>
      )}
    </Inline>
  );
}

function InvoiceSlipButton({
  slip,
  copy,
  busy,
  running,
  onShow,
  onRun,
}: Readonly<{
  slip: OrderDetail['slips'][number];
  copy: OrderDetail['documents'][number] | undefined;
  busy: boolean;
  running: string | null;
  onShow: (id: string) => void;
  onRun: (slip: OrderDetail['slips'][number]) => void;
}>) {
  if (copy) {
    return (
      <Button variant="outline" icon="ReceiptIndianRupee" onClick={() => onShow(copy.id)}>
        {`Invoice copy for ${slip.ref}`}
      </Button>
    );
  }
  return (
    <Button
      icon="ReceiptIndianRupee"
      disabled={busy}
      busy={running === `invoice-copies:${slip.id}`}
      onClick={() => onRun(slip)}
    >
      {`Generate invoice copy for ${slip.ref}`}
    </Button>
  );
}

function OrderApprovedActions({
  slips,
  canDispatch,
  canApprove,
  canAddSlip,
  newSlip,
  onShowSlip,
  onHold,
  onReject,
  noRights,
}: Readonly<{
  slips: OrderDetail['slips'];
  canDispatch: boolean;
  canApprove: boolean;
  canAddSlip: boolean;
  newSlip: () => void;
  onShowSlip: (id: string) => void;
  onHold: () => void;
  onReject: () => void;
  noRights: (what: string) => ReactNode;
}>): ReactNode {
  if (!canDispatch && !canApprove) return noRights('progress');
  return (
    <>
      {canAddSlip && (
        <Button icon="PackageOpen" onClick={newSlip}>
          Fill packing slip
        </Button>
      )}
      {!canAddSlip && !slips.length && renderOrderNote('RefreshCcwDot', 'Delivery notes and packing slips are raised in Tally — the next sync pulls them here automatically.')}
      {slips.map((slip) => (
        <Button key={slip.id} variant="outline" icon="FileText" onClick={() => onShowSlip(slip.id)}>
          {`Open ${slip.ref}`}
        </Button>
      ))}
      {canApprove && (
        <>
          <Button variant="outline" icon="PauseCircle" onClick={onHold}>
            Put on hold
          </Button>
          <Button variant="destructive" icon="XCircle" onClick={onReject}>
            Reject order
          </Button>
        </>
      )}
    </>
  );
}

function OrderPackedActions({
  proforma,
  canDispatch,
  canVerifyPayment,
  invoicing,
  noRights,
  proformaSlipButtons,
  noSlipNote,
  addSlipButton,
}: Readonly<{
  proforma: boolean;
  canDispatch: boolean;
  canVerifyPayment: boolean;
  invoicing: ReactNode;
  noRights: (verb: string) => ReactNode;
  proformaSlipButtons: () => ReactNode;
  noSlipNote: ReactNode;
  addSlipButton: ReactNode;
}>) {
  if (!proforma) return canDispatch || canVerifyPayment ? invoicing : noRights('invoice');
  if (!canVerifyPayment) return noRights('invoice');
  return (
    <>
      {proformaSlipButtons()}
      {noSlipNote}
      {addSlipButton}
    </>
  );
}

function OrderStatusActions({
  status,
  hasCompletedSlip,
  canClose,
  packed,
  ordered,
  can,
  busy,
  running,
  version,
  approvalSet,
  invoicing,
  renderApprovedActions,
  renderPackedActions,
  proformaSlipButtons,
  invoiceSlipButtons,
  addSlipButton,
  noRights,
  run,
  setDialog,
  confirm,
}: Readonly<{
  status: string;
  hasCompletedSlip: boolean;
  canClose: boolean;
  packed: number;
  ordered: number;
  can: (perm: 'approve' | 'dispatch' | 'verifyPayment') => boolean;
  busy: boolean;
  running: string | null;
  version: { version: number };
  approvalSet: ReactNode;
  invoicing: ReactNode;
  renderApprovedActions: () => ReactNode;
  renderPackedActions: () => ReactNode;
  proformaSlipButtons: () => ReactNode;
  invoiceSlipButtons: (withEdit?: boolean) => ReactNode;
  addSlipButton: ReactNode;
  noRights: (verb: string) => ReactNode;
  run: (req: { action: 'resume' | 'close' | 're-request'; body: { version: number } }, msg: string) => void;
  setDialog: (d: 'hold' | 'reject' | 'advance' | 'lr') => void;
  confirm: (opts: { title: string; confirmLabel: string; body: string; onConfirm: () => void }) => void;
}>): ReactNode {
  const closeBody =
    packed > 0 && ordered > 0 && packed < ordered
      ? `Packed ${packed} of ${ordered} m. Closing marks this order complete with the packed quantity and stops further packing.`
      : 'Close after packing/fulfilment is complete. The order becomes read-only.';
  const closeButton = (variant: 'primary' | 'outline') => (
    <Button
      variant={variant}
      icon="Archive"
      disabled={busy}
      busy={running === 'close'}
      onClick={() =>
        confirm({
          title: 'Close order?',
          confirmLabel: 'Close order',
          body: closeBody,
          onConfirm: () => run({ action: 'close', body: version }, 'Order closed'),
        })
      }
    >
      Close order
    </Button>
  );
  switch (status) {
    case 'Pending Approval':
      return can('approve') ? approvalSet : noRights('approve');
    case 'On Hold':
      if (!can('approve')) return noRights('approve');
      return (
        <>
          <Button icon="Play" disabled={busy} busy={running === 'resume'} onClick={() => run({ action: 'resume', body: version }, 'Order resumed for approval')}>
            Resume approval
          </Button>
          <Button variant="destructive" icon="XCircle" onClick={() => setDialog('reject')}>
            Reject order
          </Button>
        </>
      );
    case 'Approved':
      return renderApprovedActions();
    case 'Packed': {
      const base = renderPackedActions();
      return can('verifyPayment') && hasCompletedSlip && canClose ? (
        <>
          {base}
          {closeButton('outline')}
        </>
      ) : (
        base
      );
    }
    case 'Proforma Invoice':
      if (!can('verifyPayment')) return noRights('confirm payment on');
      return (
        <>
          <Button icon="BadgeCheck" onClick={() => setDialog('advance')}>
            Record payment receipt
          </Button>
          {proformaSlipButtons()}
          {addSlipButton}
        </>
      );
    case 'Payment Confirmed': {
      if (!can('dispatch') && !can('verifyPayment')) return noRights('invoice');
      return (
        <>
          {invoicing}
          {can('verifyPayment') && hasCompletedSlip && canClose && closeButton('outline')}
        </>
      );
    }
    case 'Invoice Generated':
      if (!can('dispatch') && !can('verifyPayment')) return noRights('dispatch');
      return (
        <>
          {can('dispatch') && (
            <Button icon="Truck" onClick={() => setDialog('lr')}>
              Enter LR number (Tally)
            </Button>
          )}
          {can('verifyPayment') && canClose && closeButton('outline')}
          {invoiceSlipButtons(true)}
          {addSlipButton}
        </>
      );
    case 'Dispatched':
      if (!can('verifyPayment')) return noRights('close');
      return (
        <>
          {canClose
            ? closeButton('primary')
            : renderOrderNote(
                'Info',
                'Packed below 80% — pack at least 80% of ordered metres before manual close.',
              )}
          {invoiceSlipButtons(true)}
        </>
      );
    case 'Rejected':
      if (!can('approve')) return noRights('approve');
      return (
        <>
          <Button
            icon="RotateCcw"
            disabled={busy}
            busy={running === 're-request'}
            onClick={() => run({ action: 're-request', body: version }, 'Order re-requested — awaiting approval')}
          >
            Re-request
          </Button>
          <Button variant="outline" icon="PauseCircle" onClick={() => setDialog('hold')}>
            Put on hold
          </Button>
        </>
      );
    default:
      return (
        <Text size={12} tone="soft">
          No further actions — order is {status.toLowerCase()}.
        </Text>
      );
  }
}

function isOrderPartiallyPacked(o: OrderDetail, ordered: number, packed: number): boolean {
  if (packed <= 0) return false;
  if (o.fullyPacked !== undefined) return !o.fullyPacked;
  return isPartiallyPackedMetres(ordered, packed);
}

function OrderHeaderBar({
  order: o,
  proforma,
  tags,
  canTag,
  tallyInvoice,
  onBack,
  onEditTags,
}: Readonly<{
  order: OrderDetail;
  proforma: boolean;
  tags: string[];
  canTag: boolean;
  tallyInvoice: OrderDetail['documents'][number] | undefined;
  onBack: () => void;
  onEditTags: () => void;
}>) {
  const ordered = sumOrderedMetres(o.lines);
  const packed = Math.round(o.slips.filter((s) => s.status === 'Completed').reduce((sum, s) => sum + s.metres, 0) * 100) / 100;
  const partiallyPacked = isOrderPartiallyPacked(o, ordered, packed) && !['Closed', 'Cancelled', 'Rejected'].includes(o.status);
  return (
    <Inline gap={10}>
      <Button variant="ghost" size="sm" icon="ArrowLeft" onClick={onBack}>
        All orders
      </Button>
      <Heading>{o.ref}</Heading>
      {o.lr && <Badge tone="info">LR {o.lr}</Badge>}
      {o.status === 'Packed' && partiallyPacked ? (
        <Badge tone="warn" icon="Package">Partially packed</Badge>
      ) : (
        <StatusChip state={o.status} />
      )}
      {o.status !== 'Packed' && partiallyPacked && (
        <Badge tone="warn" icon="Package">Partially packed</Badge>
      )}
      {o.status === 'Cancelled' && o.rejectReason && (
        <Badge tone="warn">{o.rejectReason}</Badge>
      )}
      {o.partial && <Badge tone="warn">Partially fulfilled</Badge>}
      <Badge tone={proforma ? 'ok' : 'mute'}>{proforma ? 'Proforma payment' : 'Normal payment'}</Badge>
      {o.placedBy !== 'Customer' && <Badge tone="info">Placed by {o.placedBy}</Badge>}
      {tags.map((tag) => (
        <TagBadge key={tag} tag={tag} />
      ))}
      {canTag && (
        <Button size="sm" variant="ghost" icon="Tag" onClick={onEditTags}>
          {tags.length ? 'Edit tags' : 'Add tag'}
        </Button>
      )}
      <Spacer />
      {tallyInvoice ? (
        <Badge tone="info">Tally invoice {tallyInvoice.ref}</Badge>
      ) : (
        o.documents.length > 0 && <Badge tone="mute">Invoice copy raised</Badge>
      )}
    </Inline>
  );
}

function notifyTallySyncResult(
  runResult: TallyRun,
  toast: (msg: string, tone: 'ok' | 'info' | 'err') => void,
) {
  if (runResult.status === 'Failed') {
    toast(syncResult(runResult), 'err');
    return;
  }
  const msg = runResult.invoices ? `${runResult.invoices} invoice(s) pulled from Tally` : 'Nothing new in Tally yet';
  const tone = runResult.invoices ? 'ok' : 'info';
  toast(msg, tone);
}

function sumOrderedMetres(lines: OrderDetail['lines']): number {
  return lines.reduce((sum, line) => sum + (line.lineStatus === 'rejected' ? 0 : line.qty), 0);
}

function buildOrderShowPath(
  pathname: string,
  from: string | undefined,
  key: OrderDrawerKey,
  value = '',
  view: OrderSlipView = 'slip',
): string {
  const extra = key ? { [key]: value, ...(key === 'slip' && view === 'dn' ? { view: 'dn' } : {}) } : {};
  return `${pathname}${searchParams({ from, ...extra })}`;
}

function renderInvoiceSlipButtons(opts: {
  completed: OrderDetail['slips'];
  documents: OrderDetail['documents'];
  busy: boolean;
  running: string | null;
  version: { version: number };
  onShow: (id: string) => void;
  onRun: (req: { action: 'invoice-copies'; body: { version: number; slipId: string } }, msg: string, key: string) => void;
  onlyPending?: boolean;
}): ReactNode {
  if (!ALLOW_APP_INVOICE_ACTIONS) return null;
  const { completed, documents, busy, running, version, onShow, onRun, onlyPending = false } = opts;
  return completed.map((slip) => {
    const copy = documents.find((d) => d.source === 'app' && d.slipId === slip.id);
    if (copy && onlyPending) return null;
    return (
      <InvoiceSlipButton
        key={slip.id}
        slip={slip}
        copy={copy}
        busy={busy}
        running={running}
        onShow={onShow}
        onRun={(targetSlip) =>
          onRun(
            { action: 'invoice-copies', body: { ...version, slipId: targetSlip.id } },
            `Invoice copy generated for ${targetSlip.ref} — office use only`,
            `invoice-copies:${targetSlip.id}`,
          )
        }
      />
    );
  });
}

function OrderApprovalButtons({
  busy,
  blocked,
  running,
  linesCount,
  orderRef,
  version,
  confirm,
  run,
  onPartial,
  onHold,
  onReject,
}: Readonly<{
  busy: boolean;
  blocked: boolean;
  running: string | null;
  linesCount: number;
  orderRef: string;
  version: { version: number };
  confirm: (opts: { title: string; confirmLabel: string; body: string; onConfirm: () => void }) => void;
  run: (req: { action: 'approve'; body: { version: number } }, msg: string) => void;
  onPartial: () => void;
  onHold: () => void;
  onReject: () => void;
}>) {
  return (
    <>
      <Button
        icon="CheckCircle2"
        disabled={busy || blocked}
        busy={running === 'approve'}
        onClick={() =>
          confirm({
            title: 'Approve order?',
            confirmLabel: 'Approve order',
            body: `All ${linesCount} line items of ${orderRef} will be approved and released for packing.`,
            onConfirm: () => run({ action: 'approve', body: version }, 'Order approved — ready for packing'),
          })
        }
      >
        Approve order
      </Button>
      <Button variant="secondary" icon="ListChecks" disabled={blocked} onClick={onPartial}>
        Partial approval
      </Button>
      <Button variant="outline" icon="PauseCircle" onClick={onHold}>
        Put on hold
      </Button>
      <Button variant="destructive" icon="XCircle" onClick={onReject}>
        Reject order
      </Button>
    </>
  );
}

function renderProformaSlipButtons(
  completed: OrderDetail['slips'],
  proformaSlipId: string | null | undefined,
  busy: boolean,
  running: string | null,
  version: { version: number },
  onRun: (req: { action: 'proforma'; body: { version: number; slipId: string } }, msg: string, key: string) => void,
): ReactNode {
  return completed.map((slip) => (
    <Button
      key={slip.id}
      icon="FileText"
      variant={proformaSlipId === slip.id ? 'outline' : 'primary'}
      disabled={busy}
      busy={running === `proforma:${slip.id}`}
      onClick={() =>
        onRun({ action: 'proforma', body: { ...version, slipId: slip.id } }, `Proforma invoice raised for ${slip.ref}`, `proforma:${slip.id}`)
      }
    >
      {`${proformaSlipId === slip.id ? 'Re-raise' : 'Raise'} proforma for ${slip.ref}`}
    </Button>
  ));
}

function slipButtonLabel(slip: OrderDetail['slips'][number]): string {
  if (!ALLOW_APP_SLIP_ACTIONS) return `View / print ${slip.ref}`;
  return slip.status === 'Completed' ? `Edit / print ${slip.ref}` : `Open ${slip.ref}`;
}

function emptySlipsText(status: OrderDetail['status'], hasTallyInvoice: boolean): string {
  if (['Invoice Generated', 'Dispatched', 'Closed'].includes(status) && hasTallyInvoice) {
    return 'Direct GST invoice raised in Tally without a packing slip.';
  }
  if (ALLOW_APP_SLIP_ACTIONS) {
    return 'No slip raised yet. Packed metres routinely differ from ordered metres — the invoice follows the slip.';
  }
  return 'No packing slip synced from Tally yet.';
}

interface OrderDocumentsCardProps {
  order: OrderDetail;
  blocked: boolean;
  buttons: ReactNode;
  canApprove: boolean;
  canAddSlip: boolean;
  completed: OrderDetail['slips'];
  onShow: (key: OrderDrawerKey, value?: string, view?: OrderSlipView) => void;
  onNewSlip: () => void;
  onPrint: (path: string) => void;
  onEditLines: () => void;
  onNotify: (msg: string) => void;
}

function OrderDocumentsCard({
  order: o,
  blocked,
  buttons,
  canApprove,
  canAddSlip,
  completed,
  onShow,
  onNewSlip,
  onPrint,
  onEditLines,
  onNotify,
}: Readonly<OrderDocumentsCardProps>) {
  return (
    <Card>
      <SectionTitle>Actions</SectionTitle>
      {blocked && (
        <Callout icon="AlertTriangle" tone="error">
          <Stack gap={4}>
            <Text size={12} weight="semi">
              This request waits on the party&apos;s ledger in Tally
            </Text>
            {o.approvalIssues.map((issue) => (
              <Text key={issue} size={12} wrap>
                {issue}
              </Text>
            ))}
          </Stack>
        </Callout>
      )}
      {o.withdrawn && (
        <Callout icon="Info">
          The customer is editing this order in their cart. It comes back to Order requests when they place it again.
        </Callout>
      )}
      {buttons && (
        <Inline gap={9} align="center">
          {buttons}
        </Inline>
      )}
      <Stack gap={10}>
        <RuledSection>
          <Overline>DOCUMENTS & EDITS</Overline>
          <Inline gap={8}>
            <Button size="sm" variant="outline" icon="Printer" onClick={() => onPrint(`/print/order/${o.id}`)}>
              Print order
            </Button>
            {canApprove && !LOCKED_LINE_STATUSES.includes(o.status) && !o.withdrawn && (
              <Button size="sm" variant="outline" icon="Pencil" onClick={onEditLines}>
                Edit order lines
              </Button>
            )}
            {o.slips
              .filter((slip) => slip.status !== 'Cancelled')
              .map((slip) => (
                <Fragment key={slip.id}>
                  <Button
                    size="sm"
                    variant="outline"
                    icon="PackageOpen"
                    onClick={() => onShow('slip', slip.id)}
                  >
                    {slipButtonLabel(slip)}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    icon="Truck"
                    onClick={() => onShow('slip', slip.id, 'dn')}
                  >
                    {`Delivery note · ${slip.ref}`}
                  </Button>
                </Fragment>
              ))}
            {canAddSlip && (
              <Button size="sm" variant="secondary" icon="Plus" onClick={onNewSlip}>
                Add packing slip
              </Button>
            )}
            {completed.map((slip) => (
              <Fragment key={slip.id}>
                <Button
                  size="sm"
                  variant="outline"
                  icon="FileText"
                  onClick={() => onShow('proforma', slip.id)}
                >
                  {`View proforma · ${slip.ref}`}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  icon="Printer"
                  onClick={() => onPrint(`/print/proforma/${o.id}?slip=${slip.id}`)}
                >
                  {`Print proforma · ${slip.ref}`}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon="Download"
                  onClick={() => {
                    onPrint(`/print/proforma/${o.id}?slip=${slip.id}&download=1`);
                    onNotify(`Proforma for ${slip.ref} ready to save as PDF`);
                  }}
                >
                  {`Download proforma · ${slip.ref}`}
                </Button>
              </Fragment>
            ))}
            {o.documents.map((d) => {
              const tally = d.source !== 'app';
              const tail = d.slipRef ? ` · ${d.slipRef}` : '';
              return (
                <Fragment key={d.id}>
                  <Button size="sm" variant="outline" icon="ReceiptIndianRupee" onClick={() => onShow('inv', d.id)}>
                    {tally ? `Tally invoice ${d.ref}` : `Review / edit copy${tail}`}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    icon="Printer"
                    onClick={() => onPrint(`/print/invoice/${d.id}`)}
                  >
                    {tally ? `Print ${d.ref}` : `Print copy${tail}`}
                  </Button>
                </Fragment>
              );
            })}
            {!o.documents.length && (
              <Text size={11.5} tone="faint">
                Invoice documents appear once synced from Tally or raised on this order.
              </Text>
            )}
          </Inline>
        </RuledSection>
        {o.status === 'Rejected' && (
          <ReasonBox tone="rejected" label="Rejection reason:">
            {o.rejectReason}
          </ReasonBox>
        )}
        {o.status === 'Cancelled' && o.rejectReason && (
          <ReasonBox tone="rejected" label="Cancellation reason:">
            {o.rejectReason}
          </ReasonBox>
        )}
        {o.status === 'On Hold' && (
          <ReasonBox tone="hold" label="On hold:">
            {o.holdReason}
          </ReasonBox>
        )}
      </Stack>
    </Card>
  );
}

interface OrderPackingSlipsCardProps {
  order: OrderDetail;
  tallyInvoice: OrderDetail['documents'][number] | undefined;
  canAddSlip: boolean;
  ordered: number;
  packed: number;
  onShowSlip: (id: string) => void;
  onNewSlip: () => void;
}

function OrderPackingSlipsCard({
  order: o,
  tallyInvoice,
  canAddSlip,
  ordered,
  packed,
  onShowSlip,
  onNewSlip,
}: Readonly<OrderPackingSlipsCardProps>) {
  return (
    <Card>
      <SectionTitle right={o.cutLength ? <Badge tone="mute">Cut {o.cutLength} m</Badge> : undefined}>
        Packing slips
      </SectionTitle>
      <Stack gap={9}>
        {o.slips.length === 0 ? (
          <Text size={12} tone="soft" leading="relaxed" block>
            {emptySlipsText(o.status, Boolean(tallyInvoice))}
          </Text>
        ) : (
          <div>
            {o.slips.map((slip) => {
              const tallyDnPart = slip.tallyDnNumber ? ` · Tally DN ${slip.tallyDnNumber}` : '';
              return (
                <ListRow
                  key={slip.id}
                  icon="PackageOpen"
                  title={`${slip.ref} · ${slip.packingType}`}
                  sub={`${fmtDate(slip.date)} · ${slip.pieces} pcs${tallyDnPart}`}
                  onClick={() => onShowSlip(slip.id)}
                  right={
                    <Stack gap={3} align="end">
                      <Figure weight="bold" size={12.5}>{`${slip.metres} m`}</Figure>
                      {slip.status === 'Cancelled' ? (
                        <Inline gap={4}>
                          <StatusChip state="Cancelled" />
                          {slip.cancelReason && <Badge tone="warn">{slip.cancelReason}</Badge>}
                        </Inline>
                      ) : (
                        <Badge tone={slip.status === 'Completed' ? 'ok' : 'warn'}>{slip.status}</Badge>
                      )}
                    </Stack>
                  }
                />
              );
            })}
          </div>
        )}
        {canAddSlip && (
          <Inline>
            <Button size="sm" variant="outline" icon={o.slips.length ? 'Plus' : 'PackageOpen'} onClick={onNewSlip}>
              {o.slips.length ? 'Add another packing slip' : 'Fill packing slip'}
            </Button>
          </Inline>
        )}
      </Stack>
      {packed > 0 && (
        <RuledSection dashed>
          <Stack gap={4}>
            <Inline justify="between">
              <Text size={12.5} tone="mid">{`Ordered ${ordered} m · Packed`}</Text>
              <Figure
                weight="bold"
                size={12.5}
                tone={isOrderPartiallyPacked(o, ordered, packed) ? 'pending' : 'success'}
              >
                {ordered > 0
                  ? `${packed} m (${packingProgressLabel(ordered, packed, o.fullyPacked)})`
                  : `${packed} m`}
              </Figure>
            </Inline>
            {o.slips.some((s) => s.status === 'Completed') && (o.payMode === 'Proforma' || Math.abs(o.proformaDue - o.totals.total) > 0.5) && (
              <Inline justify="between">
                <Text size={11.5} tone="soft">{`Payable on packed qty (${packed} m)`}</Text>
                <Figure weight="semi" size={12}>{INR(o.proformaDue)}</Figure>
              </Inline>
            )}
          </Stack>
        </RuledSection>
      )}
    </Card>
  );
}

interface OrderDialogsProps {
  order: OrderDetail;
  dialog: Dialog;
  busy: boolean;
  version: { version: number };
  slipParam: string | null;
  viewParam: OrderSlipView;
  invoiceParam: string | null;
  proformaParam: string | null;
  setDialog: (d: Dialog) => void;
  run: ReturnType<typeof useOrderActionRunner>['run'];
  command: ReturnType<typeof useOrderCommand>;
  manualInvoice: ReturnType<typeof useManualInvoice>;
  show: (key: OrderDrawerKey, value?: string, view?: OrderSlipView) => void;
  toast: ReturnType<typeof useToast>;
}

function OrderDialogs({
  order: o,
  dialog,
  busy,
  version,
  slipParam,
  viewParam,
  invoiceParam,
  proformaParam,
  setDialog,
  run,
  command,
  manualInvoice,
  show,
  toast,
}: Readonly<OrderDialogsProps>) {
  return (
    <>
      {dialog === 'reject' && (
        <ReasonDialog
          title="Reject order"
          icon="XCircle"
          label="Reason shared with the customer"
          cta="Reject order"
          danger
          busy={busy}
          onClose={() => setDialog(null)}
          onDone={(reason) => run({ action: 'reject', body: { ...version, reason } }, 'Order rejected')}
        />
      )}
      {dialog === 'hold' && (
        <ReasonDialog
          title="Put order on hold"
          icon="PauseCircle"
          label="Hold reason (visible to customer & agent)"
          cta="Put on hold"
          busy={busy}
          onClose={() => setDialog(null)}
          onDone={(reason) => run({ action: 'hold', body: { ...version, reason } }, 'Order put on hold')}
        />
      )}
      {dialog === 'partial' && (
        <PartialApprovalDialog
          order={o}
          busy={busy}
          onClose={() => setDialog(null)}
          onConfirm={(lines, allRejected) =>
            run(
              { action: 'partial-approve', body: { ...version, lines } },
              allRejected ? 'All lines rejected — order rejected' : 'Partially fulfilled — ready items released',
            )
          }
        />
      )}
      {dialog === 'tags' && (
        <TagDialog
          order={o}
          busy={busy}
          onClose={() => setDialog(null)}
          onSave={(next) =>
            run(
              { action: 'tags', body: { ...version, tags: next } },
              next.length ? `Tags saved — ${next.join(', ')}` : 'Tags cleared',
            )
          }
        />
      )}
      {dialog === 'lines' && (
        <EditLinesDialog
          order={o}
          onClose={() => setDialog(null)}
          onSave={async (input) => {
            await command.mutateAsync({ action: 'lines', body: input });
            setDialog(null);
            toast('Order updated');
          }}
        />
      )}
      {dialog === 'advance' && (
        <ProformaVerifyDialog
          order={o}
          onClose={() => setDialog(null)}
          onSave={async (input) => {
            await command.mutateAsync({ action: 'advance', body: input });
            setDialog(null);
            toast('Advance payment confirmed — order moves to packing');
          }}
        />
      )}
      {dialog === 'lr' && (
        <ReasonDialog
          title="Enter LR number from Tally"
          icon="Truck"
          label="LR / docket number"
          cta="Mark dispatched"
          placeholder="e.g. TN-LR-448120"
          requiredMessage="Enter the LR number"
          busy={busy}
          onClose={() => setDialog(null)}
          onDone={(lr) => run({ action: 'dispatch', body: { ...version, lr } }, `LR ${lr} recorded — order dispatched`)}
        />
      )}
      {dialog === 'manual' && (
        <ManualInvoiceDialog
          order={{ id: o.id, ref: o.ref }}
          onClose={() => setDialog(null)}
          onSave={async (input) => {
            await manualInvoice.mutateAsync(input);
            setDialog(null);
            toast(`Invoice ${input.number} entered — ${o.ref} moves on`);
          }}
        />
      )}
      {slipParam && (slipParam !== 'new' || ALLOW_APP_SLIP_ACTIONS) && (
        <PackingSlipEditor
          slipId={slipParam === 'new' ? null : slipParam}
          orderId={o.id}
          initialView={viewParam}
          onViewChange={(next) => show('slip', slipParam, next)}
          onSaved={(slip) => show('slip', slip.id, viewParam)}
          onClose={() => show(null)}
        />
      )}
      {invoiceParam && <InvoiceDrawer id={invoiceParam} onClose={() => show(null)} />}
      {proformaParam && <InvoiceDrawer proformaOrderId={o.id} slipId={proformaParam} initialMode="proforma" onClose={() => show(null)} />}
    </>
  );
}

export interface OrderViewProps {
  order: OrderDetail;
  from?: string;
}

function OrderView({ order: o, from }: Readonly<OrderViewProps>) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { can, nav, roleLabel } = useSession();
  const toast = useToast();
  const confirm = useConfirm();
  const command = useOrderCommand(o.id);
  const manualInvoice = useManualInvoice();
  const tallySync = useSyncNow((runResult) => notifyTallySyncResult(runResult, toast));
  const [dialog, setDialog] = useState<Dialog>(null);
  const proforma = o.payMode === 'Proforma';
  const scheduled = o.deliveryMode === 'Scheduled Delivery';
  const tags = o.tags ?? [];
  const canTag = (can('approve') || can('dispatch')) && !UNTAGGABLE_STATUSES.includes(o.status);
  const version = { version: o.version };
  const completed = o.slips.filter((slip) => slip.status === 'Completed');
  const tallyInvoice = o.documents.find((d) => d.source !== 'app');
  const canAddSlip = ALLOW_APP_SLIP_ACTIONS && can('dispatch') && PACKABLE_STATUSES.includes(o.status);
  const ordered = sumOrderedMetres(o.lines);
  const packed = Math.round(o.slips.filter((slip) => slip.status !== 'Cancelled').reduce((sum, slip) => sum + slip.metres, 0) * 100) / 100;
  // Tally's party master is incomplete, so the approval would be refused. The office is told what to fix there.
  const blocked = o.approvalIssues.length > 0;

  // The slip editor and invoice drawer follow the address, as on their own screens; `from` keeps the way back.
  const show = (key: OrderDrawerKey, value = '', view: OrderSlipView = 'slip') =>
    router.replace(buildOrderShowPath(pathname, from, key, value, view), { scroll: false });
  const slipParam = params.get('slip');
  const viewParam: OrderSlipView = params.get('view') === 'dn' ? 'dn' : 'slip';
  const invoiceParam = params.get('inv');
  const proformaParam = params.get('proforma');
  const newSlip = () => show('slip', 'new');
  const print = (path: string) => window.open(path, '_blank');

  const { running, busy, run } = useOrderActionRunner(o, command, setDialog);

  const note = renderOrderNote;
  const noRights = (what: string) => renderNoRights(roleLabel, what);
  const noSlipNote =
    !completed.length &&
    note(
      'Info',
      ALLOW_APP_SLIP_ACTIONS
        ? 'No completed packing slip yet — documents are raised against a completed slip.'
        : 'Delivery notes and packing slips are raised in Tally — the next sync pulls them here automatically.',
    );
  // The GST invoice is raised in Tally; the sync pulls it and moves the order on, or finance types it in while Tally is out of reach.
  const tallyNote = completed.length > 0 && (
    <OrderTallyBanner
      nav={nav}
      tallySync={tallySync}
      canVerifyPayment={can('verifyPayment')}
      onManual={() => setDialog('manual')}
    />
  );
  const addSlipButton = canAddSlip && (
    <Button variant="secondary" icon="Plus" onClick={newSlip}>
      {o.slips.length ? 'Add another packing slip' : 'Fill packing slip'}
    </Button>
  );

  // Proformas and invoice copies belong to a completed packing slip, so these follow the slips rather than the order stage.
  const invoiceSlipButtons = (onlyPending = false) =>
    renderInvoiceSlipButtons({
      completed,
      documents: o.documents,
      busy,
      running,
      version,
      onShow: (id) => show('inv', id),
      onRun: run,
      onlyPending,
    });
  const proformaSlipButtons = () =>
    renderProformaSlipButtons(completed, o.proformaSlipId, busy, running, version, run);
  const invoicing = (
    <>
      {invoiceSlipButtons()}
      {noSlipNote}
      {tallyNote}
      {addSlipButton}
    </>
  );

  const approvalSet = (
    <OrderApprovalButtons
      busy={busy}
      blocked={blocked}
      running={running}
      linesCount={o.lines.length}
      orderRef={o.ref}
      version={version}
      confirm={confirm}
      run={run}
      onPartial={() => setDialog('partial')}
      onHold={() => setDialog('hold')}
      onReject={() => setDialog('reject')}
    />
  );

  const renderApprovedActions = (): ReactNode => (
    <OrderApprovedActions
      slips={o.slips}
      canDispatch={can('dispatch')}
      canApprove={can('approve')}
      canAddSlip={canAddSlip}
      newSlip={newSlip}
      onShowSlip={(id) => show('slip', id)}
      onHold={() => setDialog('hold')}
      onReject={() => setDialog('reject')}
      noRights={noRights}
    />
  );

  const renderPackedActions = (): ReactNode => (
    <OrderPackedActions
      proforma={Boolean(proforma)}
      canDispatch={can('dispatch')}
      canVerifyPayment={can('verifyPayment')}
      invoicing={invoicing}
      noRights={noRights}
      proformaSlipButtons={proformaSlipButtons}
      noSlipNote={noSlipNote}
      addSlipButton={addSlipButton}
    />
  );

  const buttons = o.withdrawn ? null : (
    <OrderStatusActions
      status={o.status}
      hasCompletedSlip={completed.length > 0}
      canClose={o.canClose ?? (o.status === 'Dispatched' && Boolean(o.fullyPacked))}
      packed={packed}
      ordered={ordered}
      can={can}
      busy={busy}
      running={running}
      version={version}
      approvalSet={approvalSet}
      invoicing={invoicing}
      renderApprovedActions={renderApprovedActions}
      renderPackedActions={renderPackedActions}
      proformaSlipButtons={proformaSlipButtons}
      invoiceSlipButtons={invoiceSlipButtons}
      addSlipButton={addSlipButton}
      noRights={noRights}
      run={run}
      setDialog={setDialog}
      confirm={confirm}
    />
  );
  // "All orders" returns to the screen the order was opened from, as in the prototype.
  const back = getBackPath(from, nav, o.customer.id);

  return (
    <Stack gap={12}>
      <OrderHeaderBar
        order={o}
        proforma={proforma}
        tags={tags}
        canTag={canTag}
        tallyInvoice={tallyInvoice}
        onBack={() => router.push(back)}
        onEditTags={() => setDialog('tags')}
      />
      <Split ratio={[1.65, 1]} align="start">
        <Stack gap={12}>
          {o.partial && (
            <Callout icon="ListChecks" tone="pending">
              Partially fulfilled — ready line items approved for packing; held back items rejected.
            </Callout>
          )}
          <OrderLines
            title="Line items"
            lines={o.lines.map((line) => ({
              key: line.id,
              name: line.name,
              detail: [variantText(line), line.shortNo, cutText(line, line.unit)].filter(Boolean).join(' · '),
              rate: `${line.qty} ${unitAbbr(line.unit)} × ${INR(line.price)}`,
              amount: INR(line.qty * line.price),
              rejectReason: line.lineStatus === 'rejected' ? line.rejectReason : null,
            }))}
            // The order carries no tax unless the office typed one; only then does the split show.
            footer={<TotalsBlock totals={o.totals} hideTax={!o.totals.gst} />}
          />
          <OrderDocumentsCard
            order={o}
            blocked={blocked}
            buttons={buttons}
            canApprove={can('approve')}
            canAddSlip={canAddSlip}
            completed={completed}
            onShow={show}
            onNewSlip={newSlip}
            onPrint={print}
            onEditLines={() => setDialog('lines')}
            onNotify={(msg) => toast(msg)}
          />
        </Stack>
        <Stack gap={12}>
          <Card>
            <SectionTitle>Customer & agent</SectionTitle>
            <div>
              <ListRow
                leading={<Avatar name={o.customer.business} />}
                title={o.customer.business}
                sub={`${o.customer.contact} · ${o.customer.mobile}`}
              />
              {o.agent ? (
                <ListRow
                  leading={<Avatar name={o.agent.name} />}
                  title={o.agent.name}
                  sub={`Agent · ${o.agent.territory}`}
                  divider={false}
                />
              ) : (
                <ListRow icon="Users" title="Direct party" sub="No agent — billed by Centuary directly" divider={false} />
              )}
            </div>
            <KeyValueRow label="GST no." value={o.bookedGstNo || '—'} />
            <KeyValueRow label="Phone" value={o.bookedMobile || '—'} />
            <KeyValueRow label="Ship to" value={o.customer.address} divider={false} />
          </Card>
          <Card>
            <SectionTitle>Dates</SectionTitle>
            {/* The request date never moves; the order date is the approval that made the order, and the delivery day is what the party asked for. */}
            <KeyValueRow label="Requested on" value={fmtDate(o.placedAt)} />
            <KeyValueRow
              label="Order date"
              value={o.orderedAt ? fmtDate(o.orderedAt) : <Text size={12} tone="soft">Set when the request is approved</Text>}
              divider={false}
            />
          </Card>
          <Card>
            <SectionTitle>Fulfilment details</SectionTitle>
            <KeyValueRow
              label="Delivery type"
              value={
                <Inline gap={6} nowrap>
                  <Icon name={scheduled ? 'CalendarClock' : 'Zap'} size={13} tone="primary" />
                  {o.deliveryMode}
                </Inline>
              }
            />
            {o.deliveryDate && <KeyValueRow label="Scheduled dispatch" value={fmtDate(o.deliveryDate)} />}
            {o.expectedDelivery && <KeyValueRow label="Expected delivery" value={fmtDate(o.expectedDelivery)} />}
            {o.transport && <KeyValueRow label="Transport" value={o.transport} />}
            {o.deliveryPlace && <KeyValueRow label="Delivery place" value={o.deliveryPlace} />}
            {o.remarks && <KeyValueRow label="Customer remarks" value={o.remarks} divider={false} />}
          </Card>
          <TallyOrderCard order={o} />
          <OrderPackingSlipsCard
            order={o}
            tallyInvoice={tallyInvoice}
            canAddSlip={canAddSlip}
            ordered={ordered}
            packed={packed}
            onShowSlip={(id) => show('slip', id)}
            onNewSlip={newSlip}
          />
          <Card>
            <SectionTitle>Order timeline</SectionTitle>
            <Timeline
              steps={o.timeline.map((step) => {
                const partialNote = 'Partially fulfilled — ready items released';
                const hasPartial = step.state === 'Approved' && o.partial;
                const notes = hasPartial
                  ? Array.from(new Set([...(step.notes ?? []), partialNote]))
                  : step.notes;
                const entries = step.noteEntries ?? (step.notes ?? []).map((text) => ({ text, at: null }));
                const noteEntries =
                  hasPartial && !entries.some((e) => e.text === partialNote)
                    ? [...entries, { text: partialNote, at: step.at ?? null }]
                    : entries;
                return {
                  ...step,
                  at: step.at ?? undefined,
                  notes,
                  noteEntries,
                };
              })}
            />
          </Card>
        </Stack>
      </Split>
      <OrderDialogs
        order={o}
        dialog={dialog}
        busy={busy}
        version={version}
        slipParam={slipParam}
        viewParam={viewParam}
        invoiceParam={invoiceParam}
        proformaParam={proformaParam}
        setDialog={setDialog}
        run={run}
        command={command}
        manualInvoice={manualInvoice}
        show={show}
        toast={toast}
      />
    </Stack>
  );
}
