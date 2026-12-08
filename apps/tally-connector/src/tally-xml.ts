import type { PushDeliveryNote, PushLedger, PushReceipt, PushSalesOrder, PushStockCategory, PushStockGroup, PushStockItem } from '@cz/contracts';

// Everything written into Tally is escaped for both element text and attribute values.
import { type CompanyShapes, shapedXml } from './item-labels.ts';
import { priceXml } from './item-prices.ts';

export const esc = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replace(/[^\x00-\x7F]/gu, (c) => `&#${c.codePointAt(0)};`);
};

let isEdu = process.env.TALLY_EDU_MODE === 'true';
export function setEduMode(value: boolean) {
  isEdu = value;
}
const tallyDate = (iso: string) => (isEdu ? `${iso.slice(0, 7).replaceAll('-', '')}01` : iso.replaceAll('-', ''));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Tally's own way of writing a date in a voucher's order details: 1-Sep-2026.
const tallyDay = (iso: string) => `${isEdu ? 1 : Number(iso.slice(8, 10))}-${MONTHS[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}`;
// A date as Tally already holds it, for matching the voucher to alter: no educational-mode coercion.
const storedDay = (iso: string) => `${iso.slice(8, 10)}-${MONTHS[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}`;
const round2 = (value: number) => Math.round(value * 100) / 100;
const tag = (name: string, value: string | number) => `<${name}>${esc(value)}</${name}>`;
// Blank fields are left out, so an import never clears what the office typed into Tally.
const optional = (name: string, value: string) => (value.trim() ? tag(name, value.trim()) : '');

// The import envelope in the shape TallyPrime accepted for masters and vouchers.
export function importEnvelope(report: 'All Masters' | 'Vouchers', company: string, messages: string[]) {
  const current = company ? `<STATICVARIABLES><SVCURRENTCOMPANY>${esc(company)}</SVCURRENTCOMPANY></STATICVARIABLES>` : '';
  const body = messages.map((message) => `<TALLYMESSAGE xmlns:UDF="TallyUDF">${message}</TALLYMESSAGE>`).join('');
  return `<?xml version="1.0" encoding="utf-8"?><ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>${report}</REPORTNAME>${current}</REQUESTDESC><REQUESTDATA>${body}</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`;
}

export const unitXml = (symbol: string, formal: string) =>
  `<UNIT NAME="${esc(symbol)}" ACTION="Create">${tag('NAME', symbol)}<ISSIMPLEUNIT>Yes</ISSIMPLEUNIT>${tag('ORIGINALNAME', formal)}<DECIMALPLACES>2</DECIMALPLACES></UNIT>`;

// A plain ledger: the least Tally needs to accept a tax, discount or sales ledger a voucher names.
export const simpleLedgerXml = (name: string, parent: string) =>
  `<LEDGER NAME="${esc(name)}" ACTION="Create">${tag('NAME', name)}${tag('PARENT', parent)}</LEDGER>`;

const LEDGER_GROUPS: [RegExp, string][] = [
  [/tax|cgst|sgst|igst|cess/i, 'Duties & Taxes'],
  [/discount/i, 'Indirect Expenses'],
  [/sales|turnover/i, 'Sales Accounts'],
  [/bank/i, 'Bank Accounts'],
  [/cash/i, 'Cash-in-Hand'],
];
const MISSING_LEDGER = /ledger '([^']+)' does not exist/gi;
const unescapeXml = (value: string) => value.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const tagged = (xml: string, name: string) => [...xml.matchAll(new RegExp(`<${name}>([^<]+)</${name}>`, 'g'))].map((match) => unescapeXml(match[1]!));

// One missing ledger Tally named, with the group it is filed under (null when the name says nothing about it).
export type MissingLedger = { name: string; parent: string | null };

// Tally refuses a voucher for a ledger it lacks; only the ones the voucher itself names are taken, and never its party,
// which the platform creates with its GSTIN. Tax, discount, sales and bank ledgers are recognised by their names.
export function missingLedgers(lineErrors: string[], voucherXml: string): MissingLedger[] {
  const party = new Set(tagged(voucherXml, 'PARTYLEDGERNAME'));
  const named = new Set(tagged(voucherXml, 'LEDGERNAME'));
  const names = new Set([...lineErrors.join('; ').matchAll(MISSING_LEDGER)].map((match) => match[1]!));
  return [...names]
    .filter((name) => named.has(name) && !party.has(name))
    .map((name) => ({ name, parent: LEDGER_GROUPS.find(([pattern]) => pattern.test(name))?.[1] ?? null }));
}

