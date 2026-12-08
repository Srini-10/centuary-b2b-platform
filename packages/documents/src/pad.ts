import { readFileSync } from 'node:fs';
import { SELLER, type Seller } from '@cz/domain';

// The mill's printed books are the spec: same cells, same rules, same order, and bare CSS so each document draws its own pad.
const PAD_CSS =
  '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
  'body{margin:0;padding:0;font-family:"Arial Narrow",Arial,Helvetica,sans-serif;color:#000;font-size:11px}' +
  '.pad{border:1.6px solid #000}' +
  '.row{display:flex;border-bottom:1px solid #000}.row.nb{border-bottom:none}' +
  '.cell{border-right:1px solid #000;padding:2px 5px;flex:1;min-width:0}.cell.last{border-right:none}' +
  '.lbl{font-size:7.6px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.val{font-size:11.5px;font-weight:700;min-height:16px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.ctr{text-align:center}.rt{text-align:right}.bold{font-weight:700}' +
  '.tab{display:inline-block;background:#000;color:#fff;font-size:9.5px;font-weight:700;letter-spacing:.06em;padding:1px 9px}' +
  '.name{font-size:15.5px;font-weight:800;letter-spacing:.01em;line-height:1.15}' +
  '.sub{font-size:9.5px;line-height:1.35}' +
  '.dots{flex:1;border-bottom:1px dotted #000;min-width:24px;margin:0 3px;font-size:11px;font-weight:700;text-align:left;padding-left:2px}' +
  '.dotline{display:flex;align-items:flex-end;gap:2px;padding:2px 5px}' +
  '.th{border-right:1px solid #000;border-bottom:1px solid #000;padding:2px 4px;font-size:8.4px;font-weight:700;text-align:center;line-height:1.15}' +
  '.td{border-right:1px solid #000;border-bottom:1px solid #000;padding:2px 4px;font-size:10.5px;min-height:17px;line-height:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.grid{display:grid}.logo{width:36px;height:36px;object-fit:contain}' +
  '@page{size:A4;margin:5mm 6mm}' +
  '@media screen{html{background:#e5e7eb;padding:16px 0}body{width:100%;max-width:210mm;min-height:297mm;margin:0 auto;padding:6mm 7mm;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.15)}}' +
  '@media print{html,body{background:#fff!important;padding:0!important;margin:0!important;width:auto!important;max-width:none!important;min-height:auto!important;box-shadow:none!important}.tally-sheet{max-width:100%!important;width:100%!important;overflow:hidden}}';

// The letterhead documents (the pricelist) use the plain table style instead of a pad.
const LETTER_CSS =
  '*{box-sizing:border-box}body{margin:0;padding:26px;font-family:Inter,Arial,sans-serif;color:#1B1917;font-size:12px}' +
  'table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #444;padding:5px 7px;font-size:11px;text-align:left}' +
  'th{background:#f2f0ee;font-weight:700}h1{font-size:17px;margin:0}h2{font-size:13px;margin:16px 0 4px}' +
  '.hd{text-align:center;border:2px solid #111;padding:10px;margin-bottom:12px}.rt{text-align:right}' +
  '.kv{display:flex;gap:18px;flex-wrap:wrap;margin:6px 0}.kv div{font-size:11px}' +
  '@media print{body{padding:12px}}';

// Blank rows keep a printout line for line with the pad.
export const PAD_BLANK_ROWS = 16;

let logo: string | undefined;
export const logoUri = () => (logo ??= `data:image/jpeg;base64,${readFileSync(new URL('../assets/centuary-logo.jpg', import.meta.url)).toString('base64')}`);
let invoiceLogo: string | undefined;
export const invoiceLogoUri = () =>
  (invoiceLogo ??= `data:image/jpeg;base64,${readFileSync(new URL('../assets/centuary-invoice-logo.jpg', import.meta.url)).toString('base64')}`);

export const esc = (value: unknown) => {
  const raw = typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';
  return raw.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
};

// Documents need no scripts, so the page forbids them itself: a srcdoc frame or a phone's print view applies the meta policy.
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">`;

export function page(title: string, body: string, style: 'pad' | 'letter' = 'pad') {
  return `<!doctype html><html><head><meta charset="utf-8">${CSP}<title>${esc(title)}</title><style>${style === 'pad' ? PAD_CSS : LETTER_CSS}</style></head><body>${body}</body></html>`;
}

export interface Cell {
  v?: string | number;
  style?: string;
}

// Cell values are already-escaped HTML; callers escape text with esc().
export function padRow(cells: readonly (Cell | string)[], widths: string, cls = 'td') {
  let h = `<div class="grid" style="grid-template-columns:${widths}">`;
  cells.forEach((c, i) => {
    const last = i === cells.length - 1;
    const cell = typeof c === 'string' ? { v: c } : c;
    const borderStyle = last ? 'border-right:none' : '';
    const extraStyle = cell.style ? `;${cell.style}` : '';
    h += `<div class="${cls}" style="${borderStyle}${extraStyle}">${cell.v ?? '&nbsp;'}</div>`;
  });
  return `${h}</div>`;
}

