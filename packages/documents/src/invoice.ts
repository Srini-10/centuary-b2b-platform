import { type Seller } from '@cz/domain';
import { renderTallySheet, type TallyLedgerRow } from './tally-sheet.js';

export interface InvoicePart {
  lNo: string;
  pieces: string;
  metres: number;
}

export interface InvoiceDocLine {
  lNo: string;
  orderNo: string;
  desc: string;
  bale: string;
  pieces: string;
  metres: number;
  rate: number;
  amount: number;
  gstRate?: number;
  hsn?: string;
  parts: InvoicePart[];
}

export interface InvoiceDocData {
  // A Tally invoice prints its number; an office copy prints as Invoice Copy.
  number: string | null;
  orderRef: string;
  orderDate?: string | null;
  deliveryNote?: string | null;
  deliveryNoteDate?: string | null;
  dispatchDocNo?: string | null;
  baleNo?: string | null;
  eWayBillNo?: string | null;
  paymentTerms?: string | null;
  irn?: string | null;
  ackNo?: string | null;
  ackDate?: string | null;
  qrCode?: string | null;
  date: string;
  customer: {
    business: string;
    address: string;
    gstNo?: string | null;
    agentName?: string | null;
  };
  transport: string;
  bookedTo: string;
  lr: string;
  lines: InvoiceDocLine[];
  figures?: {
    goods: number;
    discountPct: number;
    discount: number;
    proformaPct: number;
    proformaDiscount: number;
    taxable: number;
    cgst: number;
    sgst: number;
    igst?: number;
    roundOff?: number;
    total: number;
    ledgerRows?: TallyLedgerRow[];
  };
  total: number;
  // The order's fulfilment details and discounts, the same text Tally carries as the Sales Order narration.
  narration?: string;
  seller?: Seller;
}

export function invoiceDoc(inv: InvoiceDocData) {
  const tally = inv.number !== null;
  const lineGoods = Math.round(inv.lines.reduce((sum, l) => sum + l.amount, 0) * 100) / 100;
  const fig = inv.figures;
  const baleFromLines = [...new Set(inv.lines.map((l) => l.bale).filter((b) => b && b !== '—'))].join(', ');
  const baleNo = inv.baleNo || baleFromLines || '';
  return renderTallySheet({
    mode: 'invoice',
    docTitle: tally ? 'Tax Invoice' : 'Invoice Copy',
    pageTitle: tally ? `Invoice ${inv.number}` : `Invoice copy ${inv.orderRef}`,
    number: inv.number,
    eWayBillNo: inv.eWayBillNo ?? '',
    date: inv.date,
    dispatchDocNo: inv.dispatchDocNo && inv.dispatchDocNo !== inv.lr ? inv.dispatchDocNo : '',
    baleNo,
    buyerOrderNo: inv.orderRef,
    buyerOrderDate: inv.orderDate ?? null,
    deliveryNote: inv.deliveryNote ?? '',
    deliveryNoteDate: inv.deliveryNoteDate ?? '',
    dispatchedThrough: inv.transport,
    destination: inv.bookedTo,
    lr: inv.lr,
    agentName: inv.customer.agentName ?? '',
    paymentTerms: inv.paymentTerms ?? '',
    irn: inv.irn ?? '',
    ackNo: inv.ackNo ?? '',
    ackDate: inv.ackDate ?? '',
    qrCode: inv.qrCode ?? '',
    buyer: {
      business: inv.customer.business,
      address: inv.customer.address,
      gstNo: inv.customer.gstNo ?? null,
    },
    unitLabel: 'Mtr',
    lines: inv.lines.map((l) => ({
      desc: l.desc,
      bale: l.bale === '—' ? baleNo : l.bale,
      pieces: l.pieces === '—' ? '' : l.pieces,
      hsn: l.hsn ?? '',
      metres: l.metres,
      rate: l.rate,
      amount: l.amount,
      gstRate: l.gstRate,
    })),
    ledgerRows: fig?.ledgerRows,
    roundOff: fig?.roundOff,
    goodsSubtotal: fig ? fig.goods : lineGoods,
    discountPct: fig?.discountPct ?? 0,
    discount: fig ? fig.discount + fig.proformaDiscount : 0,
    taxable: fig ? fig.taxable : lineGoods,
    cgst: fig?.cgst ?? 0,
    sgst: fig?.sgst ?? 0,
    igst: fig?.igst ?? 0,
    total: inv.total,
    narration: inv.narration,
    seller: inv.seller,
  });
}