export type MasterAction = 'Create' | 'Alter' | 'Delete';

// A master is addressed by the name Tally holds it under now; Delete needs nothing more.
const master = (type: string, current: string, action: MasterAction, body: string) =>
  `<${type} NAME="${esc(current)}" ACTION="${action}">${action === 'Delete' ? '' : body}</${type}>`;

// TallyPrime 4 keeps address and GST registration in lists dated from the books' first day (plain fields for earlier releases); the same date alters that entry.
export function ledgerXml(action: MasterAction, current: string, l: PushLedger, booksFrom: string) {
  const address = l.address.length ? `<ADDRESS.LIST TYPE="String">${l.address.map((line) => tag('ADDRESS', line)).join('')}</ADDRESS.LIST>` : '';
  const dated = tag('APPLICABLEFROM', booksFrom);
  const mailing =
    booksFrom && (address || l.state || l.pin)
      ? `<LEDMAILINGDETAILS.LIST>${address}${dated}${optional('PINCODE', l.pin)}${tag('MAILINGNAME', l.mailingName)}${optional('STATE', l.state)}<COUNTRY>India</COUNTRY></LEDMAILINGDETAILS.LIST>`
      : '';
  const gst = booksFrom
    ? `<LEDGSTREGDETAILS.LIST>${dated}${tag('GSTREGISTRATIONTYPE', l.registrationType)}${optional('PLACEOFSUPPLY', l.state)}${optional('GSTIN', l.gstin)}</LEDGSTREGDETAILS.LIST>`
    : '';
  return master(
    'LEDGER',
    current,
    action,
    tag('NAME', l.name) +
      tag('PARENT', l.parent) +
      '<ISBILLWISEON>Yes</ISBILLWISEON>' +
      `<MAILINGNAME.LIST TYPE="String">${tag('MAILINGNAME', l.mailingName)}</MAILINGNAME.LIST>` +
      address +
      optional('LEDSTATENAME', l.state) +
      optional('PINCODE', l.pin) +
      '<COUNTRYNAME>India</COUNTRYNAME>' +
      tag('GSTREGISTRATIONTYPE', l.registrationType) +
      optional('PARTYGSTIN', l.gstin) +
      mailing +
      gst +
      optional('LEDGERCONTACT', l.contact) +
      optional('LEDGERMOBILE', l.mobile) +
      optional('EMAIL', l.email) +
      (l.creditDays > 0 ? tag('BILLCREDITPERIOD', `${l.creditDays} Days`) : ''),
  );
}

export const stockGroupXml = (action: MasterAction, current: string, g: PushStockGroup) =>
  master('STOCKGROUP', current, action, tag('NAME', g.name) + tag('PARENT', g.parent));

// A stock category is a name on its own: an item names it in its Category field rather than sitting under it.
export const stockCategoryXml = (action: MasterAction, current: string, c: PushStockCategory) =>
  master('STOCKCATEGORY', current, action, tag('NAME', c.name));