export interface HeadOptions {
  jurisdiction?: boolean;
  underlineTab?: boolean;
  gst?: boolean;
  oneLineAddr?: boolean;
  emailLine?: boolean;
  seller?: Seller;
}

function formatSellerPhones(s: Seller): string[] {
  const parts: string[] = [];
  const phoneText = (s.phone ?? '').trim();
  const mobileText = (s.mobile ?? '').trim();
  const offMobileText = (s.offMobile ?? '').trim();
  if (phoneText) parts.push(`Phone : ${esc(phoneText)}`);
  if (mobileText) parts.push(`Mob : ${esc(mobileText)}`);
  if (offMobileText) parts.push(`Off. Mob : ${esc(offMobileText)}`);
  return parts;
}

function padHeadTab(docTab: string, o: HeadOptions, gstText: string): string {
  if (o.underlineTab) {
    return `<span style="font-size:10.5px;font-weight:800;text-decoration:underline;letter-spacing:.04em">${docTab}</span>`;
  }
  const gstBadge =
    o.gst && gstText ? `<span style="float:right;font-size:9.5px;font-weight:700">GST NO : ${esc(gstText)}</span>` : '';
  return `<span class="tab">${docTab}</span>${gstBadge}`;
}

// The pads' own masthead: logo, black document tab, GST line, then the company block.
export function padHead(docTab: string, o: HeadOptions = {}) {
  const s = o.seller ?? SELLER;
  const gstText = (s.gstin ?? '').trim();
  const officeText = (s.office ?? '').trim();
  const addrText = (s.addr ?? '').trim();
  const tabHtml = padHeadTab(docTab, o, gstText);
  const inlineLine = [officeText, o.oneLineAddr ? addrText : ''].filter(Boolean).join(' ');
  const emailText = (s.email ?? '').trim();
  const phoneParts = formatSellerPhones(s);
  const metaParts = [gstText ? `GST NO : ${esc(gstText)}` : '', emailText ? `E-mail : ${esc(emailText)}` : ''].filter(Boolean);
  const hasAddress = Boolean(inlineLine || (!o.oneLineAddr && addrText));
  const jurisdictionHtml = o.jurisdiction
    ? `<div class="sub" style="font-size:8.4px;letter-spacing:.06em;text-transform:uppercase">${esc(s.jurisdiction ?? '')}</div>`
    : '';
  const inlineHtml = inlineLine ? `<div class="sub">${esc(inlineLine)}</div>` : '';
  const addrHtml = !o.oneLineAddr && addrText ? `<div class="sub">${esc(addrText)}</div>` : '';
  const phonesHtml = phoneParts.length ? `<div class="sub">${phoneParts.join(', ')}</div>` : '';
  const metaHtml = o.emailLine && metaParts.length ? `<div class="sub">${metaParts.join(' &nbsp; ')}</div>` : '';
  return (
    '<div class="row">' +
    '<div class="cell last" style="display:flex;gap:8px;align-items:flex-start;padding:5px 7px">' +
    `<div style="width:40px;flex:0 0 40px;text-align:center"><img class="logo" src="${logoUri()}" alt=""><div style="font-size:6px;font-weight:700;letter-spacing:.04em">CENTUARY</div></div>` +
    '<div style="flex:1;min-width:0;text-align:center">' +
    jurisdictionHtml +
    `<div style="margin-bottom:1px">${tabHtml}</div>` +
    `<div class="name">${esc(s.name ?? '')}${hasAddress ? ',' : ''}</div>` +
    inlineHtml +
    addrHtml +
    phonesHtml +
    metaHtml +
    '</div>' +
    '<div style="width:40px;flex:0 0 40px"></div>' +
    '</div></div>'
  );
}

// A dotted fill-in line: the label, then the value written over the rule.
export function padDots(label: string, value: string | number | null | undefined, o: { flex?: number; underline?: boolean } = {}) {
  return (
    `<div class="dotline" style="flex:${o.flex ?? 1};min-width:0">` +
    `<span style="font-size:9.5px;font-weight:700;white-space:nowrap${o.underline ? ';text-decoration:underline' : ''}">${label}</span>` +
    `<span class="dots">${esc(value ?? '')}</span></div>`
  );
}

// The letterhead the pricelist is printed on.
export function sellerHead(docLabel: string, s: Seller = SELLER) {
  return (
    `<div class="hd"><div style="font-size:10px;letter-spacing:.08em">${esc(s.jurisdiction)}</div>` +
    `<div style="font-weight:800;font-size:11px;margin:2px 0 4px">${docLabel}</div>` +
    `<h1>${esc(s.name)}</h1>` +
    `<div style="font-size:10.5px;margin-top:3px">${esc(s.office)}, ${esc(s.addr)}</div>` +
    `<div style="font-size:10.5px">Phone: ${esc(s.phone)} &middot; Mob: ${esc(s.mobile)} &middot; Off. Mob: ${esc(s.offMobile)}</div>` +
    `<div style="font-size:10.5px">GST NO: ${esc(s.gstin)} &middot; E-mail: ${esc(s.email)}</div></div>`
  );
}
