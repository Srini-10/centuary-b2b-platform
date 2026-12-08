import {
  amountInWords,
  companyPanFromGstin,
  fmtVoucherDate,
  gstStateCode,
  inr2,
  qrSvgMarkup,
  SELLER,
  type Seller,
  stateNameFor,
} from '@cz/domain';
import { esc, invoiceLogoUri, page } from './pad.js';

export interface TallyLedgerRow {
  label: string;
  pct?: number;
  amount: number;
  kind: 'discount' | 'charge' | 'tax' | 'roundOff';
}

export interface TallySheetLine {
  desc: string;
  bale: string;
  pieces: string;
  hsn?: string;
  metres: number;
  rate: number;
  amount: number;
  gstRate?: number;
}

export interface TallySheetData {
  mode: 'invoice' | 'proforma';
  docTitle: string;
  pageTitle: string;
  number: string | null;
  eWayBillNo?: string | null;
  date: string;
  dispatchDocNo?: string | null;
  baleNo?: string | null;
  buyerOrderNo: string;
  buyerOrderDate?: string | null;
  deliveryNote?: string | null;
  deliveryNoteDate?: string | null;
  dispatchedThrough?: string | null;
  destination?: string | null;
  lr?: string | null;
  vehicleNo?: string | null;
  agentName?: string | null;
  paymentTerms?: string | null;
  irn?: string | null;
  ackNo?: string | null;
  ackDate?: string | null;
  qrCode?: string | null;
  buyer: {
    business: string;
    address?: string | null;
    gstNo?: string | null;
  };
  unitLabel: string;
  lines: readonly TallySheetLine[];
  ledgerRows?: readonly TallyLedgerRow[];
  roundOff?: number;
  goodsSubtotal: number;
  discountPct?: number;
  discount?: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  paid?: number;
  balanceDue?: number;
  advanceNote?: string;
  packedSummaryNote?: string;
  narration?: string;
  seller?: Seller;
}

const COLS = '22px 38px 28px minmax(0,1fr) 50px 68px 48px 28px 70px';

