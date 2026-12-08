import { DEFAULT_TALLY_MAPPING, type TallyV2Mapping } from '../config/tally-mapping.ts';
import { esc, importEnvelope } from './tally-xml.ts';

export { esc };
export const XML_DECLARATION = '<?xml version="1.0" encoding="utf-8"?>';

let isEdu = process.env.TALLY_EDU_MODE === 'true';
export function setEduMode(value: boolean) {
  isEdu = value;
}

export const tallyDate = (iso?: string) => {
  if (!iso) {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = isEdu ? '01' : String(d.getDate()).padStart(2, '0');
    return `${yyyy}${mm}${dd}`;
  }
  return isEdu ? `${iso.slice(0, 7).replaceAll('-', '')}01` : iso.replaceAll('-', '');
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const tallyDay = (iso?: string) => {
  if (!iso) {
    const d = new Date();
    const day = isEdu ? 1 : d.getDate();
    return `${day}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`;
  }
  return `${isEdu ? 1 : Number(iso.slice(8, 10))}-${MONTHS[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}`;
};
export const storedDay = (iso?: string) => {
  if (!iso) {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, '0')}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`;
  }
  return `${iso.slice(8, 10)}-${MONTHS[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}`;
};
export const round2 = (value: number) => Math.round(value * 100) / 100;
const tag = (name: string, value: string | number) => `<${name}>${esc(value)}</${name}>`;
const optional = (name: string, value: string | undefined | null) => (value?.trim() ? tag(name, value.trim()) : '');

export interface V2OrderPayload {
  voucherType?: string;
  voucherNo: string;
  tallyVoucherNo?: string;
  orderRef?: string;
  tallyGuid: string;
  date: string; // YYYY-MM-DD
  dueDate?: string;
  party: string;
  address?: string[];
  state?: string;
  pin?: string;
  gstin?: string;
  narration?: string;
  transporter?: string;
  deliveryPlace?: string;
  agent?: string;
  salesLedger?: string;
  discountLedger?: string;
  cgstLedger?: string;
  sgstLedger?: string;
  igstLedger?: string;
  discount?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  total: number;
  lines?: {
    item: string;
    qty: number;
    unit: string;
    rate: number;
    amount: number;
  }[];
  reason?: string;
}

function buildVoucherItemsXml(lines: NonNullable<V2OrderPayload['lines']>, orderReference: string, due: string, salesLedger?: string): string {
  return lines
    .map((line) => {
      const isZero = line.amount === 0;
      const rateStr = `${line.rate}/${line.unit}`;
      const qtyStr = `${line.qty} ${line.unit}`;
      const zeroTag = isZero ? '<ISZEROVALUED>Yes</ISZEROVALUED>' : '';
      const salesLedgerXml = salesLedger
        ? `<ACCOUNTINGALLOCATIONS.LIST>${tag('LEDGERNAME', salesLedger)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>${tag('AMOUNT', line.amount)}</ACCOUNTINGALLOCATIONS.LIST>`
        : '';
      return (
        `<ALLINVENTORYENTRIES.LIST>${tag('STOCKITEMNAME', line.item)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>` +
        zeroTag +
        tag('RATE', rateStr) +
        tag('AMOUNT', line.amount) +
        tag('ACTUALQTY', qtyStr) +
        tag('BILLEDQTY', qtyStr) +
        `<BATCHALLOCATIONS.LIST><BATCHNAME>&#4; Any</BATCHNAME>${zeroTag}${tag('ORDERNO', orderReference)}${due}${tag('AMOUNT', line.amount)}${tag('ACTUALQTY', qtyStr)}${tag('BILLEDQTY', qtyStr)}</BATCHALLOCATIONS.LIST>` +
        salesLedgerXml +
        '</ALLINVENTORYENTRIES.LIST>'
      );
    })
    .join('');
}

function buildIdentifyAttr(
  action: 'Create' | 'Alter',
  isStandardSalesOrder: boolean,
  matchBy: string,
  tallyGuid: string,
  date: string,
  targetVoucherNo: string,
): string {
  if (action !== 'Alter') return '';
  if (!isStandardSalesOrder && matchBy === 'GUID') return ` TAGNAME="GUID" TAGVALUE="${esc(tallyGuid)}"`;
  return ` DATE="${storedDay(date)}" TAGNAME="Voucher Number" TAGVALUE="${esc(targetVoucherNo)}"`;
}