// The item's name, the stock category it is filed under, and the three numbers the platform owns: its Sort no. goes to Tally's
// Sort No., its Width to the Dimension just below it and its Stock benchmark to the Re-order Level, on a Tally that stores them
// there (the platform's Short number is never sent, and Part No. stays the accountant's own). Its GST rate and HSN stay with
// the accountant in Tally. Blank fields are left out, so an edit never clears what the office typed. A Tally that keeps them as
// fields of its own gets them in the shape it exported them in, which is the only shape it takes back.
// The product's rate goes the same way: into the price list these books were read holding, and nowhere else.
export function stockItemXml(action: MasterAction, current: string, s: PushStockItem, shapes: CompanyShapes = {}) {
  const names = [...new Set([s.name, s.alias].filter(Boolean))];
  // Tally refuses a part number that repeats a name or alias as a duplicate entry.
  const partNo = names.some((name) => name.toLowerCase() === s.partNo.toLowerCase()) ? '' : s.partNo;
  const fallbackReorder = s.reorder
    ? `<REORDERBASE.LIST><REORDERLEVEL>${esc(s.reorder)}</REORDERLEVEL></REORDERBASE.LIST><REORDERLEVEL>${esc(s.reorder)}</REORDERLEVEL>`
    : '';
  const reorderXml = shapes.reorder ? shapedXml(shapes.reorder, s.reorder ?? '') : fallbackReorder;
  return master(
    'STOCKITEM',
    current,
    action,
    `<LANGUAGENAME.LIST><NAME.LIST TYPE="String">${names.map((name) => tag('NAME', name)).join('')}</NAME.LIST></LANGUAGENAME.LIST>` +
      tag('PARENT', s.group) +
      tag('BASEUNITS', s.unit) +
      optional('CATEGORY', s.category ?? '') +
      optional('PARTNO', partNo) +
      (shapes.sortNo ? shapedXml(shapes.sortNo, s.sortNo ?? '') : optional('SORTNO', s.sortNo ?? '')) +
      (shapes.width ? shapedXml(shapes.width, s.width ?? '') : optional('DIMENSION', s.width ?? '')) +
      reorderXml +
      priceXml(shapes.price, s.rate ?? 0, s.unit, s.priceLevel ?? '', new Date().toISOString().slice(0, 10)) +
      tag('ISBATCHWISEON', s.batchEnabled ? 'Yes' : 'No') +
      optional('DESCRIPTION', s.description),
  );
}

// The voucher's Dispatch Details, as TallyPrime's own tags name them. The client's Tally relabels them Transporter Name, Delivery Place and
// Line / Agent Name. The first two are the tags the sync already reads back from Tally's invoices; the agent tag is EICHECKPOST
// (mapped to 'Carrier Name/Agent' in standard TallyPrime Dispatch Details), with BASICAGENTNAME as fallback.
export const DISPATCH_TAGS = { transporter: 'BASICSHIPPEDBY', deliveryPlace: 'BASICFINALDESTINATION', agent: 'EICHECKPOST', legacyAgent: 'BASICAGENTNAME' } as const;

// A Sales Order voucher: Tally numbers it; the ORD number goes in its order reference and narration so it can be found again.
export type SalesOrderAction = 'Create' | 'Alter';
// Tally's identity for an edit; it matches the voucher by date, type and number — the GUID alone makes a second one instead.
export type SalesOrderIdentity = { guid: string; masterId: number; alterId: number; number: string; date: string };

// Voucher cancellation names the voucher the way an alteration does and sets ACTION="Cancel"; the body is left out.
export function salesOrderCancelXml(identity: SalesOrderIdentity) {
  return (
    `<VOUCHER DATE="${storedDay(identity.date)}" TAGNAME="Voucher Number" TAGVALUE="${esc(identity.number)}" VCHTYPE="Sales Order" ACTION="Cancel" OBJVIEW="Invoice Voucher View">` +
    tag('DATE', tallyDate(identity.date)) +
    '<VOUCHERTYPENAME>Sales Order</VOUCHERTYPENAME>' +
    tag('VOUCHERNUMBER', identity.number) +
    tag('GUID', identity.guid) +
    tag('MASTERID', identity.masterId) +
    tag('ALTERID', identity.alterId) +
    '</VOUCHER>'
  );
}

function buildSalesOrderVoucherId(action: SalesOrderAction, ref: string, identity?: SalesOrderIdentity): string {
  if (action === 'Alter' && identity) {
    return tag('VOUCHERNUMBER', identity.number) + tag('GUID', identity.guid) + tag('MASTERID', identity.masterId) + tag('ALTERID', identity.alterId);
  }
  return ref ? tag('VOUCHERNUMBER', ref) : '';
}

function buildSalesOrderLineXml(line: PushSalesOrder['lines'][number], ref: string, due: string, salesLedger?: string): string {
  const rate = round2(line.rate);
  const amount = round2(line.amount);
  const isZero = amount === 0;
  const rateStr = `${rate}/${line.unit}`;
  const qtyStr = `${line.qty} ${line.unit}`;
  const zeroTag = isZero ? '<ISZEROVALUED>Yes</ISZEROVALUED>' : '';
  const salesLedgerXml = salesLedger
    ? `<ACCOUNTINGALLOCATIONS.LIST>${tag('LEDGERNAME', salesLedger)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>${tag('AMOUNT', amount)}</ACCOUNTINGALLOCATIONS.LIST>`
    : '';
  return (
    `<ALLINVENTORYENTRIES.LIST>${tag('STOCKITEMNAME', line.item)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>` +
    zeroTag +
    tag('RATE', rateStr) +
    tag('AMOUNT', amount) +
    tag('ACTUALQTY', qtyStr) +
    tag('BILLEDQTY', qtyStr) +
    `<BATCHALLOCATIONS.LIST><BATCHNAME>&#4; Any</BATCHNAME>${zeroTag}${tag('ORDERNO', ref)}${due}${tag('AMOUNT', amount)}${tag('ACTUALQTY', qtyStr)}${tag('BILLEDQTY', qtyStr)}</BATCHALLOCATIONS.LIST>` +
    salesLedgerXml +
    '</ALLINVENTORYENTRIES.LIST>'
  );
}

