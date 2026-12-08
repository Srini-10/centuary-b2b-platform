'use client';

import type { Slip, SlipDraft } from '@cz/contracts';
import { fmtDate, parseBaleDescription, slipTotals } from '@cz/domain';
import {
  Button,
  DeliveryNotePad,
  FactStrip,
  Modal,
  PackingSlipPaper,
  type PaperSlip,
  Spacer,
  Stack,
  useConfirm,
  useToast,
  SkeletonDetail,
} from '@cz/ui';
import { useState } from 'react';
import { useSession } from '@/lib/session-context';
import { LoadState } from '../shell/LoadState';
import { useCompleteSlip, useDeleteSlip, useSaveSlip, useSlip, useSlipDraft } from './queries';

const blank = (q: PaperSlip['qualities'][number]) => !q.quality.trim() && !q.sortNos.length && !q.pieces.some((p) => (p.metres ?? 0) > 0);

// Filled qualities lead and blank ones trail, so the paper reads from the top.
export function toPaper(slip: Slip | SlipDraft): PaperSlip {
  const qualities = [...slip.qualities.filter((q) => !blank(q)), ...slip.qualities.filter(blank)];
  return {
    date: slip.date ?? '',
    serialNo: slip.serialNo ?? '',
    shift: slip.shift ?? 'Shift A',
    category: slip.category ?? '',
    baleType: slip.baleType ?? 'Full Bale',
    packingType: slip.packingType ?? 'Bale',
    frGroup: slip.frGroup ?? '',
    collectorNo: slip.collectorNo ?? '',
    exciseNo: slip.exciseNo ?? '',
    contractNo: slip.contractNo ?? '',
    sampleLength: slip.sampleLength ?? '',
    flags: slip.flags ?? '',
    fentsRags: slip.fentsRags ?? '',
    description: slip.description ?? '',
    nettWt: slip.nettWt ?? null,
    grossWt: slip.grossWt ?? null,
    qualities: qualities.length ? qualities : slip.qualities,
  };
}

// Packing slips come from Tally Delivery Notes; set true only to re-enable app-side editing/creation.
const ALLOW_APP_SLIP_ACTIONS = false;

export interface PackingSlipEditorProps {
  slipId: string | null;
  orderId: string | null;
  initialView?: 'slip' | 'dn';
  onViewChange?: (view: 'slip' | 'dn') => void;
  onClose: () => void;
  onSaved?: (slip: Slip) => void;
}

// Opens a saved slip by id, or a blank one for an order; either way the mill's own paper is what gets filled.
export function PackingSlipEditor({
  slipId,
  orderId,
  initialView = 'slip',
  onViewChange,
  onClose,
  onSaved,
}: Readonly<PackingSlipEditorProps>) {
  // A new slip is shown as saved the moment it is created, before the caller's address catches up with its id.
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [view, setView] = useState<'slip' | 'dn'>(initialView);
  const [prevInitialView, setPrevInitialView] = useState(initialView);
  if (initialView !== prevInitialView) {
    setPrevInitialView(initialView);
    setView(initialView);
  }
  const activeId = slipId ?? createdId;

  const saved = useSlip(activeId);
  const draft = useSlipDraft(!ALLOW_APP_SLIP_ACTIONS || activeId ? null : orderId);

  const handleSaved = (slip: Slip) => {
    setCreatedId(slip.id);
    onSaved?.(slip);
  };
  const handleViewChange = (next: 'slip' | 'dn') => {
    setView(next);
    onViewChange?.(next);
  };

  if (activeId)
    return (
      <LoadState query={saved} loading={<SkeletonDetail rows={5} />}>
        {(slip) => <Editor key={slip.id} initial={slip} view={view} onViewChange={handleViewChange} onClose={onClose} onSaved={handleSaved} />}
      </LoadState>
    );

  if (!ALLOW_APP_SLIP_ACTIONS) return null;

  return (
    <LoadState query={draft} loading={<SkeletonDetail rows={5} />}>
      {(slip) => <Editor key={slip.ref} initial={slip} view={view} onViewChange={handleViewChange} onClose={onClose} onSaved={handleSaved} />}
    </LoadState>
  );
}