function buildSalesOrderLedgerBlock(
  payload: V2OrderPayload,
  total: number,
  cgst: number,
  sgst: number,
  igst: number,
): string {
  const ledgerEntry = (name: string, value: number, isCredit: boolean) =>
    `<LEDGERENTRIES.LIST>${tag('LEDGERNAME', name)}<ISDEEMEDPOSITIVE>${isCredit ? 'No' : 'Yes'}</ISDEEMEDPOSITIVE>${tag('AMOUNT', isCredit ? value : -value)}</LEDGERENTRIES.LIST>`;

  const partyEntry =
    total === 0
      ? `<LEDGERENTRIES.LIST>${tag('LEDGERNAME', payload.party)}<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><ISPARTYLEDGER>Yes</ISPARTYLEDGER><ISZEROVALUED>Yes</ISZEROVALUED>${tag('AMOUNT', 0)}</LEDGERENTRIES.LIST>`
      : `<LEDGERENTRIES.LIST>${tag('LEDGERNAME', payload.party)}<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><ISPARTYLEDGER>Yes</ISPARTYLEDGER>${tag('AMOUNT', -total)}</LEDGERENTRIES.LIST>`;

  return (
    partyEntry +
    (cgst > 0 && payload.cgstLedger ? ledgerEntry(payload.cgstLedger, cgst, true) : '') +
    (sgst > 0 && payload.sgstLedger ? ledgerEntry(payload.sgstLedger, sgst, true) : '') +
    (igst > 0 && payload.igstLedger ? ledgerEntry(payload.igstLedger, igst, true) : '')
  );
}

export function buildAppSalesOrderXml(
  payload: V2OrderPayload,
  action: 'Create' | 'Alter',
  mapping: Partial<TallyV2Mapping> = {},
  company = '',
): string {
  const m = { ...DEFAULT_TALLY_MAPPING, ...mapping };
  const voucherType = payload.voucherType || m.voucherType;
  const isStandardSalesOrder = voucherType.toLowerCase() === 'sales order';
  const orderReference = isStandardSalesOrder ? (payload.orderRef || payload.voucherNo) : payload.voucherNo;
  const actionVerb = action === 'Create' ? m.createAction : m.alterAction;

  const lines = payload.lines || [];
  const goods = round2(lines.reduce((sum, line) => sum + line.amount, 0));
  const cgst = round2(payload.cgst || 0);
  const sgst = round2(payload.sgst || 0);
  const igst = round2(payload.igst || 0);
  const total = round2(goods + cgst + sgst + igst);

  const dueOn = tallyDay(payload.dueDate || payload.date);
  const due = `<ORDERDUEDATE P="${dueOn}">${dueOn}</ORDERDUEDATE>`;

  const itemsXml = buildVoucherItemsXml(lines, orderReference, due, payload.salesLedger);

  const addressLines = (payload.address || []).map((l) => l.trim()).filter(Boolean);
  const addressXml = addressLines.length ? `<ADDRESS.LIST TYPE="String">${addressLines.map((l) => tag('ADDRESS', l)).join('')}</ADDRESS.LIST>` : '';
  const buyerAddressXml = addressLines.length ? `<BASICBUYERADDRESS.LIST TYPE="String">${addressLines.map((l) => tag('BASICBUYERADDRESS', l)).join('')}</BASICBUYERADDRESS.LIST>` : '';

  let targetVoucherNo = payload.voucherNo;
  if (action === 'Create') {
    targetVoucherNo = payload.orderRef || payload.voucherNo;
  } else if (isStandardSalesOrder) {
    targetVoucherNo = payload.tallyVoucherNo || payload.orderRef || payload.voucherNo;
  }

  const identifyAttr = buildIdentifyAttr(action, isStandardSalesOrder, m.matchAlterationBy, payload.tallyGuid, payload.date, targetVoucherNo);

  // Always send VOUCHERNUMBER on Create/Alter so Tally uses the exact Order No. (when Manual / Automatic (Manual Override) is enabled).
  const voucherNumberTag = targetVoucherNo ? tag('VOUCHERNUMBER', targetVoucherNo) : '';

  const voucher =
    `<VOUCHER${identifyAttr} VCHTYPE="${esc(voucherType)}" ACTION="${esc(actionVerb)}" OBJVIEW="Invoice Voucher View">` +
    '<ALLOWZEROVALUEDENTRIES>Yes</ALLOWZEROVALUEDENTRIES>' +
    tag('GUID', payload.tallyGuid) +
    tag('REMOTEID', payload.tallyGuid) +
    tag('DATE', tallyDate(payload.date)) +
    tag('EFFECTIVEDATE', tallyDate(payload.date)) +
    tag('VOUCHERTYPENAME', voucherType) +
    voucherNumberTag +
    tag('REFERENCE', orderReference) +
    tag('PARTYLEDGERNAME', payload.party) +
    tag('PARTYNAME', payload.party) +
    tag('PARTYMAILINGNAME', payload.party) +
    tag('BASICBUYERNAME', payload.party) +
    tag('BASICBASEPARTYNAME', payload.party) +
    tag('CONSIGNEEMAILINGNAME', payload.party) +
    addressXml +
    buyerAddressXml +
    optional('STATENAME', payload.state) +
    optional('CONSIGNEESTATENAME', payload.state) +
    optional('PARTYPINCODE', payload.pin) +
    optional('CONSIGNEEPINCODE', payload.pin) +
    optional('PARTYGSTIN', payload.gstin) +
    optional('CONSIGNEEGSTIN', payload.gstin) +
    optional('PLACEOFSUPPLY', payload.state) +
    optional('GSTREGISTRATIONTYPE', payload.gstin ? 'Regular' : 'Unregistered') +
    '<COUNTRYOFRESIDENCE>India</COUNTRYOFRESIDENCE>' +
    '<CONSIGNEECOUNTRYNAME>India</CONSIGNEECOUNTRYNAME>' +
    optional(m.dispatchTags.transporter, payload.transporter) +
    optional(m.dispatchTags.deliveryPlace, payload.deliveryPlace) +
    optional(m.dispatchTags.agent, payload.agent) +
    optional('BASICAGENTNAME', payload.agent) +
    tag('NARRATION', payload.narration || '') +
    '<PERSISTEDVIEW>Invoice Voucher View</PERSISTEDVIEW><ISINVOICE>Yes</ISINVOICE>' +
    buildSalesOrderLedgerBlock(payload, total, cgst, sgst, igst) +
    itemsXml +
    '</VOUCHER>';
  return importEnvelope('Vouchers', company, [voucher]);
}

