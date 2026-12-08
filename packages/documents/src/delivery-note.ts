import {
  amountInWords,
  companyPanFromGstin,
  fmtDate,
  gstStateCode,
  inr2,
  SELLER,
  type Seller,
  stateNameFor,
} from '@cz/domain';
import { esc, logoUri, page } from './pad.js';

export interface DeliveryNoteDocLine {
  slNo: number;
  desc: string;
  hsn?: string;
  qty: number;
  unit?: string;
  rate: number | null;
  amount: number;
}

export interface DeliveryNoteDocData {
  number: string;
  date: string;
  packingSlipRef: string;
  orderRef: string;
  orderDate: string;
  paymentTerms: string;
  dispatchDocNo?: string;
  dispatchedThrough?: string;
  destination?: string;
  deliveryTerms?: string;
  baleNo?: string;
  totalPieces: number;
  totalMetres: number;
  packingType?: string;
  nettWt?: number | null;
  grossWt?: number | null;
  buyer: { business: string; address?: string; gstNo?: string | null };
  lines: DeliveryNoteDocLine[];
  remarks?: string;
  seller?: Seller;
}

function deliveryNoteRowsHtml(lines: DeliveryNoteDocData['lines']): string {
  if (!lines.length) {
    return '<div style="flex:1;display:flex;align-items:center;justify-content:center;padding:18px 8px;color:#555">No goods lines recorded on this delivery note yet.</div>';
  }
  const rows = lines
    .map((l) => {
      const unit = esc(l.unit ?? 'Mtrs');
      const rateCell = l.rate != null ? esc(inr2(l.rate)) : '—';
      const perCell = l.rate != null ? unit : '';
      const amountCell = l.rate != null ? esc(inr2(l.amount)) : '—';
      return (
        '<div class="grid" style="grid-template-columns:36px 1fr 64px 82px 62px 38px 86px">' +
        `<div class="td ctr" style="border-bottom:none">${esc(l.slNo)}</div>` +
        `<div class="td bold" style="border-bottom:none">${esc(l.desc)}</div>` +
        `<div class="td ctr" style="border-bottom:none">${esc(l.hsn || '—')}</div>` +
        `<div class="td rt bold" style="border-bottom:none">${esc(l.qty.toFixed(2))} ${unit}</div>` +
        `<div class="td rt" style="border-bottom:none">${rateCell}</div>` +
        `<div class="td" style="border-bottom:none">${perCell}</div>` +
        `<div class="td rt bold" style="border-bottom:none;border-right:none">${amountCell}</div>` +
        '</div>'
      );
    })
    .join('');
  return (
    rows +
    '<div class="grid" style="grid-template-columns:36px 1fr 64px 82px 62px 38px 86px;flex:1;min-height:40px">' +
    '<div class="td" style="border-bottom:none">&nbsp;</div>'.repeat(6) +
    '<div class="td" style="border-bottom:none;border-right:none">&nbsp;</div>' +
    '</div>'
  );
}

function deliveryNoteSellerHtml(s: Seller, sellerState: string, sellerCode: string): string {
  const sellerAddr = [s.office, s.addr].filter(Boolean).join(', ');
  const sellerPhones = [s.phone ? `Ph : ${s.phone}` : '', s.offMobile ? `Off. Mob : ${s.offMobile}` : ''].filter(Boolean).join(', ');
  const addrHtml = sellerAddr ? `<div>${esc(sellerAddr)}</div>` : '';
  const gstHtml = s.gstin ? `<div>GSTIN/UIN: ${esc(s.gstin)}</div>` : '';
  const phonesHtml = sellerPhones ? `<div>${esc(sellerPhones)}</div>` : '';
  const emailHtml = s.email ? `<div>E-Mail : ${esc(s.email)}</div>` : '';
  return (
    '<div style="display:flex;gap:7px;align-items:flex-start;padding:5px 7px;border-bottom:1px solid #000;font-size:9.5px;line-height:1.35">' +
    `<img class="logo" style="width:40px;height:40px;object-fit:cover;flex-shrink:0" src="${logoUri()}" alt="">` +
    '<div style="min-width:0">' +
    `<div style="font-weight:800;font-size:11px">${esc(s.name)}</div>` +
    addrHtml +
    gstHtml +
    `<div>State Name : ${esc(sellerState)}, Code : ${esc(sellerCode)}</div>` +
    phonesHtml +
    emailHtml +
    '</div>' +
    '</div>'
  );
}