function splitLines(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\r?\n|,\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildSellerBlock(s: Seller, showLogo: boolean, sellerState: string, sellerCode: string): string {
  const addrLines = [...splitLines(s.office), ...splitLines(s.addr)];
  const details = [
    `<div style="font-weight:700;font-size:10.5px;line-height:1.25">${esc(s.name)}</div>`,
    ...addrLines.map((l) => `<div>${esc(l)}</div>`),
    s.udyam ? `<div>UDYAM : ${esc(s.udyam)}</div>` : '',
    s.gstin ? `<div>GSTIN/UIN: ${esc(s.gstin)}</div>` : '',
    `<div>State Name : ${esc(sellerState)}${sellerCode ? `, Code : ${esc(sellerCode)}` : ''}</div>`,
    s.cin ? `<div>CIN: ${esc(s.cin)}</div>` : '',
    s.email ? `<div>E-Mail : ${esc(s.email)}</div>` : '',
  ]
    .filter(Boolean)
    .join('');

  if (!showLogo) {
    return `<div style="padding:4px 7px 6px;border-bottom:1px solid #000;font-size:9.3px;line-height:1.3">${details}</div>`;
  }
  return (
    '<div style="display:flex;gap:8px;align-items:flex-start;padding:4px 7px 6px;border-bottom:1px solid #000;font-size:9.3px;line-height:1.3">' +
    `<div style="width:52px;flex:0 0 52px;text-align:center;padding-top:2px"><img style="width:48px;height:48px;object-fit:contain" src="${invoiceLogoUri()}" alt=""></div>` +
    `<div style="min-width:0;flex:1">${details}</div>` +
    '</div>'
  );
}

function metaCell(label: string, val: string, { bold = false, last = false }: { bold?: boolean; last?: boolean } = {}): string {
  return (
    `<div style="padding:2px 5px 3px;min-width:0;${last ? '' : 'border-right:1px solid #000;'}border-bottom:1px solid #000">` +
    `<div style="font-size:8px;line-height:1.15;color:#111">${label}</div>` +
    `<div style="font-size:9.5px;min-height:14px;line-height:14px;font-weight:${bold ? 700 : 500};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${val ? esc(val) : '&nbsp;'}</div>` +
    '</div>'
  );
}

function taxRowsHtml(d: TallySheetData, discountAmt: number, taxTotal: number, roundOff: number): string {
  const blankCell = '<div class="td" style="border-bottom:none">&nbsp;</div>';
  const row = (descHtml: string, amountHtml: string, rateHtml = '&nbsp;', perHtml = '&nbsp;') =>
    `<div class="grid" style="grid-template-columns:${COLS}">` +
    blankCell.repeat(3) +
    `<div class="td rt" style="border-bottom:none">${descHtml}</div>` +
    blankCell +
    blankCell +
    `<div class="td rt" style="border-bottom:none">${rateHtml}</div>` +
    `<div class="td" style="border-bottom:none">${perHtml}</div>` +
    `<div class="td rt bold" style="border-bottom:none;border-right:none">${amountHtml}</div>` +
    '</div>';

  const parts: string[] = [];
  const hasLedgerRows = Boolean(d.ledgerRows?.length);
  const showGoodsSub = d.mode === 'proforma' && (hasLedgerRows || discountAmt > 0 || taxTotal > 0);
  if (showGoodsSub) {
    parts.push(
      `<div class="grid" style="grid-template-columns:${COLS}">` +
        blankCell.repeat(8) +
        `<div class="td rt" style="border-bottom:none;border-right:none;border-top:1px solid #000">${esc(inr2(d.goodsSubtotal))}</div>` +
        '</div>',
    );
  }
  if (hasLedgerRows) {
    for (const lr of d.ledgerRows!) {
      const negative = lr.amount < 0;
      const showLess = lr.kind === 'discount' || (lr.kind === 'roundOff' && negative);
      const prefix = negative || lr.kind === 'discount' ? '(-)' : '';
      const pctNum = lr.pct ? Math.abs(lr.pct) : 0;
      const pctText = pctNum > 0 ? `(-)${esc(pctNum)}` : '&nbsp;';
      const perText = pctNum > 0 ? '%' : '&nbsp;';
      const desc = `${showLess ? '<span style="float:left;font-style:italic">Less :</span>' : ''}<b style="font-style:italic">${esc(lr.label)}</b>`;
      parts.push(row(desc, `${prefix}${esc(inr2(Math.abs(lr.amount)))}`, pctText, perText));
    }
    return parts.join('');
  }
  if (discountAmt > 0) {
    const pctText = d.discountPct ? `(-)${esc(d.discountPct)}` : '';
    parts.push(
      row(
        '<span style="float:left;font-style:italic">Less :</span><b style="font-style:italic">Cash Discount : LESS</b>',
        `(-)${esc(inr2(discountAmt))}`,
        pctText || '&nbsp;',
        d.discountPct ? '%' : '&nbsp;',
      ),
    );
  }
  if (d.igst > 0) {
    parts.push(row('<b style="font-style:italic">IGST Output</b>', esc(inr2(d.igst))));
  } else {
    if (d.cgst > 0) parts.push(row('<b style="font-style:italic">CGST Output</b>', esc(inr2(d.cgst))));
    if (d.sgst > 0) parts.push(row('<b style="font-style:italic">SGST Output</b>', esc(inr2(d.sgst))));
  }
  if (Math.abs(roundOff) >= 0.005) {
    const prefix = roundOff < 0 ? '(-)' : '';
    parts.push(row(`${roundOff < 0 ? '<span style="float:left;font-style:italic">Less :</span>' : ''}<b style="font-style:italic">Round Off +/-</b>`, `${prefix}${esc(inr2(Math.abs(roundOff)))}`));
  }
  return parts.join('');
}

function buildHsnSummaryTable(d: TallySheetData): string {
  const taxTotal = Math.round((d.cgst + d.sgst + d.igst) * 100) / 100;
  if (taxTotal <= 0 && d.taxable <= 0) return '';
  const inter = d.igst > 0;

  type Group = { hsn: string; taxable: number; rate: number; cgst: number; sgst: number; igst: number };
  const groupsMap = new Map<string, Group>();
  const lineSum = d.lines.reduce((s, l) => s + l.amount, 0);
  const ratio = lineSum > 0 ? d.taxable / lineSum : 1;

  for (const l of d.lines) {
    const hsn = (l.hsn ?? '').trim() || '—';
    const rate = l.gstRate ?? (d.taxable > 0 && taxTotal > 0 ? Math.round((taxTotal / d.taxable) * 10000) / 100 : 5);
    const key = `${hsn}:${rate}`;
    const lineTaxable = Math.round(l.amount * ratio * 100) / 100;
    const g = groupsMap.get(key) ?? { hsn, taxable: 0, rate, cgst: 0, sgst: 0, igst: 0 };
    g.taxable = Math.round((g.taxable + lineTaxable) * 100) / 100;
    if (inter) {
      g.igst = Math.round((g.igst + (lineTaxable * rate) / 100) * 100) / 100;
    } else {
      const half = Math.round(((lineTaxable * rate) / 200) * 100) / 100;
      g.cgst = Math.round((g.cgst + half) * 100) / 100;
      g.sgst = Math.round((g.sgst + half) * 100) / 100;
    }
    groupsMap.set(key, g);
  }

  let rows = [...groupsMap.values()];
  if (!rows.length || (rows.length === 1 && !d.lines.some((l) => l.gstRate !== undefined))) {
    const effectiveRate = d.taxable > 0 ? Math.round((taxTotal / d.taxable) * 10000) / 100 : 5;
    rows = [
      {
        hsn: rows[0]?.hsn ?? '—',
        taxable: d.taxable,
        rate: effectiveRate,
        cgst: d.cgst,
        sgst: d.sgst,
        igst: d.igst,
      },
    ];
  } else if (rows.length === 1) {
    rows[0] = { ...rows[0]!, taxable: d.taxable, cgst: d.cgst, sgst: d.sgst, igst: d.igst };
  }

  const thStyle = 'border-right:1px solid #000;border-bottom:1px solid #000;padding:2px 4px;font-size:8.5px;text-align:center;font-weight:500';
  const tdStyle = 'border-right:1px solid #000;border-bottom:1px solid #000;padding:2px 4px;font-size:9px';

  if (inter) {
    const cols = 'minmax(0,1fr) 82px 50px 72px 82px';
    const head =
      `<div class="grid" style="grid-template-columns:${cols}">` +
      `<div style="${thStyle};grid-row:span 2;display:flex;align-items:center;justify-content:center">HSN/SAC</div>` +
      `<div style="${thStyle};grid-row:span 2;display:flex;align-items:center;justify-content:center">Taxable<br>Value</div>` +
      `<div style="${thStyle};grid-column:span 2">IGST</div>` +
      `<div style="${thStyle};grid-row:span 2;border-right:none;display:flex;align-items:center;justify-content:center">Total<br>Tax Amount</div>` +
      `<div style="${thStyle}">Rate</div><div style="${thStyle}">Amount</div>` +
      '</div>';
    const body = rows
      .map(
        (r) =>
          `<div class="grid" style="grid-template-columns:${cols}">` +
          `<div style="${tdStyle}">${esc(r.hsn)}</div>` +
          `<div style="${tdStyle};text-align:right">${esc(inr2(r.taxable))}</div>` +
          `<div style="${tdStyle};text-align:right">${r.rate.toFixed(2)}%</div>` +
          `<div style="${tdStyle};text-align:right">${esc(inr2(r.igst))}</div>` +
          `<div style="${tdStyle};text-align:right;border-right:none">${esc(inr2(r.igst))}</div>` +
          '</div>',
      )
      .join('');
    const total =
      `<div class="grid" style="grid-template-columns:${cols};font-weight:700">` +
      `<div style="${tdStyle};text-align:right">Total</div>` +
      `<div style="${tdStyle};text-align:right">${esc(inr2(d.taxable))}</div>` +
      `<div style="${tdStyle}">&nbsp;</div>` +
      `<div style="${tdStyle};text-align:right">${esc(inr2(d.igst))}</div>` +
      `<div style="${tdStyle};text-align:right;border-right:none">${esc(inr2(d.igst))}</div>` +
      '</div>';
    return `<div style="border-top:1px solid #000">${head}${body}${total}</div>`;
  }

  const cols = 'minmax(0,1fr) 76px 46px 64px 46px 64px 76px';
  const head =
    `<div class="grid" style="grid-template-columns:${cols}">` +
    `<div style="${thStyle};grid-row:span 2;display:flex;align-items:center;justify-content:center">HSN/SAC</div>` +
    `<div style="${thStyle};grid-row:span 2;display:flex;align-items:center;justify-content:center">Taxable<br>Value</div>` +
    `<div style="${thStyle};grid-column:span 2">CGST</div>` +
    `<div style="${thStyle};grid-column:span 2">SGST/UTGST</div>` +
    `<div style="${thStyle};grid-row:span 2;border-right:none;display:flex;align-items:center;justify-content:center">Total<br>Tax Amount</div>` +
    `<div style="${thStyle}">Rate</div><div style="${thStyle}">Amount</div>` +
    `<div style="${thStyle}">Rate</div><div style="${thStyle}">Amount</div>` +
    '</div>';
  const body = rows
    .map((r) => {
      const halfRate = (r.rate / 2).toFixed(2);
      const rowTax = Math.round((r.cgst + r.sgst) * 100) / 100;
      return (
        `<div class="grid" style="grid-template-columns:${cols}">` +
        `<div style="${tdStyle}">${esc(r.hsn)}</div>` +
        `<div style="${tdStyle};text-align:right">${esc(inr2(r.taxable))}</div>` +
        `<div style="${tdStyle};text-align:right">${halfRate}%</div>` +
        `<div style="${tdStyle};text-align:right">${esc(inr2(r.cgst))}</div>` +
        `<div style="${tdStyle};text-align:right">${halfRate}%</div>` +
        `<div style="${tdStyle};text-align:right">${esc(inr2(r.sgst))}</div>` +
        `<div style="${tdStyle};text-align:right;border-right:none">${esc(inr2(rowTax))}</div>` +
        '</div>'
      );
    })
    .join('');
  const total =
    `<div class="grid" style="grid-template-columns:${cols};font-weight:700">` +
    `<div style="${tdStyle};text-align:right">Total</div>` +
    `<div style="${tdStyle};text-align:right">${esc(inr2(d.taxable))}</div>` +
    `<div style="${tdStyle}">&nbsp;</div>` +
    `<div style="${tdStyle};text-align:right">${esc(inr2(d.cgst))}</div>` +
    `<div style="${tdStyle}">&nbsp;</div>` +
    `<div style="${tdStyle};text-align:right">${esc(inr2(d.sgst))}</div>` +
    `<div style="${tdStyle};text-align:right;border-right:none">${esc(inr2(taxTotal))}</div>` +
    '</div>';
  return `<div style="border-top:1px solid #000">${head}${body}${total}</div>`;
}

// Shared Tally-style printable invoice/proforma sheet matching both client print templates cleanly on crisp white paper.
export function renderTallySheet(d: TallySheetData): string {
  const s: Seller = d.seller ?? SELLER;
  const sellerState = stateNameFor(s.gstin) || 'Tamil Nadu';
  const sellerCode = gstStateCode(s.gstin) || '33';
  const buyerState = stateNameFor(d.buyer.gstNo ?? '');
  const buyerCode = gstStateCode(d.buyer.gstNo ?? '');
  const pan = companyPanFromGstin(s.gstin);

  const buyerAddrLines = splitLines(d.buyer.address);
  const buyerHtml =
    '<div style="padding:4px 7px 6px;flex:1;font-size:9.3px;line-height:1.3">' +
    '<div style="font-size:8.5px;color:#111">Buyer (Bill to)</div>' +
    `<div style="font-size:10.5px;font-weight:700;margin-top:1px">${esc(d.buyer.business)}</div>` +
    buyerAddrLines.map((l) => `<div>${esc(l)}</div>`).join('') +
    (d.buyer.gstNo
      ? `<div style="display:grid;grid-template-columns:82px 1fr;margin-top:1px"><span>GSTIN/UIN</span><span>: ${esc(d.buyer.gstNo)}</span></div>`
      : '') +
    `<div style="display:grid;grid-template-columns:82px 1fr"><span>State Name</span><span>: ${esc(buyerState || '—')}${buyerCode ? `, Code : ${esc(buyerCode)}` : ''}</span></div>` +
    '</div>';

  const row1Left =
    '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);border-right:1px solid #000;border-bottom:1px solid #000">' +
    `<div style="padding:2px 5px 3px;min-width:0"><div style="font-size:8px;line-height:1.15">Invoice No.</div><div style="font-size:9.5px;min-height:14px;line-height:14px;font-weight:700">${d.number ? esc(d.number) : '&nbsp;'}</div></div>` +
    `<div style="padding:2px 5px 3px;min-width:0"><div style="font-size:8px;line-height:1.15">e-Way Bill No.</div><div style="font-size:9.5px;min-height:14px;line-height:14px">${d.eWayBillNo ? esc(d.eWayBillNo) : '&nbsp;'}</div></div>` +
    '</div>';

  const rightMeta =
    '<div style="display:flex;flex-direction:column;min-width:0">' +
    `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">${row1Left}${metaCell('Invoice Date', fmtVoucherDate(d.date), { bold: true, last: true })}</div>` +
    `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">${metaCell('Dispatch Doc No.', d.dispatchDocNo ?? '')}${metaCell('Bale No.', d.baleNo ?? '', { bold: true, last: true })}</div>` +
    `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">${metaCell("Buyer's Order No.", d.buyerOrderNo, { bold: true })}${metaCell("Buyer's Order Date", fmtVoucherDate(d.buyerOrderDate), { bold: true, last: true })}</div>` +
    `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">${metaCell('Delivery Note', d.deliveryNote ?? '', { bold: true })}${metaCell('Delivery Note Date', fmtVoucherDate(d.deliveryNoteDate), { bold: true, last: true })}</div>` +
    `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">${metaCell('Dispatched through', d.dispatchedThrough ?? '', { bold: true })}${metaCell('Destination', d.destination ?? '', { bold: true, last: true })}</div>` +
    (d.mode === 'invoice'
      ? `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">${metaCell('Bill of Lading/LR-RR No.', d.lr ?? '', { bold: true })}${metaCell('Motor Vehicle No.', d.vehicleNo ?? '', { bold: true, last: true })}</div>`
      : '') +
    `<div style="padding:2px 5px 4px;border-bottom:1px solid #000"><div style="font-size:8px;line-height:1.15">Line / Agent Name</div><div style="font-size:11px;min-height:16px;line-height:16px;font-weight:700">${d.agentName ? esc(d.agentName) : '&nbsp;'}</div></div>` +
    '<div style="flex:1"></div>' +
    '</div>';

  const unit = esc(d.unitLabel);
  const goodsRows = d.lines
    .map(
      (l, i) =>
        `<div class="grid" style="grid-template-columns:${COLS}">` +
        `<div class="td ctr" style="border-bottom:none">${i + 1}</div>` +
        `<div class="td ctr" style="border-bottom:none">${l.bale ? esc(l.bale) : '&nbsp;'}</div>` +
        `<div class="td ctr" style="border-bottom:none">${l.pieces ? esc(l.pieces) : '&nbsp;'}</div>` +
        `<div class="td bold" style="border-bottom:none">${esc(l.desc)}</div>` +
        `<div class="td ctr" style="border-bottom:none">${l.hsn ? esc(l.hsn) : '&nbsp;'}</div>` +
        `<div class="td rt bold" style="border-bottom:none">${l.metres.toFixed(2)} ${unit}</div>` +
        `<div class="td rt" style="border-bottom:none">${esc(inr2(l.rate))}</div>` +
        `<div class="td" style="border-bottom:none">${unit}</div>` +
        `<div class="td rt bold" style="border-bottom:none;border-right:none">${esc(inr2(l.amount))}</div>` +
        '</div>',
    )
    .join('');

  const discountAmt = d.discount ?? 0;
  const taxTotal = Math.round((d.cgst + d.sgst + d.igst) * 100) / 100;
  const computedTotal = Math.round((d.goodsSubtotal - discountAmt + taxTotal) * 100) / 100;
  const roundOff = d.roundOff ?? Math.round((d.total - computedTotal) * 100) / 100;
  const totalMetres = Math.round(d.lines.reduce((sum, l) => sum + l.metres, 0) * 100) / 100;

  const fillerRow =
    `<div class="grid" style="grid-template-columns:${COLS};flex:1;min-height:36px">` +
    '<div class="td" style="border-bottom:none">&nbsp;</div>'.repeat(8) +
    '<div class="td" style="border-bottom:none;border-right:none">&nbsp;</div>' +
    '</div>';

  const th = (v: string, last = false) =>
    `<div class="th" style="font-size:8.5px;font-weight:500;padding:3px 3px${last ? ';border-right:none' : ''}">${v}</div>`;

  const goodsTable =
    '<div style="display:flex;flex:1;flex-direction:column">' +
    `<div class="grid" style="grid-template-columns:${COLS}">` +
    th('Sl<br>No.') +
    th("Bale<br>No's") +
    th('PCS') +
    th('Description of Goods') +
    th('HSN/SAC') +
    th('Quantity') +
    th('Rate') +
    th('per') +
    th('Amount', true) +
    '</div>' +
    goodsRows +
    taxRowsHtml(d, discountAmt, taxTotal, roundOff) +
    fillerRow +
    `<div class="grid" style="grid-template-columns:${COLS};border-top:1px solid #000;border-bottom:1px solid #000">` +
    '<div class="td" style="border-bottom:none">&nbsp;</div>'.repeat(3) +
    '<div class="td rt" style="border-bottom:none">Total</div>' +
    '<div class="td" style="border-bottom:none">&nbsp;</div>' +
    `<div class="td rt" style="border-bottom:none">${totalMetres.toFixed(2)} ${unit}</div>` +
    '<div class="td" style="border-bottom:none">&nbsp;</div>'.repeat(2) +
    `<div class="td rt bold" style="border-bottom:none;border-right:none;font-size:10.5px">&#8377; ${esc(inr2(d.total))}</div>` +
    '</div>' +
    '</div>';

  const wordsText = amountInWords(d.total);
  const taxWordsText = amountInWords(taxTotal);

  const amountWordsBlock =
    '<div style="padding:3px 7px 5px">' +
    '<div style="display:flex;justify-content:space-between;font-size:8.5px"><span>Amount Chargeable (in words)</span><i>E. &amp; O.E</i></div>' +
    `<div style="font-size:10.5px;font-weight:700;margin-top:2px">${esc(wordsText)}</div>` +
    (d.packedSummaryNote ? `<div style="font-size:8.5px;color:#333;margin-top:2px">${esc(d.packedSummaryNote)}</div>` : '') +
    (d.paid && d.paid > 0
      ? `<div style="font-size:8.8px;margin-top:2px"><b>Advance / Paid :</b> &#8377; ${esc(inr2(d.paid))}${d.advanceNote ? ` (${esc(d.advanceNote)})` : ''} &nbsp;&middot;&nbsp; <b>Balance Due :</b> &#8377; ${esc(inr2(d.balanceDue ?? Math.max(0, d.total - d.paid)))}</div>`
      : '') +
    '</div>';

  const hsnBlock = d.mode === 'invoice' ? buildHsnSummaryTable(d) : '';
  const taxWordsBlock =
    d.mode === 'invoice' && taxTotal > 0
      ? `<div style="padding:4px 7px 2px;font-size:9.3px">Tax Amount (in words) &nbsp;:&nbsp; <b>${esc(taxWordsText)}</b></div>`
      : '';

  const bankHtml = s.bank
    ? '<div style="margin-bottom:4px;font-size:8.8px;line-height:1.3;min-width:0">' +
      "<div>Company's Bank Details</div>" +
      `<div style="display:grid;grid-template-columns:86px minmax(0,1fr)"><span>Bank Name</span><span>: <b>${esc(s.bank.name)}</b></span></div>` +
      `<div style="display:grid;grid-template-columns:86px minmax(0,1fr)"><span>A/c No.</span><span>: <b>${esc(s.bank.account)}</b></span></div>` +
      `<div style="display:grid;grid-template-columns:86px minmax(0,1fr)"><span>Branch &amp; IFS Code</span><span style="word-break:break-word">: <b>${esc(s.bank.branchIfsc)}</b></span></div>` +
      '</div>'
    : '';

  const declExtra = [
    s.udyam ? `UDYAM REG NO: ${s.udyam.split('(')[0]!.trim()}` : '',
    d.paymentTerms ? `PAYMENT TERM : ${d.paymentTerms}` : '',
  ]
    .filter(Boolean)
    .join('   ');

  const footerBlock =
    '<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr);padding-top:4px">' +
    '<div style="padding:2px 7px 5px;display:flex;flex-direction:column;justify-content:flex-end;font-size:8.8px;line-height:1.3">' +
    (pan ? `<div style="display:grid;grid-template-columns:108px 1fr;margin-bottom:5px"><span>Company's PAN</span><span>: <b>${esc(pan)}</b></span></div>` : '') +
    '<div><span style="text-decoration:underline">Declaration</span></div>' +
    `<div>We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.${declExtra ? ` ${esc(declExtra)}` : ''}</div>` +
    '</div>' +
    '<div style="display:flex;flex-direction:column;justify-content:flex-end">' +
    (bankHtml ? `<div style="padding:0 7px">${bankHtml}</div>` : '') +
    `<div style="border-top:1px solid #000;border-left:1px solid #000;padding:3px 7px 4px;min-height:46px;display:flex;flex-direction:column;justify-content:space-between;text-align:right;font-size:9px"><div><b>for ${esc(s.name)}</b></div><div style="padding-top:14px">Authorised Signatory</div></div>` +
    '</div>' +
    '</div>';

  const narrationHtml = d.narration
    ? `<div style="padding:3px 7px;border-top:1px solid #000;font-size:8.8px"><b>Narration :</b> ${esc(d.narration)}</div>`
    : '';

  const hasEInvoice = d.mode === 'invoice' && Boolean(d.irn || d.qrCode || d.ackNo);
  const qrSvg = hasEInvoice && d.qrCode ? qrSvgMarkup(d.qrCode, 116) : '';
  const topHeaderHtml = hasEInvoice
    ? '<div style="display:grid;grid-template-columns:116px 1fr 116px;align-items:end;margin-bottom:2px">' +
      '<div></div>' +
      `<div style="text-align:center;font-size:13px;font-weight:700">${esc(d.docTitle)}</div>` +
      '<div style="text-align:center;font-size:9.5px;font-weight:700">e-Invoice</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:4px;font-size:9px;line-height:1.35">' +
      '<div style="min-width:0;flex:1">' +
      (d.irn ? `<div style="display:grid;grid-template-columns:56px 1fr;word-break:break-all"><span>IRN</span><span>: <b>${esc(d.irn)}</b></span></div>` : '') +
      (d.ackNo ? `<div style="display:grid;grid-template-columns:56px 1fr"><span>Ack No.</span><span>: <b>${esc(d.ackNo)}</b></span></div>` : '') +
      (d.ackDate ? `<div style="display:grid;grid-template-columns:56px 1fr"><span>Ack Date</span><span>: <b>${esc(fmtVoucherDate(d.ackDate))}</b></span></div>` : '') +
      '</div>' +
      (qrSvg ? `<div style="flex:0 0 auto;background:#fff">${qrSvg}</div>` : '') +
      '</div>'
    : `<div style="text-align:center;font-size:13px;font-weight:700;margin-bottom:3px">${esc(d.docTitle)}</div>`;

  const jurisdictionLine = (s.jurisdiction || 'Subject to Erode Jurisdiction').toUpperCase();

  const html =
    '<div class="tally-sheet" style="width:100%;max-width:194mm;min-height:242mm;margin:0 auto;display:flex;flex-direction:column;font-family:Arial,Helvetica,sans-serif">' +
    topHeaderHtml +
    '<div style="border:1px solid #000;flex:1;display:flex;flex-direction:column;background:#fff;min-width:0">' +
    '<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr);border-bottom:1px solid #000">' +
    `<div style="border-right:1px solid #000;display:flex;flex-direction:column;min-width:0">${buildSellerBlock(s, true, sellerState, sellerCode)}${buyerHtml}</div>` +
    rightMeta +
    '</div>' +
    goodsTable +
    amountWordsBlock +
    hsnBlock +
    taxWordsBlock +
    narrationHtml +
    footerBlock +
    '</div>' +
    `<div style="text-align:center;font-size:9.3px;margin-top:3px">${esc(jurisdictionLine)}</div>` +
    '<div style="text-align:center;font-size:9px;margin-top:2px">This is a Computer Generated Invoice</div>' +
    '</div>';

  return page(d.pageTitle, html);
}