export function buildAppSalesOrderCancelXml(
  payload: V2OrderPayload,
  mapping: Partial<TallyV2Mapping> = {},
  company = '',
): string {
  const m = { ...DEFAULT_TALLY_MAPPING, ...mapping };
  const voucherType = payload.voucherType || m.voucherType;
  const isStandardSalesOrder = voucherType.toLowerCase() === 'sales order';
  const targetVoucherNo = isStandardSalesOrder
    ? payload.tallyVoucherNo || payload.orderRef || payload.voucherNo
    : payload.voucherNo;
  const identifyAttr =
    !isStandardSalesOrder && m.matchAlterationBy === 'GUID'
      ? ` TAGNAME="GUID" TAGVALUE="${esc(payload.tallyGuid)}"`
      : ` DATE="${storedDay(payload.date)}" TAGNAME="Voucher Number" TAGVALUE="${esc(targetVoucherNo)}"`;

  const voucher =
    `<VOUCHER${identifyAttr} VCHTYPE="${esc(voucherType)}" ACTION="${esc(m.cancelAction)}" OBJVIEW="Invoice Voucher View">` +
    tag('GUID', payload.tallyGuid) +
    tag('REMOTEID', payload.tallyGuid) +
    tag('DATE', tallyDate(payload.date)) +
    tag('VOUCHERTYPENAME', voucherType) +
    tag('VOUCHERNUMBER', targetVoucherNo) +
    tag('PARTYLEDGERNAME', payload.party) +
    tag('NARRATION', payload.reason || payload.narration || 'Order cancelled') +
    (m.useIsCancelledTag ? '<ISCANCELLED>Yes</ISCANCELLED>' : '') +
    '</VOUCHER>';
  return importEnvelope('Vouchers', company, [voucher]);
}