// Yellow Tally Delivery Note voucher print sheet matching the mill's Delivery Note printout without dropping any fields.
export function deliveryNoteDoc(d: DeliveryNoteDocData) {
  const s = d.seller ?? SELLER;
  const sellerState = stateNameFor(s.gstin) || 'Tamil Nadu';
  const sellerCode = gstStateCode(s.gstin) || '33';
  const buyerState = stateNameFor(d.buyer.gstNo ?? '');
  const buyerCode = gstStateCode(d.buyer.gstNo ?? '');
  const pan = companyPanFromGstin(s.gstin);
  const isProforma = d.paymentTerms.toLowerCase().includes('proforma');
  const totalAmount = Math.round(d.lines.reduce((sum, l) => sum + l.amount, 0) * 100) / 100;
  const weights = [
    d.packingType ? `Packing: ${d.packingType}` : '',
    d.nettWt != null ? `Nett Wt: ${d.nettWt} Kg` : '',
    d.grossWt != null ? `Gross Wt: ${d.grossWt} Kg` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const rowsHtml = deliveryNoteRowsHtml(d.lines);

  const padCell = (label: string, val: string, { bold = false, last = false }: { bold?: boolean; last?: boolean } = {}) => {
    const cls = `cell${last ? ' last' : ''}`;
    const weight = bold ? 'font-weight:800' : 'font-weight:600';
    const content = val ? esc(val) : '&nbsp;';
    return `<div class="${cls}"><div class="lbl">${label}</div><div class="val" style="font-size:10.5px;${weight}">${content}</div></div>`;
  };

  const proformaBadge = isProforma ? ' <span style="border:1px solid #222;padding:0 5px;font-size:9px">Proforma</span>' : '';
  const buyerAddrHtml = d.buyer.address ? `<div>${esc(d.buyer.address)}</div>` : '';
  const buyerCodeSuffix = buyerCode ? `, Code : ${esc(buyerCode)}` : '';
  const refNoAndDate = `${d.orderRef} dt. ${fmtDate(d.orderDate)}`;
  const deliveryTermsHtml = d.deliveryTerms ? `<div>${esc(d.deliveryTerms)}</div>` : '';
  const weightsHtml = weights ? `<div>${esc(weights)}</div>` : '';
  const totalAmountCell = totalAmount > 0 ? `&#8377; ${esc(inr2(totalAmount))}` : '—';
  const wordsText = totalAmount > 0 ? esc(amountInWords(totalAmount)) : '—';
  const panHtml = pan ? `<div style="font-size:10px">Company's PAN : <b>${esc(pan)}</b></div>` : '';
  const remarksText = [isProforma ? 'PROFORMA' : '', d.remarks ?? ''].filter(Boolean).join(' · ') || '—';

  const body =
    '<div style="background:#FBF3C4;padding:8px 10px;border:1px solid #222;width:100%;max-width:192mm;min-height:252mm;margin:0 auto;display:flex;flex-direction:column;break-inside:avoid;page-break-inside:avoid">' +
    `<div style="text-align:center;font-size:12.5px;font-weight:800;letter-spacing:.05em;margin-bottom:4px">DELIVERY NOTE${proformaBadge}</div>` +
    '<div class="pad" style="background:#FBF3C4;flex:1;display:flex;flex-direction:column">' +
    '<div class="grid" style="grid-template-columns:1fr 1fr;border-bottom:1px solid #000">' +
    '<div style="border-right:1px solid #000;display:flex;flex-direction:column">' +
    deliveryNoteSellerHtml(s, sellerState, sellerCode) +
    '<div style="padding:5px 7px;flex:1;font-size:10px;line-height:1.38">' +
    '<div class="lbl">Buyer (Bill to)</div>' +
    `<div style="font-size:11.5px;font-weight:800;margin-top:2px">${esc(d.buyer.business)}</div>` +
    buyerAddrHtml +
    `<div>GSTIN/UIN : ${esc(d.buyer.gstNo || '—')}</div>` +
    `<div>State Name : ${esc(buyerState || '—')}${buyerCodeSuffix}</div>` +
    '</div>' +
    '</div>' +
    '<div>' +
    `<div class="row">${padCell('Delivery Note No.', d.number, { bold: true })}${padCell('Dated', fmtDate(d.date), { bold: true, last: true })}</div>` +
    `<div class="row">${padCell('Packing Slip Ref.', d.packingSlipRef)}${padCell('Mode/Terms of Payment', d.paymentTerms, { bold: true, last: true })}</div>` +
    `<div class="row">${padCell('Reference No. &amp; Date.', refNoAndDate, { bold: true })}${padCell('Other References', d.orderRef, { last: true })}</div>` +
    `<div class="row">${padCell("Buyer's Order No.", d.orderRef, { bold: true })}${padCell("Buyer's Order Date", fmtDate(d.orderDate), { bold: true, last: true })}</div>` +
    `<div class="row">${padCell('Dispatch Doc No.', d.dispatchDocNo || '—')}${padCell('Delivery Note Date', fmtDate(d.date), { last: true })}</div>` +
    `<div class="row">${padCell('Dispatched through', d.dispatchedThrough || '—', { bold: true })}${padCell('Destination', d.destination || '—', { bold: true, last: true })}</div>` +
    '<div style="padding:4px 6px;font-size:9.8px;line-height:1.35">' +
    '<div class="lbl">Terms of Delivery</div>' +
    deliveryTermsHtml +
    weightsHtml +
    `<div style="font-weight:800;margin-top:2px">Bale No. : ${esc(d.baleNo || '—')}</div>` +
    `<div style="font-weight:800">Pcs : ${esc(d.totalPieces)}</div>` +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div style="display:flex;flex:1;flex-direction:column">' +
    '<div class="grid" style="grid-template-columns:36px 1fr 64px 82px 62px 38px 86px">' +
    '<div class="th">Sl No.</div><div class="th" style="text-align:left">Description of Goods</div><div class="th">HSN/SAC</div>' +
    '<div class="th rt">Quantity</div><div class="th rt">Rate</div><div class="th">per</div><div class="th rt" style="border-right:none">Amount</div>' +
    '</div>' +
    rowsHtml +
    '<div class="grid" style="grid-template-columns:36px 1fr 64px 82px 62px 38px 86px;border-top:1px solid #000;background:#F3E79A">' +
    '<div class="td">&nbsp;</div>' +
    '<div class="td rt bold">Total</div>' +
    '<div class="td">&nbsp;</div>' +
    `<div class="td rt bold">${esc(d.totalMetres.toFixed(2))} Mtrs</div>` +
    '<div class="td">&nbsp;</div><div class="td">&nbsp;</div>' +
    `<div class="td rt bold" style="border-right:none">${totalAmountCell}</div>` +
    '</div>' +
    '</div>' +
    '<div class="row" style="justify-content:space-between;padding:4px 7px">' +
    `<div><div class="lbl">Amount Chargeable (in words)</div><div style="font-size:10.5px;font-weight:800;margin-top:1px">${wordsText}</div></div>` +
    '<div style="font-size:9px;font-style:italic">E &amp; O.E</div>' +
    '</div>' +
    '<div class="row" style="justify-content:space-between;align-items:flex-end;padding:5px 7px">' +
    `<div><div class="lbl">Remarks:</div><div style="font-size:10px;font-weight:700">${esc(remarksText)}</div></div>` +
    panHtml +
    '</div>' +
    '<div class="grid" style="grid-template-columns:1fr 1fr">' +
    '<div style="padding:5px 7px 14px;border-right:1px solid #000;font-size:9.5px">Recd. in Good Condition</div>' +
    `<div style="padding:5px 7px;display:flex;flex-direction:column;justify-content:space-between;text-align:right;font-size:9.5px"><div><b>for ${esc(s.name)}</b></div><div style="padding-top:12px">Authorised Signatory</div></div>` +
    '</div>' +
    '</div>' +
    '<div style="text-align:center;font-size:9px;margin-top:4px">This is a Computer Generated Document</div>' +
    '</div>';

  return page(`Delivery Note ${d.number}`, body);
}