export function salesOrderXml(so: PushSalesOrder, action: SalesOrderAction = 'Create', identity?: SalesOrderIdentity) {
  const goods = round2(so.lines.reduce((sum, line) => sum + line.amount, 0));
  const party = round2(goods + so.cgst + so.sgst + (so.igst ?? 0));
  // Every order line needs a due date, or Tally sets the Sales Order aside as an exception; it falls back to the order's date.
  const dueOn = tallyDay(so.dueDate || so.date);
  const due = `<ORDERDUEDATE P="${dueOn}">${dueOn}</ORDERDUEDATE>`;
  const ledger = (name: string, value: number, credit: boolean) =>
    `<LEDGERENTRIES.LIST>${tag('LEDGERNAME', name)}<ISDEEMEDPOSITIVE>${credit ? 'No' : 'Yes'}</ISDEEMEDPOSITIVE>${tag('AMOUNT', credit ? value : -value)}</LEDGERENTRIES.LIST>`;
  const items = so.lines.map((line) => buildSalesOrderLineXml(line, so.ref, due, so.salesLedger)).join('');

  const addressLines = (so.address ?? []).map((line) => line.trim()).filter(Boolean);
  const addressXml = addressLines.length ? `<ADDRESS.LIST TYPE="String">${addressLines.map((line) => tag('ADDRESS', line)).join('')}</ADDRESS.LIST>` : '';
  const buyerAddressXml = addressLines.length ? `<BASICBUYERADDRESS.LIST TYPE="String">${addressLines.map((line) => tag('BASICBUYERADDRESS', line)).join('')}</BASICBUYERADDRESS.LIST>` : '';

  const voucherId = buildSalesOrderVoucherId(action, so.ref, identity);
  const identify = action === 'Alter' && identity ? ` DATE="${storedDay(identity.date)}" TAGNAME="Voucher Number" TAGVALUE="${esc(identity.number)}"` : '';

  return (
    `<VOUCHER${identify} VCHTYPE="Sales Order" ACTION="${action}" OBJVIEW="Invoice Voucher View">` +
    '<ALLOWZEROVALUEDENTRIES>Yes</ALLOWZEROVALUEDENTRIES>' +
    voucherId +
    tag('DATE', tallyDate(so.date)) +
    tag('EFFECTIVEDATE', tallyDate(so.date)) +
    '<VOUCHERTYPENAME>Sales Order</VOUCHERTYPENAME>' +
    tag('PARTYLEDGERNAME', so.party) +
    tag('PARTYNAME', so.party) +
    tag('PARTYMAILINGNAME', so.party) +
    tag('BASICBUYERNAME', so.party) +
    tag('BASICBASEPARTYNAME', so.party) +
    tag('CONSIGNEEMAILINGNAME', so.party) +
    addressXml +
    buyerAddressXml +
    optional('STATENAME', so.state ?? '') +
    optional('CONSIGNEESTATENAME', so.state ?? '') +
    optional('PARTYPINCODE', so.pin ?? '') +
    optional('CONSIGNEEPINCODE', so.pin ?? '') +
    optional('PARTYGSTIN', so.gstin ?? '') +
    optional('CONSIGNEEGSTIN', so.gstin ?? '') +
    optional('PLACEOFSUPPLY', so.state ?? '') +
    optional('GSTREGISTRATIONTYPE', so.gstin ? 'Regular' : 'Unregistered') +
    '<COUNTRYOFRESIDENCE>India</COUNTRYOFRESIDENCE>' +
    '<CONSIGNEECOUNTRYNAME>India</CONSIGNEECOUNTRYNAME>' +
    tag('REFERENCE', so.ref) +
    optional(DISPATCH_TAGS.transporter, so.transporter ?? '') +
    optional(DISPATCH_TAGS.deliveryPlace, so.deliveryPlace ?? '') +
    optional(DISPATCH_TAGS.agent, so.agent ?? '') +
    optional(DISPATCH_TAGS.legacyAgent, so.agent ?? '') +
    tag('NARRATION', so.narration) +
    '<PERSISTEDVIEW>Invoice Voucher View</PERSISTEDVIEW><ISINVOICE>Yes</ISINVOICE>' +
    (party === 0
      ? `<LEDGERENTRIES.LIST>${tag('LEDGERNAME', so.party)}<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><ISPARTYLEDGER>Yes</ISPARTYLEDGER><ISZEROVALUED>Yes</ISZEROVALUED>${tag('AMOUNT', 0)}</LEDGERENTRIES.LIST>`
      : `<LEDGERENTRIES.LIST>${tag('LEDGERNAME', so.party)}<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><ISPARTYLEDGER>Yes</ISPARTYLEDGER>${tag('AMOUNT', -party)}</LEDGERENTRIES.LIST>`) +
    (so.cgst > 0 ? ledger(so.cgstLedger, so.cgst, true) : '') +
    (so.sgst > 0 ? ledger(so.sgstLedger, so.sgst, true) : '') +
    ((so.igst ?? 0) > 0 && so.igstLedger ? ledger(so.igstLedger, so.igst!, true) : '') +
    items +
    '</VOUCHER>'
  );
}

