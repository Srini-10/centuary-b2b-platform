import { fmtSlashDate, PAGE_QUALITIES, parseBaleDescription, SELLER, type Seller } from '@cz/domain';
import { esc, padHead, page } from './pad.js';

export interface PackingSlipDocData {
  ref: string;
  serialNo: string;
  date: string;
  shift: string;
  category: string;
  baleType: string;
  packingType: string;
  frGroup: string;
  collectorNo: string;
  exciseNo: string;
  contractNo: string;
  sampleLength: string;
  flags: string;
  fentsRags: string;
  description: string;
  nettWt: number | null;
  grossWt: number | null;
  partyName?: string;
  qualities: { quality: string; rate?: number | null; sortNos?: string[]; pieces: { metres: number | null }[] }[];
  totals: { pieces: number; metres: number; sqMtr: number };
  seller?: Seller;
}

const SLOTS = 20;
const metresOf = (q: PackingSlipDocData['qualities'][number]) =>
  Math.round(q.pieces.reduce((sum, p) => sum + (Number(p.metres) || 0), 0) * 100) / 100;
const piecesOf = (q: PackingSlipDocData['qualities'][number]) => q.pieces.filter((p) => (Number(p.metres) || 0) > 0).length;

function qualityBandHtml(q: PackingSlipDocData['qualities'][number]) {
  const pcs = piecesOf(q);
  const tot = metresOf(q);
  const cols = Math.max(SLOTS, q.pieces.length);
  let headCells = '';
  let valCells = '';
  for (let i = 0; i < cols; i++) {
    const m = Number(q.pieces[i]?.metres) || 0;
    const last = i === cols - 1 ? 'border-right:none;' : '';
    headCells += `<div class="td rt bold" style="${last}font-style:italic;background:#F1EFEC">${i + 1}</div>`;
    valCells += `<div class="td rt" style="${last}border-bottom:none">${m > 0 ? m.toFixed(2) : '&nbsp;'}</div>`;
  }
  const sortSuffix = q.sortNos?.length ? ` &middot; Sort: ${esc(q.sortNos.join(', '))}` : '';
  return (
    '<div style="border-bottom:1px solid #000">' +
    '<div class="row" style="justify-content:space-between;padding:4px 7px;align-items:center">' +
    `<div style="font-size:11px;font-weight:800">Quality : ${esc(q.quality)}<span style="font-weight:500;font-size:9px">${sortSuffix}</span></div>` +
    `<div style="font-size:11px;font-weight:800">Tot. Pcs : ${pcs} &nbsp;&nbsp;&nbsp; Tot. Mtrs : ${tot.toFixed(2)}</div>` +
    '</div>' +
    `<div class="grid" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">` +
    headCells +
    valCells +
    '</div></div>'
  );
}

const cell = (label: string, value: string | number | null, last = false, flex = 1, italic = false) =>
  `<div class="cell${last ? ' last' : ''}" style="flex:${flex};text-align:center"><div class="lbl" style="font-style:italic">${label}</div><div class="val" style="${italic ? 'font-style:italic' : ''}">${value === null || value === '' ? '&nbsp;' : esc(value)}</div></div>`;

// One pad per page of qualities in the Tally Packing Slip horizontal 20-piece strip layout while keeping every field.
export function packingSlipDoc(s: PackingSlipDocData) {
  const pages: PackingSlipDocData['qualities'][] = [];
  for (let at = 0; at < Math.max(1, s.qualities.length); at += PAGE_QUALITIES) pages.push(s.qualities.slice(at, at + PAGE_QUALITIES));
  const t = s.totals;
  const { baleNo, remarks } = parseBaleDescription(s.description);
  const remarksVal = baleNo ? remarks : s.description;
  const seller = s.seller ?? SELLER;

  const pad = (qualities: PackingSlipDocData['qualities'], pi: number) => {
    const lastPage = pi === pages.length - 1;
    const pagesNote = pages.length > 1 ? ` <span style="font-weight:400;font-size:8.5px">(all ${pages.length} pages)</span>` : '';
    const pageOf = pages.length > 1 ? ` of ${pages.length}` : '';
    return (
      `<div style="${lastPage ? '' : 'break-after:page;page-break-after:always;margin-bottom:6mm'}">` +
      padHead('PACKING SLIP', { gst: true, seller }) +
      '<div style="display:flex;justify-content:space-between;padding:4px 2px;font-size:11px;font-weight:700">' +
      `<span>Party Name : ${esc(s.partyName || '—')}</span>` +
      `<span>Page No : ${pi + 1}${pageOf}</span>` +
      '</div>' +
      '<div class="pad">' +
      '<div class="row">' +
      cell('Date', fmtSlashDate(s.date) || s.date, false, 1, true) +
      cell('Serial No', s.serialNo, false, 1, true) +
      cell('Bale No.', baleNo, false, 0.9, true) +
      cell('Type Of Packing', s.packingType, false, 1, true) +
      cell('Nett Wt. in Kg', s.nettWt, false, 0.9) +
      cell('Gross Wt. in Kg', s.grossWt, true, 0.9) +
      '</div>' +
      '<div class="row">' +
      cell('Order No.', s.contractNo, false, 1, true) +
      cell('T. Pieces', t.pieces, false, 1, true) +
      cell('Total Length in Mtr.', t.metres, false, 0.9, true) +
      cell('Remarks', remarksVal, true, 2.8) +
      '</div>' +
      qualities.map(qualityBandHtml).join('') +
      `<div class="row" style="background:#F1EFEC"><div class="cell last" style="padding:3px 6px;font-size:9.5px;font-weight:700">Total : T. Pieces <span style="font-weight:800">${t.pieces}</span> &nbsp;&middot;&nbsp; Total Length <span style="font-weight:800">${t.metres || ''} m</span>${pagesNote}</div></div>` +
      `<div class="row nb" style="padding:5px 7px 2px"><div style="flex:1;text-align:right;font-size:9.5px;font-weight:700">For ${esc(seller.name)},</div></div>` +
      '<div class="row nb" style="padding:10px 7px 5px;font-size:9.5px">' +
      '<div style="flex:1">Prepared by</div><div style="flex:1;text-align:center">Verified by</div><div style="flex:1;text-align:right">Authorised Signature</div>' +
      '</div></div>' +
      '<div style="border:1px solid #000;border-top:none;padding:3px 6px;text-align:center;font-size:9.5px;font-weight:600">This is a Computer Generated Document</div>' +
      '</div>'
    );
  };
  return page(`Packing slip ${s.ref}`, pages.map((list, idx) => pad(list, idx)).join(''));
}
