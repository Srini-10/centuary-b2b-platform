import { fmtDate, paiseOf, SELLER, type Seller } from '@cz/domain';
import { esc, PAD_BLANK_ROWS, padDots, padHead, padRow, page } from './pad.js';

export interface OrderFormData {
  ref: string;
  placedAt: string;
  // The day the office approved the request — the order's own date. A request not yet approved has none and prints the day it was raised.
  orderedAt: string | null;
  transport: string;
  deliveryPlace?: string;
  deliveryMode?: string;
  remarks: string;
  narration?: string;
  customer: { contact: string; mobile: string; business: string; address: string; city: string; gstNo: string | null };
  agent: { name: string; agency: string; territory: string; mobile: string; gstPan: string } | null;
  // Live lines only; the description already names the variant and cut.
  lines: { desc: string; qty: number; tan: number | null; price: number }[];
  subtotal?: number;
  discountPct?: number;
  discount?: number;
  proformaPct?: number;
  proformaDiscount?: number;
  taxable?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  total?: number;
  seller?: Seller;
}

const W = '34px 1fr 58px 46px 46px 30px 112px';

export function orderForm(o: OrderFormData) {
  const c = o.customer;
  const ag = o.agent;
  let rows = o.lines
    .map((l, i) =>
      padRow(
        [
          { v: i + 1, style: 'text-align:center' },
          { v: esc(l.desc) },
          { v: l.qty, style: 'text-align:right' },
          { v: l.tan ?? '', style: 'text-align:center' },
          { v: Math.trunc(l.price), style: 'text-align:right' },
          { v: paiseOf(l.price), style: 'text-align:right' },
          { v: o.remarks && i === 0 ? esc(o.remarks) : '' },
        ],
        W,
      ),
    )
    .join('');

  const blankRowsCount = Math.max(0, PAD_BLANK_ROWS - o.lines.length);
  for (let i = 0; i < blankRowsCount; i++) rows += padRow(['', '', '', '', '', '', ''], W);

  const narrationText = o.narration || o.remarks;

  return page(
    `Order ${o.ref}`,
    '<div class="pad">' +
      padHead('ORDER FORM', { jurisdiction: true, underlineTab: true, seller: o.seller }) +
      '<div class="row">' +
      '<div class="cell" style="padding:0">' +
      padDots("Buyer's Name :", c.contact, { underline: true }) +
      padDots('M.D.Name :', c.contact, { underline: true }) +
      padDots('M.D. Mobile No :', c.mobile, { underline: true }) +
      padDots('M/s.', c.business, { underline: true }) +
      padDots('Address', c.address, { underline: true }) +
      padDots('', c.city) +
      padDots('GST No.', c.gstNo ?? '', { underline: true }) +
      '</div>' +
      '<div class="cell last" style="padding:0">' +
      padDots('Agent Name :', ag ? ag.name : 'Direct party', { underline: true }) +
      padDots('M/s.', ag ? ag.agency || ag.name : '') +
      padDots('', ag?.territory ?? '') +
      padDots('', ag?.mobile ?? '') +
      padDots('', ag?.gstPan ?? '') +
      padDots('', '') +
      padDots('', '') +
      '</div></div>' +
      '<div class="row" style="align-items:flex-end">' +
      padDots('Indent No.', o.ref, { flex: 1 }) +
      padDots('Transport', o.transport, { flex: 1.2 }) +
      (o.deliveryPlace ? padDots('Delivery Place', o.deliveryPlace, { flex: 1.2 }) : '') +
      (o.deliveryMode ? padDots('Delivery Mode', o.deliveryMode, { flex: 0.9 }) : '') +
      padDots('Date', fmtDate(o.orderedAt ?? o.placedAt), { flex: 0.9 }) +
      '</div>' +
      padRow([{ v: 'Sl.<br>No.' }, { v: 'DESCRIPTION' }, { v: 'Mtrs.' }, { v: 'Bale' }, { v: 'Ex Mill Rate<br>Rs.' }, { v: '<br>P.' }, { v: 'REMARKS' }], W, 'th') +
      rows +
      (narrationText ? `<div class="row" style="padding:5px 7px;font-size:9.5px;line-height:1.4"><b>Narration :&nbsp;</b>${esc(narrationText)}</div>` : '') +
      '<div class="row nb" style="padding:6px 7px 4px">' +
      '<div style="flex:1;font-size:9.5px;font-weight:700">Buyer\'s Signature</div>' +
      `<div style="flex:1;text-align:right;font-size:9.5px;font-weight:700">For ${esc((o.seller ?? SELLER).name)},</div>` +
      '</div></div>',
  );
}
