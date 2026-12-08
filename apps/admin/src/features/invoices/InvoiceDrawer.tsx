'use client';

import type { InvoiceDetail, ProformaDetail } from '@cz/contracts';
import { fmtDate, fmtDT, INR } from '@cz/domain';
import {
  Badge,
  Button,
  Drawer,
  Icon,
  Inline,
  InvoicePad,
  ListRow,
  SectionTitle,
  SegmentedControl,
  Spacer,
  Stack,
  StatusChip,
  Text,
  useToast,
  SkeletonDetail,
} from '@cz/ui';
import { useState } from 'react';
import { useSession } from '@/lib/session-context';
import { LoadState } from '../shell/LoadState';
import { InvoiceEditDialog } from './InvoiceEditDialog';
import { useInvoice, useInvoiceCommand, useProformaDetail } from './queries';

export type InvoiceDrawerMode = 'invoice' | 'proforma';

export interface InvoiceDrawerProps {
  id?: string | null;
  proformaOrderId?: string | null;
  proformaId?: string | null;
  slipId?: string | null;
  initialMode?: InvoiceDrawerMode;
  onClose: () => void;
}

const MODE_OPTIONS: { key: InvoiceDrawerMode; label: string }[] = [
  { key: 'invoice', label: 'Tax Invoice' },
  { key: 'proforma', label: 'Proforma Invoice' },
];

export function InvoiceDrawer({ id, proformaOrderId, proformaId, slipId, initialMode, onClose }: Readonly<InvoiceDrawerProps>) {
  const defaultMode: InvoiceDrawerMode = initialMode ?? (id ? 'invoice' : 'proforma');
  const targetKey = `${id ?? ''}:${proformaOrderId ?? ''}:${proformaId ?? ''}:${slipId ?? ''}:${defaultMode}`;
  const [modeState, setModeState] = useState<{ targetKey: string; mode: InvoiceDrawerMode }>({
    targetKey,
    mode: defaultMode,
  });
  const mode = modeState.targetKey === targetKey ? modeState.mode : defaultMode;
  const setMode = (next: InvoiceDrawerMode) => setModeState({ targetKey, mode: next });

  const invoice = useInvoice(id ?? null);
  const initialProforma = useProformaDetail(!id ? (proformaOrderId ?? proformaId ?? null) : null, slipId ?? null, proformaId ?? null);

  const activeOrderId = proformaOrderId ?? invoice.data?.order.id ?? null;
  const activeSlipId = slipId ?? invoice.data?.defaultSlipId ?? initialProforma.data?.slipId ?? null;
  const activeInvoiceId = id ?? initialProforma.data?.tallyInvoiceId ?? null;

  const switchedProforma = useProformaDetail(mode === 'proforma' && id ? activeOrderId : null, activeSlipId, proformaId ?? null);
  const switchedInvoice = useInvoice(mode === 'invoice' && !id ? activeInvoiceId : null);

  if (mode === 'proforma') {
    const query = id ? switchedProforma : initialProforma;
    return (
      <LoadState query={query} loading={<SkeletonDetail rows={4} />}>
        {(pf) => (
          <ProformaView
            proforma={pf}
            canSwitchToInvoice={Boolean(id || pf.tallyInvoiceId)}
            onSwitchMode={() => setMode('invoice')}
            onClose={onClose}
          />
        )}
      </LoadState>
    );
  }

  const query = id ? invoice : switchedInvoice;
  return (
    <LoadState query={query} loading={<SkeletonDetail rows={4} />}>
      {(inv) => (
        <InvoiceView
          invoice={inv}
          canSwitchToProforma={Boolean(proformaOrderId || inv.hasProforma)}
          onSwitchMode={() => setMode('proforma')}
          onClose={onClose}
        />
      )}
    </LoadState>
  );
}

interface InvoiceViewProps {
  invoice: InvoiceDetail;
  canSwitchToProforma: boolean;
  onSwitchMode: () => void;
  onClose: () => void;
}

