import { type Seller } from '@cz/domain';
import { renderTallySheet, type TallyLedgerRow } from './tally-sheet.js';

export interface ProformaDocData {
  orderRef: string;
  placedAt: string;
  // The day the office approved the request; a request without one prints the day it was raised.
  orderedAt: string | null;
  // Raised against one packing slip; without one it falls back to the ordered lines.
  slipRef: string | null;
  tallyNumber?: string | null;
  deliveryNote?: string | null;
  deliveryNoteDate?: string | null;
  dispatchDocNo?: string | null;
  bales: string;
  eWayBillNo?: string | null;
  paymentTerms?: string | null;
  customer: { business: string; address?: string | null; gstNo: string | null };
  agentName: string | null;
  transport: string;
  destination?: string | null;
  cutLength: number | null;
  deliveryMode: string;
  deliveryDate: string | null;
  lines: { lNo: string; desc: string; bale?: string; pieces: string; metres: number; rate: number; amount?: number; hsn?: string }[];
  ledgerRows?: TallyLedgerRow[];
  roundOff?: number;
  orderedMetres?: number;
  packedMetres?: number;
  subtotal?: number;
  discountPct?: number;
  discount?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  gst?: number;
  total: number;
  paid?: number;
  balanceDue?: number;
  advanceNote?: string;
  seller?: Seller;
}

// Tally-style PROFORMA INVOICE sheet showing packed metres, taxes, words and seller/bank metadata.
export function proformaDoc(p: ProformaDocData) {
  const goodsSubtotal =
    p.subtotal ??
    Math.round(p.lines.reduce((sum, l) => sum + (l.amount ?? Math.round(l.metres * l.rate * 100) / 100), 0) * 100) / 100;
  const cgst = p.cgst ?? (p.igst ? 0 : Math.round(((p.gst ?? 0) / 2) * 100) / 100);
  const sgst = p.sgst ?? (p.igst ? 0 : Math.round(((p.gst ?? 0) - cgst) * 100) / 100);
  const igst = p.igst ?? 0;
  const discount = p.discount ?? 0;
  const packedSummaryNote =
    p.packedMetres && p.packedMetres > 0
      ? `Packed Qty: ${p.packedMetres} m${p.orderedMetres ? ` (of ${p.orderedMetres} m ordered)` : ''} — Advance payable based on packed metres`
      : undefined;

  return renderTallySheet({
    mode: 'proforma',
    docTitle: 'PROFORMA INVOICE',
    pageTitle: `Proforma ${p.orderRef}${p.slipRef ? ` · ${p.slipRef}` : ''}`,
    number: p.tallyNumber ?? null,
    eWayBillNo: p.eWayBillNo ?? '',
    date: p.deliveryNoteDate || p.orderedAt || p.placedAt,
    dispatchDocNo: p.dispatchDocNo ?? '',
    baleNo: p.bales,
    buyerOrderNo: p.orderRef,
    buyerOrderDate: p.orderedAt ?? p.placedAt,
    deliveryNote: p.deliveryNote ?? '',
    deliveryNoteDate: p.deliveryNoteDate ?? '',
    dispatchedThrough: p.transport,
    destination: p.destination ?? '',
    agentName: p.agentName ?? '',
    paymentTerms: p.paymentTerms ?? '',
    buyer: {
      business: p.customer.business,
      address: p.customer.address ?? '',
      gstNo: p.customer.gstNo,
    },
    unitLabel: 'Mtrs',
    lines: p.lines.map((l) => ({
      desc: l.desc,
      bale: l.bale && l.bale !== '—' ? l.bale : p.bales,
      pieces: l.pieces === '—' ? '' : l.pieces,
      hsn: l.hsn ?? '',
      metres: l.metres,
      rate: l.rate,
      amount: l.amount ?? Math.round(l.metres * l.rate * 100) / 100,
    })),
    ledgerRows: p.ledgerRows,
    roundOff: p.roundOff,
    goodsSubtotal,
    discountPct: p.discountPct ?? 0,
    discount,
    taxable: Math.max(0, goodsSubtotal - discount),
    cgst,
    sgst,
    igst,
    total: p.total,
    paid: p.paid,
    balanceDue: p.balanceDue,
    advanceNote: p.advanceNote,
    packedSummaryNote,
    seller: p.seller,
  });
}