export function deliveryNoteCancelXml(identity: SalesOrderIdentity) {
  return (
    `<VOUCHER DATE="${storedDay(identity.date)}" TAGNAME="Voucher Number" TAGVALUE="${esc(identity.number)}" VCHTYPE="Delivery Note" ACTION="Cancel" OBJVIEW="Invoice Voucher View">` +
    tag('DATE', tallyDate(identity.date)) +
    '<VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>' +
    tag('VOUCHERNUMBER', identity.number) +
    tag('GUID', identity.guid) +
    tag('MASTERID', identity.masterId) +
    tag('ALTERID', identity.alterId) +
    '</VOUCHER>'
  );
}

export function deliveryNoteXml(dn: PushDeliveryNote & { godown?: string }, action: SalesOrderAction = 'Create', identity?: SalesOrderIdentity) {
  const dueOn = tallyDay(dn.dueDate || dn.date);
  const due = `<ORDERDUEDATE P="${dueOn}">${dueOn}</ORDERDUEDATE>`;
  const godownXml = dn.godown?.trim() ? tag('GODOWNNAME', dn.godown.trim()) : '';
  const items = dn.lines
    .map((line) => {
      const rate = round2(line.rate);
      const amount = round2(line.amount);
      const rateStr = `${rate}/${line.unit}`;
      const qtyStr = `${line.qty} ${line.unit}`;
      const mtsXml = line.pieces
        .map(
          (p, idx) =>
            `<ADSVCHMTS.LIST>${tag('SLNO', p.slNo ?? idx + 1)}${tag('SQMETRE', p.metres)}${tag('PCS', p.pcs ?? 1)}</ADSVCHMTS.LIST>`,
        )
        .join('');
      const salesLedgerXml = dn.salesLedger
        ? `<ACCOUNTINGALLOCATIONS.LIST>${tag('LEDGERNAME', dn.salesLedger)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>${tag('AMOUNT', amount)}</ACCOUNTINGALLOCATIONS.LIST>`
        : '';
      return (
        `<ALLINVENTORYENTRIES.LIST>${tag('STOCKITEMNAME', line.item)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>` +
        tag('RATE', rateStr) +
        tag('AMOUNT', amount) +
        tag('ACTUALQTY', qtyStr) +
        tag('BILLEDQTY', qtyStr) +
        `<BATCHALLOCATIONS.LIST>${godownXml}<BATCHNAME>&#4; Any</BATCHNAME>${tag('TRACKINGNUMBER', dn.serialNo || dn.ref)}${tag('ORDERNO', dn.orderRef)}${due}${tag('AMOUNT', amount)}${tag('ACTUALQTY', qtyStr)}${tag('BILLEDQTY', qtyStr)}</BATCHALLOCATIONS.LIST>` +
        mtsXml +
        salesLedgerXml +
        '</ALLINVENTORYENTRIES.LIST>'
      );
    })
    .join('');

  const addressLines = (dn.address ?? []).map((line) => line.trim()).filter(Boolean);
  const addressXml = addressLines.length ? `<ADDRESS.LIST TYPE="String">${addressLines.map((line) => tag('ADDRESS', line)).join('')}</ADDRESS.LIST>` : '';
  const buyerAddressXml = addressLines.length ? `<BASICBUYERADDRESS.LIST TYPE="String">${addressLines.map((line) => tag('BASICBUYERADDRESS', line)).join('')}</BASICBUYERADDRESS.LIST>` : '';
  const voucherId = action === 'Alter' && identity ? tag('VOUCHERNUMBER', identity.number) + tag('GUID', identity.guid) + tag('MASTERID', identity.masterId) + tag('ALTERID', identity.alterId) : '';
  const identify = action === 'Alter' && identity ? ` DATE="${storedDay(identity.date)}" TAGNAME="Voucher Number" TAGVALUE="${esc(identity.number)}"` : '';
  const baleUdf = dn.baleNo ? `<UDF:BALENO.LIST DESC="Bale No."><UDF:BALENO>${esc(dn.baleNo)}</UDF:BALENO></UDF:BALENO.LIST>` : '';
  const packingUdf = dn.packingType ? `<UDF:TYPEOFPACKING.LIST DESC="Type Of Packing"><UDF:TYPEOFPACKING>${esc(dn.packingType)}</UDF:TYPEOFPACKING></UDF:TYPEOFPACKING.LIST>` : '';

  return (
    `<VOUCHER${identify} VCHTYPE="Delivery Note" ACTION="${action}" OBJVIEW="Invoice Voucher View">` +
    '<ALLOWZEROVALUEDENTRIES>Yes</ALLOWZEROVALUEDENTRIES>' +
    voucherId +
    tag('DATE', tallyDate(dn.date)) +
    tag('EFFECTIVEDATE', tallyDate(dn.date)) +
    '<VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>' +
    tag('PARTYLEDGERNAME', dn.party) +
    tag('PARTYNAME', dn.party) +
    tag('PARTYMAILINGNAME', dn.party) +
    addressXml +
    optional('STATENAME', dn.state ?? '') +
    optional('PINCODE', dn.pin ?? '') +
    optional('PARTYGSTIN', dn.gstin ?? '') +
    tag('REFERENCE', dn.ref) +
    tag('BASICORDERREF', dn.orderRef) +
    optional(DISPATCH_TAGS.transporter, dn.transporter ?? '') +
    optional(DISPATCH_TAGS.deliveryPlace, dn.deliveryPlace ?? '') +
    optional('BASICPACKINGTYPE', dn.packingType ?? '') +
    baleUdf +
    packingUdf +
    tag('NARRATION', dn.narration) +
    '<PERSISTEDVIEW>Invoice Voucher View</PERSISTEDVIEW>' +
    items +
    '</VOUCHER>'
  );
}