function InvoiceView({ invoice: inv, canSwitchToProforma, onSwitchMode, onClose }: Readonly<InvoiceViewProps>) {
  const { can } = useSession();
  const toast = useToast();
  const command = useInvoiceCommand(inv.id);
  const [editing, setEditing] = useState(false);
  const tally = inv.source !== 'app';
  const open = (download: boolean) => window.open(`/print/invoice/${inv.id}${download ? '?download=1' : ''}`, '_blank');
  const variance = inv.fromPacking && inv.asOrdered !== inv.figures.goods ? inv.asOrdered : null;

  return (
    <Drawer
      title={tally ? `Invoice ${inv.ref}` : `Invoice copy · ${inv.order.ref}`}
      sub={
        tally
          ? `Order ${inv.order.ref} · ${fmtDate(inv.date)} · synced from Tally`
          : `${fmtDate(inv.date)} · office copy for drafting — the numbered GST invoice is issued from Tally`
      }
      width={880}
      onClose={onClose}
      footer={
        <>
          <StatusChip state={inv.payStatus} kind="pay" />
          <Spacer />
          {canSwitchToProforma && (
            <Button variant="ghost" icon="FileText" onClick={onSwitchMode}>
              View Proforma
            </Button>
          )}
          {can('verifyPayment') && (
            <Button variant="ghost" icon="Pencil" onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
          <Button
            variant="outline"
            icon="Download"
            onClick={() => {
              open(true);
              toast('Invoice ready to save as PDF');
            }}
          >
            Download
          </Button>
          <Button icon="Printer" onClick={() => open(false)}>
            Print
          </Button>
        </>
      }
    >
      <Stack gap={12}>
        <Inline gap={8} align="center">
          <Badge tone={inv.fromPacking ? 'ok' : 'warn'}>{inv.fromPacking ? 'Built from packing slip' : 'Built from order lines'}</Badge>
          {inv.figures.proformaPct > 0 && <Badge tone="info">Proforma {inv.figures.proformaPct}%</Badge>}
          {inv.edited && (
            <Inline gap={5} nowrap>
              <Icon name="Pencil" size={12} tone="pending" />
              <Text size={11.5} tone="pending">
                Edited {fmtDT(inv.edited.at)}
              </Text>
            </Inline>
          )}
          {inv.needsReview && <Badge tone="warn">Packing slip changed since this edit</Badge>}
          {canSwitchToProforma && (
            <>
              <Spacer />
              <SegmentedControl options={MODE_OPTIONS} value="invoice" onChange={(next) => next === 'proforma' && onSwitchMode()} />
            </>
          )}
        </Inline>
        <InvoicePad
          mode="invoice"
          tab={tally ? 'INVOICE' : 'COPY INVOICE'}
          number={inv.number}
          eWayBillNo={inv.eWayBillNo}
          dispatchDocNo={inv.dispatchDocNo}
          paymentTerms={inv.paymentTerms}
          irn={inv.irn}
          ackNo={inv.ackNo}
          ackDate={inv.ackDate}
          qrCode={inv.qrCode}
          date={inv.date}
          orderRef={inv.order.ref}
          orderDate={inv.order.date}
          deliveryNote={inv.order.deliveryNote ?? inv.slipRef}
          deliveryNoteDate={inv.order.deliveryNoteDate}
          baleNo={inv.order.baleNo}
          drawee={inv.customer}
          head={inv.head}
          onHead={
            can('verifyPayment') || can('dispatch')
              ? (head) => command.mutate({ action: 'head', body: head }, { onError: (error) => toast(error.message, 'err') })
              : undefined
          }
          lines={inv.lines}
          figures={inv.figures}
          paid={inv.paid}
          asOrdered={variance}
          narration={inv.narration}
          seller={inv.seller}
        />
        {inv.edited?.note && (
          <Text size={11.5} tone="mid" block>
            Correction note: {inv.edited.note}
          </Text>
        )}
        {inv.payments.length > 0 && (
          <div>
            <SectionTitle>Payments recorded</SectionTitle>
            {inv.payments.map((p) => {
              const notesSuffix = p.notes ? ` · ${p.notes}` : '';
              return (
                <ListRow
                  key={p.id}
                  icon="Landmark"
                  title={`${p.method} · ${INR(p.amount)}`}
                  sub={`Ref ${p.ref} · ${fmtDate(p.receivedAt)}${notesSuffix}`}
                />
              );
            })}
          </div>
        )}
        <Inline gap={6} align="start" nowrap>
          <Icon name="Info" size={13} tone="soft" />
          <Text size={11} tone="soft" leading="relaxed">
            Metres and pieces come from the packing slip, so the invoice matches what actually left the mill. Payments are settled outside the platform and
            verified under Payments.
          </Text>
        </Inline>
      </Stack>
      {editing && (
        <InvoiceEditDialog
          invoice={inv}
          onClose={() => setEditing(false)}
          onSave={async (input) => {
            await command.mutateAsync({ action: 'edit', body: input });
            setEditing(false);
            toast('Invoice updated');
          }}
        />
      )}
    </Drawer>
  );
}

interface ProformaViewProps {
  proforma: ProformaDetail;
  canSwitchToInvoice: boolean;
  onSwitchMode: () => void;
  onClose: () => void;
}

function ProformaView({ proforma: pf, canSwitchToInvoice, onSwitchMode, onClose }: Readonly<ProformaViewProps>) {
  const toast = useToast();
  const open = (download: boolean) => {
    const targetId = pf.orderId ?? pf.id;
    const qs = new URLSearchParams();
    if (pf.slipId) qs.set('slip', pf.slipId);
    if (pf.source === 'tally' && pf.id) qs.set('pfId', pf.id);
    if (download) qs.set('download', '1');
    const tail = qs.toString();
    window.open(`/print/proforma/${targetId}${tail ? `?${tail}` : ''}`, '_blank');
  };
  const packedPct = pf.orderedMetres > 0 ? Math.min(100, Math.round((pf.packedMetres / pf.orderedMetres) * 100)) : 100;
  const advanceNote = pf.advance ? `${pf.advance.method} ${INR(pf.advance.amount)} (Ref ${pf.advance.ref} · ${fmtDate(pf.advance.at)})` : undefined;
  const labelRef = pf.tallyNumber || pf.slipRef;

  return (
    <Drawer
      title={`Proforma ${labelRef}`}
      sub={`Order ${pf.orderRef} · ${fmtDate(pf.date)} · ${pf.payMode} · Packed ${pf.packedMetres} / ${pf.orderedMetres} m (${packedPct}%)`}
      width={880}
      onClose={onClose}
      footer={
        <>
          <StatusChip state={pf.payStatus} kind="pay" />
          <Spacer />
          {canSwitchToInvoice && (
            <Button variant="ghost" icon="ReceiptIndianRupee" onClick={onSwitchMode}>
              Tax Invoice
            </Button>
          )}
          <Button
            variant="outline"
            icon="Download"
            onClick={() => {
              open(true);
              toast(`Proforma for ${labelRef} ready to save as PDF`);
            }}
          >
            Download
          </Button>
          <Button icon="Printer" onClick={() => open(false)}>
            Print
          </Button>
        </>
      }
    >
      <Stack gap={12}>
        <Inline gap={8} align="center">
          <Badge tone={packedPct >= 100 ? 'ok' : 'warn'}>{`Packed ${pf.packedMetres} / ${pf.orderedMetres} m (${packedPct}%)`}</Badge>
          {pf.source === 'tally' && <Badge tone="info">Mirrored from Tally PROFORMA</Badge>}
          {pf.tallyInvoiceNumber && <Badge tone="info">{`Tally invoice ${pf.tallyInvoiceNumber}`}</Badge>}
          {pf.paid > 0 && <Badge tone={pf.balanceDue <= 0 ? 'ok' : 'info'}>{pf.balanceDue <= 0 ? 'Settled' : `Balance ${INR(pf.balanceDue)}`}</Badge>}
          {canSwitchToInvoice && (
            <>
              <Spacer />
              <SegmentedControl options={MODE_OPTIONS} value="proforma" onChange={(next) => next === 'invoice' && onSwitchMode()} />
            </>
          )}
        </Inline>
        <InvoicePad
          mode="proforma"
          tab="PROFORMA INVOICE"
          number={pf.tallyNumber ?? pf.tallyInvoiceNumber}
          eWayBillNo={pf.eWayBillNo}
          dispatchDocNo={pf.dispatchDocNo}
          paymentTerms={pf.paymentTerms}
          date={pf.date}
          orderRef={pf.orderRef}
          orderDate={pf.orderDate}
          deliveryNote={pf.deliveryNote ?? pf.slipRef}
          deliveryNoteDate={pf.deliveryNoteDate}
          baleNo={pf.baleNo}
          orderedMetres={pf.orderedMetres}
          packedMetres={pf.packedMetres}
          drawee={pf.customer}
          head={pf.head}
          lines={pf.lines}
          figures={pf.figures}
          paid={pf.paid}
          advanceNote={advanceNote}
          asOrdered={null}
          narration={pf.narration}
          seller={pf.seller}
        />
        {(pf.advance || pf.payments.length > 0) && (
          <div>
            <SectionTitle>Advance &amp; payments recorded</SectionTitle>
            {pf.advance && (
              <ListRow
                icon="BadgeCheck"
                title={`Advance · ${pf.advance.method} · ${INR(pf.advance.amount)}`}
                sub={`Ref ${pf.advance.ref} · ${fmtDate(pf.advance.at)}${pf.advance.notes ? ` · ${pf.advance.notes}` : ''}`}
              />
            )}
            {pf.payments.map((p) => {
              const notesSuffix = p.notes ? ` · ${p.notes}` : '';
              return (
                <ListRow
                  key={p.id}
                  icon="Landmark"
                  title={`${p.method} · ${INR(p.amount)}`}
                  sub={`Ref ${p.ref} · ${fmtDate(p.receivedAt)}${notesSuffix}`}
                />
              );
            })}
          </div>
        )}
        <Inline gap={6} align="start" nowrap>
          <Icon name="Info" size={13} tone="soft" />
          <Text size={11} tone="soft" leading="relaxed">
            Proforma reflects exact packed qualities, pieces, and delivered metres against this slip along with recorded advance and receipt settlements.
          </Text>
        </Inline>
      </Stack>
    </Drawer>
  );
}