function getCutLengthLabel(order: { cutLength?: number | null; lineCuts?: boolean }): string {
  if (order.cutLength) {
    return `${order.cutLength} m`;
  }
  if (order.lineCuts) {
    return 'as per line items';
  }
  return 'not specified';
}

export interface EditorProps {
  initial: Slip | SlipDraft;
  view: 'slip' | 'dn';
  onViewChange: (view: 'slip' | 'dn') => void;
  onClose: () => void;
  onSaved?: (slip: Slip) => void;
}

function formatDeliveryTerms(order: {
  deliveryMode?: string | null;
  deliveryDate?: string | null;
  cutLength?: number | null;
}): string {
  return [
    order.deliveryMode ?? '',
    order.deliveryDate ? fmtDate(order.deliveryDate) : '',
    order.cutLength ? `Cut ${order.cutLength} m` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

function buildDnLines(qualities: PaperSlip['qualities']) {
  return qualities
    .map((q, idx) => {
      const metres = Math.round(q.pieces.reduce((sum, p) => sum + (Number(p.metres) || 0), 0) * 100) / 100;
      const rate = q.rate ?? null;
      return {
        slNo: idx + 1,
        desc: q.sortNos.length ? `${q.quality} (Sort: ${q.sortNos.join(', ')})` : q.quality,
        qty: metres,
        unit: 'Mtrs',
        rate,
        amount: rate != null ? Math.round(metres * rate * 100) / 100 : 0,
      };
    })
    .filter((l) => l.qty > 0 || l.desc.trim() !== '');
}

function slipModalTitle(view: 'slip' | 'dn', dnNumber: string, saved: Slip | null, fallbackRef: string): string {
  if (view === 'dn') return `Delivery note ${dnNumber}`;
  const prefix = saved ? 'Packing slip' : 'New packing slip';
  return `${prefix} ${saved?.ref ?? fallbackRef}`;
}

function slipStripNote(saved: Slip | null, view: 'slip' | 'dn', editable: boolean): string {
  if (saved?.status === 'Cancelled') {
    return `${saved.cancelReason || 'Cancelled or deleted in Tally'} · kept for audit only`;
  }
  if (view === 'dn') {
    return 'Built from this packing slip and order dispatch details · switch to Packing slip to view pieces, weights or remarks';
  }
  if (editable) {
    return 'Grey cells calculate themselves · sort numbers are internal and never printed';
  }
  return 'Synced from Tally (read-only) · use Delivery note or Download below';
}

interface EditorFooterProps {
  view: 'slip' | 'dn';
  saved: Slip | null;
  editable: boolean;
  busy: boolean;
  done: boolean;
  pages: number;
  orderId: string;
  totalPieces: number;
  onDownload: () => void;
  onClose: () => void;
  onViewChange: (view: 'slip' | 'dn') => void;
  onOpen: (path: string) => void;
  onNotify: (msg: string) => void;
  onDelete: () => void;
  onSaveDraft: () => void;
  onComplete: () => void;
}

function EditorFooter({
  view,
  saved,
  editable,
  busy,
  done,
  pages,
  orderId,
  totalPieces,
  onDownload,
  onClose,
  onViewChange,
  onOpen,
  onNotify,
  onDelete,
  onSaveDraft,
  onComplete,
}: Readonly<EditorFooterProps>) {
  return (
    <>
      <Button variant="outline" icon="Download" disabled={busy || (!saved && !editable)} onClick={onDownload}>
        Download
      </Button>
      <Button variant="ghost" onClick={onClose}>
        Close
      </Button>
      <Spacer />
      {view === 'slip' ? (
        <Button variant="outline" icon="Truck" onClick={() => onViewChange('dn')}>
          Delivery note
        </Button>
      ) : (
        <Button variant="outline" icon="PackageOpen" onClick={() => onViewChange('slip')}>
          Packing slip
        </Button>
      )}
      {saved && view === 'slip' && (
        <Button variant="outline" icon="Printer" onClick={() => onOpen(`/print/packing-slip/${saved.id}`)}>
          {pages > 1 ? `Print slip (${pages} pages)` : 'Print slip'}
        </Button>
      )}
      {saved && view === 'dn' && (
        <Button variant="outline" icon="Printer" onClick={() => onOpen(`/print/delivery-note/${saved.id}`)}>
          Print delivery note
        </Button>
      )}
      {saved && (
        <Button variant="outline" icon="FileText" onClick={() => onOpen(`/print/proforma/${orderId}?slip=${saved.id}`)}>
          Print proforma
        </Button>
      )}
      {saved && (
        <Button
          variant="ghost"
          icon="Download"
          onClick={() => {
            onOpen(`/print/proforma/${orderId}?slip=${saved.id}&download=1`);
            onNotify('Proforma ready to save as PDF');
          }}
        >
          Download proforma
        </Button>
      )}
      {editable && saved && !done && (
        <Button variant="dangerGhost" icon="Trash2" disabled={busy} onClick={onDelete}>
          Delete
        </Button>
      )}
      {editable && (
        <Button variant="secondary" icon="Save" disabled={busy} onClick={onSaveDraft}>
          Save draft
        </Button>
      )}
      {editable && !done && (
        <Button icon="CheckCircle2" disabled={busy || totalPieces === 0} onClick={onComplete}>
          Complete packing
        </Button>
      )}
    </>
  );
}

function Editor({
  initial,
  view,
  onViewChange,
  onClose,
  onSaved,
}: Readonly<EditorProps>) {
  const { can } = useSession();
  const toast = useToast();
  const confirm = useConfirm();
  const save = useSaveSlip();
  const complete = useCompleteSlip();
  const remove = useDeleteSlip();
  const [paper, setPaper] = useState(() => toPaper(initial));
  const [saved, setSaved] = useState<Slip | null>('id' in initial ? initial : null);
  const [serialTouched, setSerialTouched] = useState(false);

  // A saved slip that moved on in the server (completed here, or changed by someone else) is shown as it now stands. The
  // same version coming back, after this editor's own save or a routine refresh, leaves the paper being typed alone.
  if ('id' in initial && saved && initial.version > saved.version) {
    setSaved(initial);
    setPaper(toPaper(initial));
  }
  const order = initial.order;
  const done = saved?.status === 'Completed';
  const editable = ALLOW_APP_SLIP_ACTIONS && can('dispatch');
  const t = slipTotals({ qualities: paper.qualities.map((q) => ({ ...q, pieces: q.pieces.map((p) => ({ sortNo: p.sortNo, metres: p.metres ?? 0 })) })) });
  const pages = Math.max(1, Math.ceil(paper.qualities.length / 4));
  const busy = save.isPending || complete.isPending || remove.isPending;
  const bale = parseBaleDescription(paper.description);
  const deliveryTerms = formatDeliveryTerms(order);
  const dnLines = buildDnLines(paper.qualities);
  const dnNumber = saved?.tallyDnNumber || paper.serialNo || saved?.ref || initial.ref;

  const persist = async () => {
    const { serialNo, ...fields } = paper;
    const next = saved
      ? await save.mutateAsync({ id: saved.id, update: { ...fields, serialNo, version: saved.version } })
      : await save.mutateAsync({ id: null, create: { ...fields, orderId: order.id, ...(serialTouched ? { serialNo } : {}) } });
    setSaved(next);
    setPaper(toPaper(next));
    onSaved?.(next);
    return next;
  };
  const fail = (error: Error) => toast(error.message, 'err');
  const open = (path: string) => window.open(path, '_blank');
  const downloadDoc = () => {
    let run: Promise<Slip | null>;
    if (saved) run = Promise.resolve(saved);
    else if (editable) run = persist();
    else run = Promise.resolve(null);
    run
      .then((target) => {
        if (!target) return;
        const path =
          view === 'dn'
            ? `/print/delivery-note/${target.id}?download=1`
            : `/print/packing-slip/${target.id}?download=1`;
        open(path);
        toast(view === 'dn' ? 'Delivery note ready to save as PDF' : 'Packing slip ready to save as PDF');
      })
      .catch(fail);
  };

  const handleDelete = () => {
    if (!saved) return;
    confirm({
      title: 'Delete packing slip?',
      danger: true,
      confirmLabel: 'Delete slip',
      body: `${saved.ref} will be removed. The order stays as it is.`,
      onConfirm: () =>
        remove.mutate(saved.id, {
          onSuccess: () => {
            toast('Packing slip deleted');
            onClose();
          },
          onError: fail,
        }),
    });
  };

  return (
    <Modal
      title={slipModalTitle(view, dnNumber, saved, initial.ref)}
      icon={view === 'dn' ? 'Truck' : 'PackageOpen'}
      width={1080}
      onClose={onClose}
      footer={
        <EditorFooter
          view={view}
          saved={saved}
          editable={editable}
          busy={busy}
          done={done}
          pages={pages}
          orderId={order.id}
          totalPieces={t.pieces}
          onDownload={downloadDoc}
          onClose={onClose}
          onViewChange={onViewChange}
          onOpen={open}
          onNotify={(msg) => toast(msg)}
          onDelete={handleDelete}
          onSaveDraft={() =>
            persist()
              .then(() => toast('Packing slip saved'))
              .catch(fail)
          }
          onComplete={() =>
            persist()
              .then((slip) => complete.mutateAsync({ id: slip.id, version: slip.version }))
              .then(() => {
                toast(`Packing completed — ${t.pieces} pieces, ${t.metres} m`);
                onClose();
              })
              .catch(fail)
          }
        />
      }
    >
      <Stack gap={12}>
        <FactStrip
          facts={[
            { label: 'Order', value: order.ref },
            { label: 'Party', value: order.business },
            { label: 'Ordered', value: `${order.orderedMetres} m` },
            { label: 'Cut length', value: getCutLengthLabel(order) },
            ...(saved?.status === 'Cancelled'
              ? [{ label: 'Status', value: saved.cancelReason ? `Cancelled · ${saved.cancelReason}` : 'Cancelled' }]
              : []),
          ]}
          note={slipStripNote(saved, view, editable)}
        />
        {view === 'dn' ? (
          <DeliveryNotePad
            number={dnNumber}
            date={paper.date}
            packingSlipRef={saved?.ref ?? initial.ref}
            orderRef={paper.contractNo || order.ref}
            orderDate={order.orderedAt ?? order.placedAt ?? paper.date}
            paymentTerms={order.payMode}
            dispatchDocNo={order.lr ?? ''}
            dispatchedThrough={order.transport ?? ''}
            destination={order.deliveryPlace ?? ''}
            deliveryTerms={deliveryTerms}
            baleNo={bale.baleNo}
            totalPieces={t.pieces}
            totalMetres={t.metres}
            packingType={paper.packingType}
            nettWt={paper.nettWt}
            grossWt={paper.grossWt}
            buyer={{ business: order.business, address: order.address ?? '', gstNo: order.gstNo ?? null }}
            lines={dnLines}
            remarks={order.narration ?? ''}
            seller={initial.seller}
          />
        ) : (
          <PackingSlipPaper
            slip={paper}
            orderRef={order.ref}
            partyName={order.business}
            orderQualities={order.qualities}
            seller={initial.seller}
            readOnly={!editable}
            onChange={(next) => {
              if (next.serialNo !== paper.serialNo) setSerialTouched(true);
              setPaper(next);
            }}
          />
        )}
      </Stack>
    </Modal>
  );
}