// A payment recorded on the platform, as a Receipt that settles the invoice's bill: the party is credited and the bank or cash ledger debited.
export function receiptXml(r: PushReceipt) {
  const value = round2(r.amount);
  return (
    '<VOUCHER VCHTYPE="Receipt" ACTION="Create" OBJVIEW="Accounting Voucher View">' +
    tag('DATE', tallyDate(r.date)) +
    '<VOUCHERTYPENAME>Receipt</VOUCHERTYPENAME>' +
    tag('PARTYLEDGERNAME', r.party) +
    tag('NARRATION', r.narration) +
    '<PERSISTEDVIEW>Accounting Voucher View</PERSISTEDVIEW>' +
    `<ALLLEDGERENTRIES.LIST>${tag('LEDGERNAME', r.party)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><ISPARTYLEDGER>Yes</ISPARTYLEDGER>${tag('AMOUNT', value)}` +
    `<BILLALLOCATIONS.LIST>${tag('NAME', r.invoice)}<BILLTYPE>Agst Ref</BILLTYPE>${tag('AMOUNT', value)}</BILLALLOCATIONS.LIST></ALLLEDGERENTRIES.LIST>` +
    `<ALLLEDGERENTRIES.LIST>${tag('LEDGERNAME', r.ledger)}<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>${tag('AMOUNT', -value)}</ALLLEDGERENTRIES.LIST>` +
    '</VOUCHER>'
  );
}
