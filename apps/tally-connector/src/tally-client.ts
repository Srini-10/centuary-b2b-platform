import type {
  TallyCompanyReport,
  TallyDeliveryNoteLine,
  TallyDeliveryNotePiece,
  TallyDeliveryNoteVoucher,
  TallyInvoiceVoucher,
  TallyLedger,
  TallyReceiptVoucher,
  TallySalesOrderVoucher,
  TallyStockCategory,
  TallyStockGroup,
  TallyStockItem,
  TallyStockMaster,
} from '@cz/contracts';
import type { ConnectorConfig } from './config.js';
import { stockMastersEnvelope } from './item-labels.ts';
import { itemPrices } from './item-prices.ts';
import { esc, importEnvelope } from './tally-xml.ts';
import { all, child, find, parseXml, text, type XmlNode } from './xml.ts';

export type VoucherKind = 'sales' | 'receipt' | 'sales_order' | 'delivery_note';

// Masters are read with their identity: the GUID never changes, the AlterID grows with each edit.
const MASTER_FETCH = 'NAME, GUID, MASTERID, ALTERID, PARENT';
const STOCK_GROUP_FETCH = `${MASTER_FETCH}, GSTDETAILS.*`;
// Where a book keeps a party's Delivery Place and Transport Name differs: some hold them beside the address in Mailing Details,
// others as user-defined fields on the ledger itself, so every known spelling is asked for in both places. Tally ignores a name
// it doesn't hold, and the tags the ledger didn't fill are simply absent from the answer.
const deliveryPlaceTags = [
  'UDF:LEDDELIVERYPLACE',
  'DELIVERYPLACE',
  'DELIVERY_PLACE',
  'DELIVERYLOCATION',
  'DELIVERY_LOCATION',
  'DELIVERY',
  'BASICFINALDESTINATION',
  'LEDELIVERYPLACE',
  'LEDGERDELIVERYPLACE',
  'UDF:DELIVERYPLACE',
  'UDF:DELIVERY_PLACE',
  'UDF:DELIVERYLOCATION',
  'UDF:DELIVERYLOCATION1',
  'UDF:DELIVERY',
];
const transportNameTags = [
  'UDF:LEDTRANSPORT',
  'TRANSPORTNAME',
  'TRANSPORT_NAME',
  'TRANSPORTERNAME',
  'TRANSPORTER_NAME',
  'TRANSPORTER',
  'TRANSPORT',
  'SHIPPEDBY',
  'BASICSHIPPEDBY',
  'LEDTRANSPORTNAME',
  'LEDGERTRANSPORTNAME',
  'LEDGERTRANSPORTERNAME',
  'UDF:TRANSPORTNAME',
  'UDF:TRANSPORT_NAME',
  'UDF:TRANSPORTERNAME',
  'UDF:TRANSPORTER_NAME',
  'UDF:TRANSPORT',
  'UDF:TRANSPORTER',
  'UDF:SHIPPEDBY',
];
// Dated lists come back only with their fields asked for (`.*`); a bare list name returns it empty. The party's delivery place
// and transport name, when the books keep them, come back inside Mailing Details with everything else it holds.
export const LEDGER_FETCH = `${MASTER_FETCH}, MAILINGNAME, ADDRESS, LEDSTATENAME, STATENAME, PINCODE, PARTYGSTIN, LEDGERCONTACT, LEDGERMOBILE, LEDGERPHONE, EMAIL, LEDMAILINGDETAILS.*, LEDGSTREGDETAILS.*, ${[
  ...new Set([...deliveryPlaceTags, ...transportNameTags]),
].join(', ')}`;
// The names an item's Sort No., Dimension and Re-order Level are known by, used when the platform hasn't named any: what a
// Tally calls them differs between builds and TDL customisations, and the platform sends the current list on every check-in.
export const DEFAULT_ITEM_FIELDS = [
  'SORTNO',
  'SORTNUMBER',
  'SORT_NO',
  'SORTNO1',
  'UDF:SORTNO',
  'DIMENSION',
  'DIMENSIONS',
  'DIMENSION1',
  'WIDTH',
  'UDF:DIMENSION',
  'REORDERLEVEL',
  'REORDERQTY',
  'REORDER_LEVEL',
  'UDF:REORDERLEVEL',
  'REORDERBASE.*',
  'REORDERBASE.LIST',
  'REORDERLEVEL.LIST.*',
  'REORDERLEVEL.LIST',
  'OPENINGRATE',
  'OPENINGBALANCE',
  'OPENINGVALUE',
  'BASICRATEOFSALE',
];
// Everything else an item is read for; Tally ignores a name it doesn't hold, so the whole vocabulary is asked for at once.
// The two rate lists are asked for here too, but a collection read of an item often leaves them out; the masters export
// (item-prices) is what the platform relies on for the rates.
const STOCK_BASE_FETCH = `${MASTER_FETCH}, LANGUAGENAME, PARTNO, MAILINGNAME, CATEGORY, BASEUNITS, CLOSINGBALANCE, OPENINGBALANCE, OPENINGRATE, OPENINGVALUE, BASICRATEOFSALE, ISBATCHWISEON, GSTDETAILS.*, HSNDETAILS.*, DESCRIPTION, STANDARDPRICELIST.LIST, FULLPRICELIST.LIST, REORDERBASE.*, REORDERLEVEL.LIST.*`;
const stockFetch = (fields: readonly string[]) =>
  [STOCK_BASE_FETCH, ...new Set([...DEFAULT_ITEM_FIELDS, ...fields])].join(', ');
// A company's MAILINGNAME is its currency's name; the mailing name printed on its books is BASICCOMPANYFORMALNAME.
const COMPANY_FETCH =
  'NAME, GUID, BASICCOMPANYFORMALNAME, ADDRESS.*, STATENAME, PINCODE, GSTREGISTRATIONNUMBER, COMPANYGSTIN, GSTREGDETAILS.*, BOOKSFROM, EMAIL, CORPORATEIDENTITYNO, CIN, MSMEDETAILS.*, UDYAMREGNUMBER, UDYAMNO, MSMEREGNUMBER';

export type MasterType = 'Ledger' | 'StockGroup' | 'StockCategory' | 'StockItem' | 'Unit';
const FETCH_FOR: Record<MasterType, string> = {
  Ledger: LEDGER_FETCH,
  StockGroup: STOCK_GROUP_FETCH,
  StockCategory: MASTER_FETCH,
  StockItem: stockFetch([]),
  Unit: 'NAME',
};

export interface ImportResult {
  created: number;
  altered: number;
  deleted: number;
  cancelled: number;
  errors: number;
  lastVchId: number;
  // Vouchers Tally set aside instead of saving, such as a Sales Order line without a due date.
  exceptions: number;
  lineErrors: string[];
}
const tallyDate = (date: Date) => date.toISOString().slice(0, 10).replaceAll('-', '');
// Voucher reads name their dates, or Tally limits them to the period its screen happens to show.
const period = (from: Date, to: Date) =>
  `<SVFROMDATE>${tallyDate(from)}</SVFROMDATE><SVTODATE>${tallyDate(to)}</SVTODATE>`;
// A year ahead keeps post-dated vouchers in.
const HORIZON = 366 * 86_400_000;

// A company's history spans years, and one answer holding all of it is more than Tally or the platform can carry, so a read asks for one slice of dates at a time.
export function periodSlices(since: string, now = Date.now()): { from: string; to: Date }[] {
  const until = new Date(now + HORIZON);
  const start = new Date(`${since}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return [{ from: since, to: until }];
  const slices: { from: string; to: Date }[] = [];
  for (let cursor = start; cursor < until;) {
    const next = new Date(Date.UTC(cursor.getUTCFullYear() + 1, cursor.getUTCMonth(), cursor.getUTCDate()));
    // Tally's period is inclusive at both ends, so a slice stops the day before the next begins; no voucher is read twice.
    slices.push({
      from: cursor.toISOString().slice(0, 10),
      to: next > until ? until : new Date(next.getTime() - 86_400_000),
    });
    cursor = next;
  }
  return slices.length ? slices : [{ from: since, to: until }];
}

const OF_KIND: Record<VoucherKind, string> = {
  sales: '$$IsSales:$VoucherTypeName',
  receipt: '$$IsReceipt:$VoucherTypeName',
  sales_order: '$$IsSalesOrder:$VoucherTypeName',
  delivery_note: '($$IsDelNote:$VoucherTypeName OR $VoucherTypeName = "Delivery Note" OR $VoucherTypeName = "Packing Slip")',
};

const VOUCHER_FETCH = [
  '*',
  'INVOICEORDERLIST.*',
  'INVOICEDELNOTES.*',
  'EWAYBILLDETAILS.*',
  'ALLINVENTORYENTRIES.*',
  'ALLINVENTORYENTRIES.BATCHALLOCATIONS.*',
  'ALLINVENTORYENTRIES.RATEDETAILS.*',
  'ALLINVENTORYENTRIES.ADSVCHMTS.*',
  'INVENTORYENTRIES.*',
  'INVENTORYENTRIES.BATCHALLOCATIONS.*',
  'INVENTORYENTRIES.RATEDETAILS.*',
  'INVENTORYENTRIES.ADSVCHMTS.*',
  'REMARKS',
  'UDF:ADSVCHBALE',
  'UDF:ADSVCHPACK',
  'UDF:ADSVCHNARR',
  'UDF:ADSVCHREM',
  'UDF:ADSVCHREMARK',
  'UDF:ADSVCHREMARKS',
  'UDF:REMARKS',
  'UDF:CENTURYREMARKS',
  'UDF:BALENO',
  'UDF:TYPEOFPACKING',
  'UDF:NETTWT',
  'UDF:GROSSWT',
  'UDF:ORDERNO',
  'UDF:ORDNO',
  'UDF:CONTRACTNO',
  'UDF:BUYERORDERNO',
  'UDF:PURCHASEORDERNO',
].join(', ');

function envelope(type: 'Collection' | 'Data', id: string, company: string, variables = '', tdl = '') {
  const current = company ? `<SVCURRENTCOMPANY>${esc(company)}</SVCURRENTCOMPANY>` : '';
  const message = tdl ? `<TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL>` : '';
  // The UDF namespace is what lets a fetch name a user-defined field, which is where some books keep the delivery place and
  // transport name; Tally ignores the declaration when no such field is asked for.
  return `<?xml version="1.0" encoding="utf-8"?><ENVELOPE xmlns:UDF="TallyUDF"><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>${type}</TYPE><ID>${id}</ID></HEADER><BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>${current}${variables}</STATICVARIABLES>${message}</DESC></BODY></ENVELOPE>`;
}

export type ReadinessResult =
  | { ready: true; company: string }
  | { ready: false; reason: 'timeout' | 'unreachable' | 'wrong_company' | 'no_company' | 'error'; message: string };

// TallyPrime's XML server: every request is a POST of an envelope, answered on the same port. One client speaks for one company.
export class TallyClient {
  readonly url: string;
  readonly company: string;

  constructor(url: string, company = '') {
    this.url = url;
    this.company = company;
  }

  // With its server on, TallyPrime answers a plain request on the port.
  async reachable(timeoutMs = 5000) {
    try {
      return (await fetch(this.url, { signal: AbortSignal.timeout(timeoutMs) })).ok;
    } catch {
      return false;
    }
  }

  // Readiness check before every batch: sends tiny XML request, requires reply within 10s,
  // confirms expected company is loaded, rejects error replies.
  async checkReadiness(expectedCompany: string, timeoutMs = 10_000): Promise<ReadinessResult> {
    try {
      const tinyTdl = '<COLLECTION NAME="CzPing"><TYPE>Company</TYPE><FETCH>NAME</FETCH></COLLECTION>';
      const requestXml = envelope('Collection', 'CzPing', '', '', tinyTdl);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      let resText = '';
      try {
        const response = await fetch(this.url, {
          method: 'POST',
          headers: { 'content-type': 'text/xml; charset=utf-8' },
          body: requestXml,
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (!response.ok) {
          return { ready: false, reason: 'error', message: `Tally HTTP ${response.status}` };
        }
        resText = await response.text();
      } catch (err: unknown) {
        clearTimeout(timeout);
        const message = err instanceof Error ? err.message : String(err);
        const name = err instanceof Error ? err.name : '';
        if (name === 'AbortError' || message.includes('aborted') || message.includes('timeout')) {
          return { ready: false, reason: 'timeout', message: `Tally timed out after ${timeoutMs}ms` };
        }
        return { ready: false, reason: 'unreachable', message: message || 'Cannot reach Tally' };
      }

      if (resText.includes('<LINEERROR>')) {
        const err = /<LINEERROR>([\s\S]*?)<\/LINEERROR>/i.exec(resText)?.[1]?.trim() || 'Tally error';
        return { ready: false, reason: 'error', message: err };
      }

      const root = parseXml(resText);
      const companies = find(root, 'COMPANY')
        .map((c) => cut(nameOf(c), 200))
        .filter(Boolean);

      if (companies.length === 0) {
        return { ready: false, reason: 'no_company', message: 'No company is currently open in Tally.' };
      }

      const loaded = companies.find((c) => c.toLowerCase() === expectedCompany.toLowerCase());
      if (!loaded) {
        return {
          ready: false,
          reason: 'wrong_company',
          message: `Expected company "${expectedCompany}" is not loaded. Open companies: ${companies.join(', ')}`,
        };
      }

      return { ready: true, company: loaded };
    } catch (err: unknown) {
      return { ready: false, reason: 'error', message: (err instanceof Error ? err.message : String(err)) || 'Unknown readiness check error' };
    }
  }

  // Checks if a specific Voucher Type exists in Tally (e.g. "App Sales Order").
  async hasVoucherType(name: string): Promise<boolean> {
    const info = await this.voucherTypeNumbering(name);
    return info.exists;
  }

  // Reads a Voucher Type's numbering method from Tally so we can detect strict Automatic numbering early.
  async voucherTypeNumbering(name: string): Promise<{ exists: boolean; numberingMethod?: string }> {
    const tdl = `<COLLECTION NAME="CzVchTypeCheck"><TYPE>VoucherType</TYPE><FETCH>NAME, NUMBERINGMETHOD</FETCH><FILTERS>CzVchTypeName</FILTERS></COLLECTION><SYSTEM TYPE="Formulae" NAME="CzVchTypeName">$Name = "${esc(name)}"</SYSTEM>`;
    const xml = await this.post(envelope('Collection', 'CzVchTypeCheck', this.company, '', tdl));
    const match = find(parseXml(xml), 'VOUCHERTYPE').find((node) => nameOf(node).toLowerCase() === name.toLowerCase());
    if (!match) return { exists: false };
    return { exists: true, numberingMethod: text(match, 'NUMBERINGMETHOD') || undefined };
  }

  // Detects if Tally is running unlicensed in Educational mode, which restricts dates to 1st, 2nd, or 31st of month.
  async isEducationalMode(): Promise<boolean> {
    try {
      const tdl =
        '<COLLECTION NAME="CzEdu"><TYPE>Company</TYPE><COMPUTE>IsEdu : $$LicenseInfo:IsEducationalMode</COMPUTE></COLLECTION>';
      const xml = await this.post(envelope('Collection', 'CzEdu', '', '', tdl));
      const root = parseXml(xml);
      const isEduVal = find(root, 'ISEDU')[0]?.text.trim();
      return isEduVal?.toLowerCase() === 'yes';
    } catch {
      return false;
    }
  }

  private async send(xml: string) {
    const response = await fetch(this.url, {
      method: 'POST',
      headers: { 'content-type': 'text/xml; charset=utf-8' },
      body: xml,
      signal: AbortSignal.timeout(180_000),
    });
    if (!response.ok) throw new Error(`Tally answered ${response.status} at ${this.url}`);
    return response.text();
  }

  async post(xml: string) {
    const body = await this.send(xml);
    // A request Tally could not run comes back as a 200 with its reason inside.
    const failure = /<LINEERROR>([\s\S]*?)<\/LINEERROR>/i.exec(body)?.[1];
    if (failure) throw new Error(`Tally: ${failure.trim()}`);
    return body;
  }

  // An import answers with counts; what Tally refused comes back as LINEERROR lines.
  async import(report: 'All Masters' | 'Vouchers', messages: string[]): Promise<ImportResult> {
    const root = parseXml(await this.send(importEnvelope(report, this.company, messages)));
    const count = (name: string) => Number(find(root, name)[0]?.text.trim()) || 0;
    const lineErrors = find(root, 'LINEERROR')
      .map((node) => node.text.trim())
      .filter(Boolean);
    return {
      created: count('CREATED'),
      altered: count('ALTERED'),
      deleted: count('DELETED'),
      cancelled: count('CANCELLED'),
      errors: count('ERRORS'),
      exceptions: count('EXCEPTIONS'),
      lastVchId: count('LASTVCHID'),
      lineErrors,
    };
  }

  private async querySingleVoucher(filterExpr: string, fallbackVoucherNo: string) {
    const tdl =
      `<COLLECTION NAME="CzSingleVoucher"><TYPE>Voucher</TYPE>` +
      `<FETCH>VOUCHERNUMBER, VOUCHERTYPENAME, GUID, REMOTEID, ALTERID, AMOUNT, ISCANCELLED</FETCH>` +
      `<FILTERS>CzVchFilter</FILTERS></COLLECTION>` +
      `<SYSTEM TYPE="Formulae" NAME="CzVchFilter">` +
      filterExpr +
      `</SYSTEM>`;
    const resXml = await this.post(envelope('Collection', 'CzSingleVoucher', this.company, '', tdl));
    const root = parseXml(resXml);
    const vch = find(root, 'VOUCHER').find((v) => v.children.length > 0);
    if (!vch) return { found: false as const };
    const number = text(vch, 'VOUCHERNUMBER') || fallbackVoucherNo;
    const guid = text(vch, 'GUID') || text(vch, 'REMOTEID') || '';
    const remoteId = text(vch, 'REMOTEID') || undefined;
    const alterId = Number(text(vch, 'ALTERID')) || undefined;
    const amt = Number(text(vch, 'AMOUNT')) || undefined;
    const isCancelled = text(vch, 'ISCANCELLED') === 'Yes';
    return { found: true as const, voucherNo: number, guid, remoteId, alterId, amount: amt, isCancelled };
  }

  // Targeted single-voucher lookup by GUID / RemoteID or number + voucher type (never fetches the whole register)
  async lookupVoucher(
    voucherType: string,
    voucherNo: string,
    lookupGuid?: string,
    orderRef?: string,
  ): Promise<{ found: boolean; voucherNo?: string; guid?: string; remoteId?: string; alterId?: number; amount?: number; isCancelled?: boolean }> {
    const typeFilter = /sales order/i.test(voucherType)
      ? `($$ExactMatch:$VoucherTypeName:"${esc(voucherType)}" or $$IsSalesOrder:$VoucherTypeName)`
      : `$$ExactMatch:$VoucherTypeName:"${esc(voucherType)}"`;
    if (lookupGuid) {
      const byGuid = await this.querySingleVoucher(
        `($$ExactMatch:$GUID:"${esc(lookupGuid)}" or $$ExactMatch:$RemoteID:"${esc(lookupGuid)}")`,
        voucherNo,
      );
      if (byGuid.found) return byGuid;
    }
    if (voucherNo) {
      const byNo = await this.querySingleVoucher(
        `$$ExactMatch:$VoucherNumber:"${esc(voucherNo)}" and ${typeFilter}`,
        voucherNo,
      );
      if (byNo.found) return byNo;
    }
    if (orderRef) {
      return this.querySingleVoucher(
        `($$ExactMatch:$BasicOrderRef:"${esc(orderRef)}" or $$ExactMatch:$Reference:"${esc(orderRef)}") and ${typeFilter}`,
        voucherNo,
      );
    }
    return { found: false };
  }

  // Import raw XML string directly into Tally Prime (for V2 outbox voucher push)
  async importXml(xml: string): Promise<{
    created: number;
    altered: number;
    deleted: number;
    combined: number;
    ignored: number;
    cancelled: number;
    exceptions: number;
    errorCount: number;
    errors: string[];
    alterId?: number;
  }> {
    const payload = xml.startsWith('<?xml') ? xml : `<?xml version="1.0" encoding="utf-8"?>${xml}`;
    const responseText = await this.send(payload);
    const root = parseXml(responseText);
    const count = (name: string) => Number(find(root, name)[0]?.text.trim()) || 0;
    const errors = find(root, 'LINEERROR')
      .map((node) => node.text.trim())
      .filter(Boolean);
    const lastVchId = count('LASTVCHID');
    const alterId = count('ALTERID') || lastVchId || undefined;
    return {
      created: count('CREATED'),
      altered: count('ALTERED'),
      deleted: count('DELETED'),
      combined: count('COMBINED'),
      ignored: count('IGNORED'),
      cancelled: count('CANCELLED'),
      exceptions: count('EXCEPTIONS'),
      errorCount: count('ERRORS'),
      errors,
      alterId,
    };
  }

  // Every company loaded in TallyPrime, with the details its letterhead can start from.
  async taxUnitForCompany(companyName: string): Promise<{ gstin: string; address: string[] }> {
    if (!companyName.trim()) return { gstin: '', address: [] };
    const tdl =
      '<COLLECTION NAME="CzTaxUnits"><TYPE>TaxUnit</TYPE>' +
      '<FETCH>NAME, GSTIN, GSTREGISTRATIONNUMBER, GSTREGNUMBER, PARTYGSTIN, ADDRESS.*</FETCH>' +
      '<NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>';
    const xml = await this.post(envelope('Collection', 'CzTaxUnits', companyName, '', tdl));
    const units = find(parseXml(xml), 'TAXUNIT');
    for (const u of units) {
      const gstin = cut(firstDeepTagText([u], ['GSTIN', 'GSTREGISTRATIONNUMBER', 'GSTREGNUMBER', 'PARTYGSTIN']), 20);
      const address = lines(u, 'ADDRESS.LIST', 'ADDRESS')
        .slice(0, 10)
        .map((line) => cut(line, 200));
      if (gstin || address.length) return { gstin, address };
    }
    return { gstin: '', address: [] };
  }

  async defaultSalesBankForCompany(companyName: string): Promise<string> {
    if (!companyName.trim()) return '';
    const tdl =
      '<COLLECTION NAME="CzSalesVchTypes"><TYPE>VoucherType</TYPE>' +
      '<FETCH>NAME, PARENT, DEFAULTBANK, BANKLEDGER, PRINTBANKNAME</FETCH>' +
      '<NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>';
    const xml = await this.post(envelope('Collection', 'CzSalesVchTypes', companyName, '', tdl));
    const types = find(parseXml(xml), 'VOUCHERTYPE');
    const salesType =
      types.find((t) => /^(sales|proforma)$/i.test(nameOf(t).trim())) ??
      types.find((t) => /sales/i.test(text(t, 'PARENT')));
    return salesType ? firstDeepTagText([salesType], ['DEFAULTBANK', 'BANKLEDGER', 'PRINTBANKNAME']) : '';
  }

  async bankDetailsForCompany(companyName: string): Promise<{ name: string; account: string; branchIfsc: string } | undefined> {
    if (!companyName.trim()) return undefined;
    const preferredBank = await this.defaultSalesBankForCompany(companyName).catch(() => '');
    const tdl =
      '<COLLECTION NAME="CzCompanyBanks"><TYPE>Ledger</TYPE>' +
      '<FETCH>NAME, PARENT, BANKINGCONFIGBANK, BANKNAME, BANKACCOUNTNUMBER, ACCOUNTNUMBER, ACCOUNTNO, BANKACCNO, ACNUMBER, IFSCCODE, IFSCODE, BANKBRANCHNAME, BRANCHNAME, BANKDETAILS.*, PAYMENTDETAILS.*</FETCH>' +
      '<NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>';
    const xml = await this.post(envelope('Collection', 'CzCompanyBanks', companyName, '', tdl));
    const ledgers = find(parseXml(xml), 'LEDGER');
    const parsed: { ledgerName: string; name: string; account: string; branchIfsc: string }[] = [];
    for (const l of ledgers) {
      const parent = text(l, 'PARENT');
      const account = firstDeepTagText([l], ['BANKACCOUNTNUMBER', 'ACCOUNTNUMBER', 'ACCOUNTNO', 'BANKACCNO', 'ACNUMBER', 'ACNO']);
      const bankName = firstDeepTagText([l], ['BANKINGCONFIGBANK', 'BANKNAME']) || nameOf(l);
      const branch = firstDeepTagText([l], ['BANKBRANCHNAME', 'BRANCHNAME', 'BRANCH']);
      const ifsc = firstDeepTagText([l], ['IFSCODE', 'IFSCCODE']);
      const branchIfsc = [branch, ifsc].filter(Boolean).join(' & ');
      if (account || (ifsc && (branch || /bank/i.test(parent)))) {
        parsed.push({
          ledgerName: nameOf(l),
          name: cut(bankName, 120),
          account: cut(account, 60),
          branchIfsc: cut(branchIfsc, 160),
        });
      }
    }
    const norm = (s: string) => s.trim().toLowerCase();
    const chosen =
      (preferredBank
        ? parsed.find((b) => norm(b.ledgerName) === norm(preferredBank) || norm(b.name) === norm(preferredBank))
        : undefined) ??
      parsed.find((b) => Boolean(b.account)) ??
      parsed[0];
    return chosen ? { name: chosen.name, account: chosen.account, branchIfsc: chosen.branchIfsc } : undefined;
  }

  async companiesDetailed(): Promise<TallyCompanyReport[]> {
    const tdl =
      `<COLLECTION NAME="CzCompanies"><TYPE>Company</TYPE><FETCH>${COMPANY_FETCH}</FETCH>` +
      '<COMPUTE>CzAddress:$$FullList:Address:$Address</COMPUTE>' +
      '<COMPUTE>CzGstin:$GSTRegistrationNumber</COMPUTE>' +
      '<COMPUTE>CzGstin2:$$GetCompanyGSTIN</COMPUTE>' +
      '<COMPUTE>CzUdyam:$UdyamRegNumber</COMPUTE>' +
      '<COMPUTE>CzMsmeReg:$MSMERegNumber</COMPUTE>' +
      '<COMPUTE>CzMsmeType:$EnterpriseType</COMPUTE>' +
      '<NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>';
    const parsed = find(parseXml(await this.post(envelope('Collection', 'CzCompanies', '', '', tdl))), 'COMPANY')
      .map(toCompany)
      .filter((company) => company.name);
    for (const company of parsed) {
      try {
        if (!company.gstin || !company.address.length) {
          const tu = await this.taxUnitForCompany(company.name);
          if (!company.gstin && tu.gstin) company.gstin = tu.gstin;
          if (!company.address.length && tu.address.length) company.address = tu.address;
        }
      } catch {
        // TaxUnit lookup is best-effort for TallyPrime 3+/4+/5+ multi-GSTIN companies.
      }
      try {
        const bank = await this.bankDetailsForCompany(company.name);
        if (bank) company.bank = bank;
      } catch {
        // Bank ledger lookup is best-effort; company check-in must never fail when bank details are unavailable.
      }
    }
    return parsed;
  }

  async companies() {
    return (await this.companiesDetailed()).map((company) => company.name);
  }

  private books?: Promise<string>;

  // The first day of this company's books (YYYYMMDD), which dates the address and GST details written to its parties.
  booksFrom() {
    this.books ??= this.post(
      envelope(
        'Collection',
        'CzBooks',
        '',
        '',
        `<COLLECTION NAME="CzBooks"><TYPE>Company</TYPE><FETCH>NAME, BOOKSFROM</FETCH></COLLECTION>`,
      ),
    ).then((xml) =>
      text(
        find(parseXml(xml), 'COMPANY').find((company) => nameOf(company) === this.company),
        'BOOKSFROM',
      ),
    );
    return this.books;
  }

  private collection(id: string, type: string, fetch: string, filter = '', variables = '') {
    const filters = filter ? '<FILTERS>CzOnly</FILTERS>' : '';
    const formula = filter ? `<SYSTEM TYPE="Formulae" NAME="CzOnly">${filter}</SYSTEM>` : '';
    return this.post(
      envelope(
        'Collection',
        id,
        this.company,
        variables,
        `<COLLECTION NAME="${id}"><TYPE>${type}</TYPE><FETCH>${fetch}</FETCH>${filters}</COLLECTION>${formula}`,
      ),
    );
  }

  // Party ledgers anywhere under Sundry Debtors and Sundry Creditors, changed since the last read.
  // Uses "List of Accounts" (Data report) instead of Collection because the Collection API does not
  // return UDF fields (e.g. UDF:LEDTRANSPORT, UDF:LEDDELIVERYPLACE) even with NATIVEMETHOD:*.
  async ledgers(afterAlterId: number) {
    const xml = await this.post(
      envelope(
        'Data',
        'List of Accounts',
        this.company,
        '<SVACCOUNTTYPE>Ledgers</SVACCOUNTTYPE>',
      ),
    );
    const allLedgers = masters(xml, 'LEDGER').filter((node) => (Number(text(node, 'ALTERID')) || 0) > afterAlterId);
    if (!allLedgers.length) return [];

    // Resolve the exact set of party GUIDs under Sundry Debtors / Sundry Creditors (including nested sub-groups
    // like Jinesh Jain, D.D, Grey Suppliers, Job Worker) using Tally's own $$IsLedOfGrp evaluation.
    const partyXml = await this.collection(
      'CzPartyGuids',
      'Ledger',
      'GUID',
      `$$IsLedOfGrp:$Name:$$GroupSundryDebtors OR $$IsLedOfGrp:$Name:$$GroupSundryCreditors`,
    );
    const partyGuids = new Set(masters(partyXml, 'LEDGER').map((n) => text(n, 'GUID')).filter(Boolean));
    return allLedgers.filter((node) => {
      const guid = text(node, 'GUID');
      return partyGuids.has(guid) || /Sundry Debtors|Sundry Creditors/i.test(text(node, 'PARENT'));
    });
  }

  async stockGroups(afterAlterId: number) {
    return masters(
      await this.collection('CzGroups', 'StockGroup', STOCK_GROUP_FETCH, `$AlterID &gt; ${afterAlterId}`),
      'STOCKGROUP',
    );
  }

  // Every stock item: changed ones update the catalogue, and all of them carry today's closing stock.
  async stockItems(fields: readonly string[] = []) {
    return masters(await this.stockXml(fields), 'STOCKITEM');
  }

  // One master by its GUID, or by name while the platform doesn't know its GUID yet.
  async master(type: MasterType, by: { guid?: string | null; name?: string }) {
    const filter = by.guid ? `$GUID = "${esc(by.guid)}"` : `$Name = "${esc(by.name ?? '')}"`;
    return masters(await this.collection('CzMaster', type, FETCH_FOR[type], filter), type.toUpperCase())[0];
  }

  async agentGroups(): Promise<string[]> {
    const xml = await this.collection('CzAgentGroups', 'Group', 'Name, Parent');
    return masters(xml, 'GROUP')
      .filter((n) => /\bagent/i.test(text(n, 'PARENT')))
      .map((n) => text(n, 'NAME'))
      .filter(Boolean);
  }

  // The names the office picks from: sales ledgers, bank and cash ledgers, and stock categories.
  async names(id: string, type: string, filter: string) {
    return masters(await this.collection(id, type, 'NAME', filter), type.toUpperCase())
      .map((node) => nameOf(node))
      .filter(Boolean);
  }

  salesLedgers() {
    return this.names('CzSalesLedgers', 'Ledger', '$$IsLedOfGrp:$Name:$$GroupSalesAccounts');
  }

  bankLedgers() {
    return this.names(
      'CzBankLedgers',
      'Ledger',
      '$$IsBelongsTo:$$GroupBankAccounts OR $$IsBelongsTo:$$GroupCash',
    );
  }

  // Unit symbols and aliases (lowercased) so ensureUnit skips units Tally already has under another case or alias.
  async unitNames(): Promise<Set<string>> {
    const nodes = masters(await this.collection('CzUnits', 'Unit', 'NAME, LANGUAGENAME.LIST, ORIGINALNAME'), 'UNIT');
    const names = new Set<string>();
    for (const node of nodes) {
      for (const n of [nameOf(node), ...find(node, 'NAME').map((x) => x.text.trim())]) {
        if (n) names.add(n.toLowerCase());
      }
    }
    return names;
  }

  async godowns(): Promise<string[]> {
    const xml = await this.post(
      envelope('Collection', 'CzGodowns', this.company, '', '<COLLECTION NAME="CzGodowns"><TYPE>Godown</TYPE><FETCH>NAME</FETCH></COLLECTION>'),
    );
    return masters(xml, 'GODOWN')
      .map((node) => nameOf(node))
      .filter(Boolean);
  }

  // Tally's categories are masters of their own: read by AlterID, so a rename or a deletion reaches the platform instead of being a name list.
  async stockCategories(afterAlterId: number) {
    return masters(
      await this.collection('CzStockCategories', 'StockCategory', MASTER_FETCH, `$AlterID &gt; ${afterAlterId}`),
      'STOCKCATEGORY',
    );
  }

  // A Receipt already posted for this payment (its narration carries the payment's reference), so a lost answer never posts it twice.
  async receiptFor(ref: string, date: string, amountPaid: number) {
    // Tally Educational Mode coerces dates (e.g. 3rd -> 1st of month), so cover from the 1st of the payment's month.
    const dayMinus1 = new Date(`${date}T00:00:00Z`).getTime() - 86_400_000;
    const monthStart = new Date(`${date.slice(0, 7)}-01T00:00:00Z`).getTime();
    const from = new Date(Math.min(dayMinus1, monthStart));
    const found = (await this.vouchers('receipt', 0, from.toISOString().slice(0, 10))).filter(
      (v) => v.children.length > 0,
    );
    return found.find((v) => text(v, 'NARRATION').includes(ref) && Math.abs(receiptTotal(v) - amountPaid) < 0.01);
  }

  // A Sales Order by the ORD number it carries for this party, so a write whose answer was lost is never made twice and
  // a number another party's Sales Order already carries is never taken for this one.
  async salesOrder(ref: string, date: string, party = '') {
    const d = date && !Number.isNaN(Date.parse(date)) ? new Date(`${date}T00:00:00Z`) : new Date();
    const from = new Date(Math.min(d.getTime() - 86_400_000, Date.now() - 365 * 86_400_000));
    const xml = await this.collection(
      'CzSalesOrder',
      'Voucher',
      'GUID, MASTERID, ALTERID, VOUCHERNUMBER, DATE, REFERENCE, BASICORDERREF, PARTYLEDGERNAME',
      `$$IsSalesOrder:$VoucherTypeName AND ($Reference = "${esc(ref)}" OR $BasicOrderRef = "${esc(ref)}" OR $VoucherNumber = "${esc(ref)}")`,
      period(from, new Date(Date.now() + 366 * 86_400_000)),
    );
    const found = find(parseXml(xml), 'VOUCHER').filter((v) => v.children.length > 0);
    return (party.trim() ? found.filter((v) => sameParty(text(v, 'PARTYLEDGERNAME'), party)) : found)[0];
  }

  // A linked Sales Order by Tally's GUID, which survives an edit to its order reference.
  async salesOrderByGuid(guid: string) {
    const xml = await this.collection(
      'CzSalesOrder',
      'Voucher',
      'GUID, MASTERID, ALTERID, VOUCHERNUMBER, DATE, REFERENCE, BASICORDERREF',
      `$$IsSalesOrder:$VoucherTypeName AND $GUID = "${esc(guid)}"`,
      period(new Date(Date.now() - 365 * 86_400_000), new Date(Date.now() + 366 * 86_400_000)),
    );
    return find(parseXml(xml), 'VOUCHER').find((v) => v.children.length > 0);
  }

  async deliveryNote(ref: string, date: string, party = '') {
    const d = date && !Number.isNaN(Date.parse(date)) ? new Date(`${date}T00:00:00Z`) : new Date();
    const from = new Date(Math.min(d.getTime() - 86_400_000, Date.now() - 365 * 86_400_000));
    const xml = await this.collection(
      'CzDeliveryNote',
      'Voucher',
      'GUID, MASTERID, ALTERID, VOUCHERNUMBER, DATE, REFERENCE, BASICORDERREF, PARTYLEDGERNAME',
      `$$IsDelNote:$VoucherTypeName AND ($Reference = "${esc(ref)}" OR $VoucherNumber = "${esc(ref)}")`,
      period(from, new Date(Date.now() + 366 * 86_400_000)),
    );
    const found = find(parseXml(xml), 'VOUCHER').filter((v) => v.children.length > 0);
    return (party.trim() ? found.filter((v) => sameParty(text(v, 'PARTYLEDGERNAME'), party)) : found)[0];
  }

  async deliveryNoteByGuid(guid: string) {
    const xml = await this.collection(
      'CzDeliveryNote',
      'Voucher',
      'GUID, MASTERID, ALTERID, VOUCHERNUMBER, DATE, REFERENCE, BASICORDERREF',
      `$$IsDelNote:$VoucherTypeName AND $GUID = "${esc(guid)}"`,
      period(new Date(Date.now() - 365 * 86_400_000), new Date(Date.now() + 366 * 86_400_000)),
    );
    return find(parseXml(xml), 'VOUCHER').find((v) => v.children.length > 0);
  }

  // Vouchers of one kind dated between the two dates and changed since the last run: Tally's AlterID grows with every change, so edits come again too.
  vouchersXml(kind: VoucherKind, afterAlterId: number, from: string, to: Date) {
    const ofKind = OF_KIND[kind];
    const tdl =
      `<COLLECTION NAME="CzVouchers"><TYPE>Voucher</TYPE><FETCH>${VOUCHER_FETCH}</FETCH><NATIVEMETHOD>*</NATIVEMETHOD><FILTERS>CzOfKind,CzChanged</FILTERS></COLLECTION>` +
      `<SYSTEM TYPE="Formulae" NAME="CzOfKind">${ofKind}</SYSTEM><SYSTEM TYPE="Formulae" NAME="CzChanged">$AlterID &gt; ${afterAlterId}</SYSTEM>`;
    return this.post(
      envelope('Collection', 'CzVouchers', this.company, period(new Date(`${from}T00:00:00Z`), to), tdl),
    );
  }

  // The GUID of every voucher of a kind dated within one slice, whatever its AlterID: a voucher the platform has from that
  // slice and this list doesn't name was deleted in Tally.
  async voucherGuids(kind: VoucherKind, from: string, to: Date) {
    const tdl =
      `<COLLECTION NAME="CzVoucherGuids"><TYPE>Voucher</TYPE><FETCH>GUID, ISOPTIONAL</FETCH><FILTERS>CzOfKind</FILTERS></COLLECTION>` +
      `<SYSTEM TYPE="Formulae" NAME="CzOfKind">${OF_KIND[kind]}</SYSTEM>`;
    const xml = await this.post(
      envelope('Collection', 'CzVoucherGuids', this.company, period(new Date(`${from}T00:00:00Z`), to), tdl),
    );
    return vouchersIn(xml)
      .map((v) => text(v, 'GUID'))
      .filter(Boolean);
  }

  // One period asked for at a time: a company's whole history as a single answer is more than Tally or the platform can carry.
  // A check-in that runs every few seconds asks only for the recent slices; the scheduled sync sweeps the rest.
  async eachVoucherSlice(
    kind: VoucherKind,
    afterAlterId: number,
    since: string,
    options: {
      maxSlices?: number;
      onSlice?: (from: string, index: number, total: number) => void | Promise<void>;
    },
    onNodes: (nodes: XmlNode[]) => Promise<void>,
  ) {
    const all = periodSlices(since);
    const slices = options.maxSlices && all.length > options.maxSlices ? all.slice(-options.maxSlices) : all;
    await slices.reduce(
      (chain, slice, index) =>
        chain.then(async () => {
          await options.onSlice?.(slice.from, index, slices.length);
          const nodes = vouchersIn(await this.vouchersXml(kind, afterAlterId, slice.from, slice.to), kind === 'sales');
          await onNodes(nodes);
        }),
      Promise.resolve(),
    );
  }

  async vouchers(
    kind: VoucherKind,
    afterAlterId: number,
    since: string,
    options: {
      maxSlices?: number;
      onSlice?: (from: string, index: number, total: number) => void | Promise<void>;
    } = {},
  ) {
    const found: XmlNode[] = [];
    await this.eachVoucherSlice(kind, afterAlterId, since, options, async (nodes) => {
      found.push(...nodes);
    });
    return found;
  }

  // Only the items altered since the last read, for the check-in between full syncs.
  async changedStockItems(afterAlterId: number, fields: readonly string[] = []) {
    return masters(
      await this.collection('CzStockChanged', 'StockItem', stockFetch(fields), `$AlterID &gt; ${afterAlterId}`),
      'STOCKITEM',
    );
  }

  // Tally's own export of every stock item master, user-defined fields included.
  // A build that knows no "Stock Items" list answers it empty, and is asked for all inventory masters instead.
  async stockMastersXml() {
    const items = await this.post(stockMastersEnvelope(this.company));
    return items.includes('<STOCKITEM')
      ? items
      : this.post(stockMastersEnvelope(this.company, 'All Inventory Masters'));
  }

  stockXml(fields: readonly string[] = []) {
    return this.post(
      envelope(
        'Collection',
        'CzStock',
        this.company,
        '',
        `<COLLECTION NAME="CzStock"><TYPE>StockItem</TYPE><FETCH>${stockFetch(fields)}</FETCH><NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>`,
      ),
    );
  }
}

// The collection's header can repeat an element name bare; real masters carry fields.
const masters = (xml: string, name: string) => find(parseXml(xml), name).filter((node) => node.children.length > 0);

// The first name an item carries a value under, for the fields Tally stores differently from build to build.
const firstOf = (node: XmlNode, ...names: string[]) => names.map((name) => text(node, name)).find(Boolean) ?? '';

const sameParty = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const yes = (node: XmlNode | undefined, name: string) => text(node, name).toLowerCase() === 'yes';
const round2 = (value: number) => Math.round(value * 100) / 100;
const cut = (value: string, max: number) => value.slice(0, max);

// Tally writes amounts as plain numbers and quantities with their unit ("-12.50 Mtr", "(-)12.50 Mtr").
const amount = (value: string) => {
  const n = Number.parseFloat(value.replaceAll(',', '').replaceAll('(-)', '-'));
  return Number.isFinite(n) ? n : 0;
};
const quantity = (value: string) => {
  const cleanValue = value.replaceAll('(-)', '-');
  const matched = /-?[\d,]+(?:\.\d+)?/.exec(cleanValue);
  return amount(matched?.[0] ?? '0');
};
export const isoDate = (value: string) =>
  /^\d{8}$/.test(value) ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}` : value;

// Every piece of text under a node, for finding our order number wherever the office typed it.
const allText = (node: XmlNode): string => [node.text, ...node.children.map(allText)].join(' ');
// Tally sends every line under ALL…ENTRIES and repeats most of them under …ENTRIES, so only one list is read.
const either = (v: XmlNode, full: string, short: string) => (all(v, full).length ? all(v, full) : all(v, short));
const ledgerLines = (v: XmlNode) => either(v, 'ALLLEDGERENTRIES.LIST', 'LEDGERENTRIES.LIST');
const itemLines = (v: XmlNode) =>
  either(v, 'ALLINVENTORYENTRIES.LIST', 'INVENTORYENTRIES.LIST').filter((item) => text(item, 'STOCKITEMNAME'));

// The collection's header also counts vouchers in a bare <VOUCHER> element; real vouchers carry fields.
// For sales reads, include Vch Type 'PROFORMA' even when marked Optional; skip draft Optional 'Sales' vouchers.
export const vouchersIn = (xml: string, includeProforma = false) =>
  find(parseXml(xml), 'VOUCHER').filter(
    (v) => v.children.length > 0 && (!yes(v, 'ISOPTIONAL') || (includeProforma && /p(?:ro|er)[-\s]?forma/i.test(text(v, 'VOUCHERTYPENAME')))),
  );

export const alterIdOf = (v: XmlNode) => Number(text(v, 'ALTERID')) || 0;
export const numberOf = (v: XmlNode) => text(v, 'VOUCHERNUMBER') || text(v, 'GUID') || 'Voucher';

function identity(v: XmlNode) {
  const guid = text(v, 'GUID') || text(v, 'REMOTEID') || (v.attrs.REMOTEID ?? '').trim() || (v.attrs.NAME ?? '').trim();
  const cancelled = yes(v, 'ISCANCELLED');
  const masterId = text(v, 'MASTERID');
  const number =
    text(v, 'VOUCHERNUMBER') ||
    text(v, 'REFERENCE') ||
    (masterId ? `#${masterId}` : '') ||
    (cancelled && guid ? guid.slice(-12) : '');
  if (!guid || !number) throw new Error('the voucher has no number or GUID');
  return {
    guid: cut(guid, 120),
    number: cut(number, 40),
    date: isoDate(text(v, 'DATE')),
    cancelled,
  };
}

// A sales voucher: the party line is the total, tax and discount ledgers are named as the office names them, and item lines are the goods.
// One goods line as Tally holds it: the item, its billed quantity with its unit, and the rate before the "/unit".
function goodsLine(item: XmlNode) {
  const rawQty = text(item, 'BILLEDQTY') || text(item, 'ACTUALQTY');
  const unitMatch = /[A-Za-z]+/.exec(rawQty);
  const unit = unitMatch ? unitMatch[0] : 'Mtr';
  const rate = amount(text(item, 'RATE').split('/')[0] ?? '0');
  return {
    item: cut(text(item, 'STOCKITEMNAME'), 200),
    qty: Math.abs(quantity(rawQty)),
    unit: cut(unit, 20),
    rate,
    amount: Math.abs(amount(text(item, 'AMOUNT'))),
  };
}

const ORDER_TAG_PATTERN = /(?:ORDERNO|ORDNO|ORDERREF|CONTRACTNO|BUYERORDERNO|PURCHASEORDERNO|SONO)/i;

function isOrderDesc(desc: string | undefined): boolean {
  return Boolean(desc && /order|contract|so\s*no/i.test(desc) && !/date|status|type/i.test(desc));
}

function pushOrderUdfValues(c: XmlNode, out: string[]) {
  if (c.text.trim()) out.push(c.text.trim());
  for (const grand of c.children) {
    if (grand.text.trim() && !/DATE/i.test(grand.name) && !/date/i.test(grand.attrs.DESC ?? '')) {
      out.push(grand.text.trim());
    }
  }
}

function isOrderUdfNode(upper: string, desc: string | undefined): boolean {
  if (ORDER_TAG_PATTERN.test(upper) || isOrderDesc(desc)) return true;
  return upper.startsWith('UDF:') && /ORDER|CONTRACT|SONO/i.test(upper) && !/DATE|STATUS|TYPE/i.test(upper);
}

function collectOrderUdfs(node: XmlNode, depth = 0): string[] {
  const out: string[] = [];
  for (const c of node.children) {
    const upper = c.name.toUpperCase();
    if (isOrderUdfNode(upper, c.attrs.DESC)) {
      pushOrderUdfValues(c, out);
    } else if (depth < 5 && (upper.endsWith('.LIST') || upper.startsWith('UDF:'))) {
      out.push(...collectOrderUdfs(c, depth + 1));
    }
  }
  return out;
}

const DIAG_EXACT_TAGS = new Set([
  'VOUCHERTYPENAME',
  'BASICORDERREF',
  'REFERENCE',
  'NARRATION',
  'BASICSHIPDOCUMENTNO',
  'BASICSHIPDELIVERYNOTE',
  'BASICPURCHASEORDERNO',
  'TRACKINGNUMBER',
  'ORDNO',
  'ORDERNO',
  'PURCHASEORDERNO',
  'BASICORDERNO',
]);

function isInterestingDiagTag(upper: string, desc: string | undefined, val: string): boolean {
  if (!val || /not applicable|end of list/i.test(val)) return false;
  if (DIAG_EXACT_TAGS.has(upper) || upper.startsWith('UDF:') || ORDER_TAG_PATTERN.test(upper) || isOrderDesc(desc)) {
    return true;
  }
  if (upper === 'VOUCHERNUMBER' || upper === 'GUID') return false;
  return /\b\d{1,6}\/\d{2}-\d{2}\b|\bORD-?\d+\b/i.test(val);
}

function summarizeVoucherDiag(v: XmlNode, maxLen = 580): string {
  const parts: string[] = [];
  const walk = (node: XmlNode, depth: number, path: string) => {
    for (const c of node.children) {
      const upper = c.name.toUpperCase();
      if (upper === 'ALLLEDGERENTRIES.LIST' || upper === 'LEDGERENTRIES.LIST' || upper === 'OLDAUDITENTRIES.LIST') continue;
      const val = c.text.trim();
      const label = c.attrs.DESC ? `${c.name}[${c.attrs.DESC}]` : c.name;
      const fullPath = path ? `${path}/${label}` : label;
      if (isInterestingDiagTag(upper, c.attrs.DESC, val)) {
        parts.push(`${fullPath}=${val.slice(0, 60)}`);
      }
      if (depth < 4 && c.children.length > 0 && !['ADSVCHMTS.LIST', 'ADSVCHMTS'].includes(upper)) {
        const nextPath = upper.endsWith('.LIST') || upper.startsWith('UDF:') ? label : path;
        walk(c, depth + 1, nextPath);
      }
    }
  };
  walk(v, 0, '');
  const joined = [...new Set(parts)].join('; ');
  return joined.slice(0, maxLen);
}

export function invoiceDeliveryNoteRefs(v: XmlNode): string[] {
  const raw = [
    ...all(v, 'INVOICEDELNOTES.LIST').map((d) => text(d, 'BASICSHIPDELIVERYNOTE')),
    ...find(v, 'BATCHALLOCATIONS.LIST').map((b) => text(b, 'TRACKINGNUMBER')),
    text(v, 'BASICSHIPDOCUMENTNO'),
  ];
  return [...new Set(raw.map((s) => s.trim()).filter((s) => s && !/not applicable|end of list/i.test(s)))];
}

const BUILTIN_FY_ORDER_REF = /\b\d+\/\d{2}-\d{2}\b/;
const BUILTIN_ORDER_REF = /(?:\b\d+\/\d{2}-\d{2}\b|\bORD-?\d+\b)/i;

function matchOrderRef(textValue: string, configuredRegex: RegExp): string {
  return BUILTIN_FY_ORDER_REF.exec(textValue)?.[0] ?? configuredRegex.exec(textValue)?.[0] ?? BUILTIN_ORDER_REF.exec(textValue)?.[0] ?? '';
}

function matchReferenceOrNarrationOrderRef(v: XmlNode, orderRegex: RegExp): string {
  // Delivery Notes / Packing Slips in Tally often keep the Sales Order reference in <REFERENCE> or <NARRATION>.
  const refText = text(v, 'REFERENCE').trim();
  if (refText && !/not applicable|end of list/i.test(refText)) {
    const refMatch = matchOrderRef(refText, orderRegex);
    if (refMatch) return refMatch;
    if (/^\d{1,6}$/.test(refText)) return refText;
  }
  return matchOrderRef(text(v, 'NARRATION'), orderRegex);
}

function extractOrderRef(
  v: XmlNode,
  config: Pick<ConnectorConfig, 'orderRef'>,
  extra = '',
  allowReference = false,
): string {
  const structuredOrderFields = [
    text(v, 'BASICORDERREF'),
    ...all(v, 'INVOICEORDERLIST.LIST').flatMap((o) => [
      text(o, 'BASICPURCHASEORDERNO'),
      text(o, 'ORDNO'),
      text(o, 'ORDERNO'),
      text(o, 'PURCHASEORDERNO'),
      text(o, 'BASICORDERNO'),
    ]),
    ...find(v, 'BATCHALLOCATIONS.LIST').flatMap((b) => [
      text(b, 'ORDERNO'),
      text(b, 'BASICPURCHASEORDERNO'),
    ]),
    ...collectOrderUdfs(v),
  ]
    .map((s) => s.trim())
    .filter((s) => s && !/not applicable|end of list/i.test(s));

  const orderRegex = new RegExp(config.orderRef, 'i');
  for (const field of structuredOrderFields) {
    const match = matchOrderRef(field, orderRegex);
    if (match) return match;
  }
  const bareNumber = structuredOrderFields.find((s) => /^\d{1,6}$/.test(s));
  if (bareNumber) return bareNumber;

  if (allowReference) {
    const refOrNarrMatch = matchReferenceOrNarrationOrderRef(v, orderRegex);
    if (refOrNarrMatch) return refOrNarrMatch;
  }

  // On Sales Invoices, never read <REFERENCE> or plain NN/YY-YY from NARRATION because DN serials and bill refs share that pattern.
  const fallback = [text(v, 'NARRATION'), extra].join(' ');
  return /\bORD-?\d+\b/i.exec(fallback)?.[0] ?? '';
}

function firstTagText(v: XmlNode, names: readonly string[]): string {
  for (const name of names) {
    const direct = text(v, name);
    if (direct) return direct;
  }
  for (const c of v.children) {
    const upper = c.name.toUpperCase();
    if (names.some((n) => upper === n || upper === `${n}.LIST`)) {
      const inner = c.text.trim() || c.children.map((x) => x.text.trim()).find(Boolean) || '';
      if (inner) return inner;
    }
  }
  return '';
}

function firstDeepTagText(nodes: readonly XmlNode[], names: readonly string[]): string {
  for (const root of nodes) {
    const shallow = firstTagText(root, names);
    if (shallow) return shallow;
  }
  for (const root of nodes) {
    for (const name of names) {
      const match = find(root, name).map((n) => n.text.trim()).find(Boolean);
      if (match) return match;
    }
  }
  return '';
}

const DN_REMARKS_TAGS = [
  'UDF:ADSVCHNARR',
  'UDF:ADSVCHNAR',
  'UDF:ADSVCHREM',
  'UDF:ADSVCHREMA',
  'UDF:ADSVCHREMARK',
  'UDF:ADSVCHREMARKS',
  'UDF:CENTURYREMARKS',
  'UDF:CENTURYREMARK',
  'UDF:PACKINGREMARKS',
  'UDF:VCHREMARKS',
  'UDF:REMARKS',
  'UDF:REMARK',
  'REMARKS',
] as const;

const REMARK_DESC_PATTERN = /(?:\bremarks?\b|adsvchnarr?|adsvchrem|centuryrem)/i;

function findRemarksUdfByDesc(node: XmlNode, depth = 0): string {
  if (depth > 5) return '';
  for (const c of node.children) {
    const upper = c.name.toUpperCase();
    if (upper === 'ALLLEDGERENTRIES.LIST' || upper === 'LEDGERENTRIES.LIST' || upper === 'OLDAUDITENTRIES.LIST' || upper === 'ADSVCHMTS.LIST') {
      continue;
    }
    const desc = (c.attrs.DESC ?? '').replaceAll('`', '').trim();
    if (upper.startsWith('UDF:') && desc && REMARK_DESC_PATTERN.test(desc) && !/date/i.test(desc)) {
      const direct = c.text.trim() || c.children.map((x) => x.text.trim()).find(Boolean) || '';
      if (direct) return direct;
    }
    const nested = findRemarksUdfByDesc(c, depth + 1);
    if (nested) return nested;
  }
  return '';
}

function extractDeliveryNoteRemarks(v: XmlNode, items: readonly XmlNode[]): string {
  const byTag = firstDeepTagText([v, ...items], DN_REMARKS_TAGS);
  if (byTag) return byTag;
  return [v, ...items].map((n) => findRemarksUdfByDesc(n)).find(Boolean) ?? '';
}

function resolvePositiveCount(value: number | undefined): number {
  return value && value > 0 ? value : 1;
}

function parseUdfAdsvchmtsPieces(scope: XmlNode, itemQty: number): TallyDeliveryNotePiece[] {
  const perVals = find(scope, 'UDF:ADSVCHMTSPER').map((n) => quantity(n.text)).filter((m) => Number.isFinite(m) && m > 0);
  if (!perVals.length) return [];
  const snoVals = find(scope, 'UDF:ADSVCHMTSSNO').map((n) => Math.round(Number(n.text)));
  const pcsVals = find(scope, 'UDF:ADSVCHMTSPCS').map((n) => Math.round(quantity(n.text)));
  const expandedTotal = perVals.reduce((sum, per, i) => sum + per * resolvePositiveCount(pcsVals[i]), 0);
  const expandCounts = itemQty > 0 && Math.abs(expandedTotal - itemQty) <= 0.5;
  const pieces: TallyDeliveryNotePiece[] = [];
  for (let i = 0; i < perVals.length; i++) {
    const metres = round2(perVals[i]!);
    const slBase = Number.isFinite(snoVals[i]) && snoVals[i]! > 0 ? snoVals[i]! : pieces.length + 1;
    const count = expandCounts ? Math.min(200, resolvePositiveCount(pcsVals[i])) : 1;
    for (let k = 0; k < count; k++) {
      pieces.push({ slNo: count === 1 ? slBase : pieces.length + 1, metres, pcs: 1 });
    }
  }
  return pieces;
}

function collectRawMtsRows(item: XmlNode): { slNo: number; metres: number; pcs: number }[] {
  const mtsRows = [...find(item, 'ADSVCHMTS.LIST'), ...find(item, 'ADSVCHMTS')];
  const rawRows: { slNo: number; metres: number; pcs: number }[] = [];
  for (const row of mtsRows) {
    const metres = quantity(firstTagText(row, ['SQMETRE', 'METRES', 'SQMTR', 'QTY', 'QUANTITY']));
    if (!Number.isFinite(metres) || metres <= 0) continue;
    const rawSlNo = Math.round(Number(firstTagText(row, ['SLNO', 'SLN'])));
    const slNo = Number.isFinite(rawSlNo) && rawSlNo > 0 ? rawSlNo : rawRows.length + 1;
    const rawPcs = quantity(firstTagText(row, ['PCS', 'PIECES']));
    const pcs = Math.max(1, Number.isFinite(rawPcs) && rawPcs > 0 ? Math.round(rawPcs) : 1);
    rawRows.push({ slNo, metres: round2(metres), pcs });
  }
  return rawRows;
}

function expandRawMtsRows(rawRows: { slNo: number; metres: number; pcs: number }[], itemQty: number): TallyDeliveryNotePiece[] {
  const expandedMtsTotal = rawRows.reduce((sum, r) => sum + r.metres * r.pcs, 0);
  const expandMts = rawRows.some((r) => r.pcs > 1) && itemQty > 0 && Math.abs(expandedMtsTotal - itemQty) <= 0.5;
  const pieces: TallyDeliveryNotePiece[] = [];
  for (const r of rawRows) {
    if (!expandMts) {
      pieces.push(r);
      continue;
    }
    const count = Math.min(200, r.pcs);
    for (let k = 0; k < count; k++) {
      pieces.push({ slNo: pieces.length + 1, metres: r.metres, pcs: 1 });
    }
  }
  return pieces;
}

function parseDeliveryNotePieces(item: XmlNode, voucher?: XmlNode, singleItem = false, itemQty = 0): { pcs: number; pieces: TallyDeliveryNotePiece[] } {
  const rawRows = collectRawMtsRows(item);
  const pieces = expandRawMtsRows(rawRows, itemQty);
  if (!pieces.length) {
    const itemUdfPieces = parseUdfAdsvchmtsPieces(item, itemQty);
    if (itemUdfPieces.length) {
      pieces.push(...itemUdfPieces);
    } else if (singleItem && voucher) {
      pieces.push(...parseUdfAdsvchmtsPieces(voucher, itemQty));
    }
  }
  const batchPcs = find(item, 'BATCHALLOCATIONS.LIST').reduce((sum, b) => {
    const raw = firstTagText(b, ['PCS', 'PIECES', 'NOOFPCS']) || (/\b(?:pcs|pieces)\b/i.test(text(b, 'ACTUALQTY')) ? text(b, 'ACTUALQTY') : '');
    const q = quantity(raw);
    return sum + (Number.isFinite(q) && q > 0 ? Math.round(q) : 0);
  }, 0);
  const udfScope = singleItem && voucher ? [item, voucher] : [item];
  const udfPcs = quantity(firstDeepTagText(udfScope, ['UDF:CENTURYTOTALPCS', 'UDF:CENTURYPCS', 'UDF:CENTURYPCSCOLL']));
  const pieceCount = pieces.reduce((sum, p) => sum + p.pcs, 0);
  const fallbackUdfPcs = Number.isFinite(udfPcs) && udfPcs > 0 ? Math.round(udfPcs) : 1;
  const totalPcs = pieceCount || batchPcs || fallbackUdfPcs;
  return { pcs: totalPcs, pieces };
}

export function toDeliveryNote(
  v: XmlNode,
  config: Pick<ConnectorConfig, 'orderRef'>,
): TallyDeliveryNoteVoucher {
  const { guid, number, date, cancelled } = identity(v);
  const party = text(v, 'PARTYLEDGERNAME') || text(v, 'PARTYNAME');
  const rawMasterId = Math.round(Number(text(v, 'MASTERID')));
  const rawAlterId = Math.round(Number(text(v, 'ALTERID')));
  const masterId = Number.isFinite(rawMasterId) && rawMasterId > 0 ? rawMasterId : undefined;
  const alterId = Number.isFinite(rawAlterId) && rawAlterId > 0 ? rawAlterId : undefined;
  const orderRef = extractOrderRef(v, config, '', true);
  const items = itemLines(v);
  const lines: TallyDeliveryNoteLine[] = items.slice(0, 500).map((item) => {
    const base = goodsLine(item);
    const { pcs, pieces } = parseDeliveryNotePieces(item, v, items.length === 1, base.qty);
    let resolvedPieces = pieces;
    if (!resolvedPieces.length) {
      resolvedPieces = base.qty > 0 ? [{ slNo: 1, metres: base.qty, pcs: 1 }] : [];
    }
    return { ...base, pcs, pieces: resolvedPieces };
  });
  const nettRaw = firstDeepTagText([v, ...items], ['UDF:NETTWT', 'NETWEIGHT', 'NETTWT']);
  const grossRaw = firstDeepTagText([v, ...items], ['UDF:GROSSWT', 'GROSSWEIGHT', 'GROSSWT']);
  const baleNo = firstDeepTagText([v, ...items], ['UDF:ADSVCHBALE', 'UDF:CENTURYBALENO', 'UDF:BALENO', 'UDF:CENTURYBALE', 'BALENO', 'BALE', 'BASICSHIPPINGMARK']);
  return {
    guid,
    number,
    masterId,
    alterId,
    date,
    orderRef: cut(orderRef.toUpperCase(), 60),
    party: cut(party, 200),
    gstin: cut(text(v, 'PARTYGSTIN'), 20),
    baleNo: cut(baleNo, 60),
    packingType: cut(firstDeepTagText([v, ...items], ['UDF:ADSVCHPACK', 'UDF:TYPEOFPACKING', 'UDF:CENTURYTYPEOFPACKING', 'UDF:PACKINGTYPE', 'BASICPACKINGTYPE', 'TYPEOFPACKING']), 80),
    nettWt: nettRaw ? round2(quantity(nettRaw)) : null,
    grossWt: grossRaw ? round2(quantity(grossRaw)) : null,
    // Packing slip Remarks comes strictly from Tally's Other Details -> Remarks (UDF:ADSVCHNARR / .LIST or Remarks UDF/tag), never voucher NARRATION.
    narration: cut(extractDeliveryNoteRemarks(v, items), 500),
    lines,
    cancelled,
    ...(!orderRef ? { diag: summarizeVoucherDiag(v, 580) } : {}),
  };
}

function explicitItemPieces(item: XmlNode): string {
  const mtsSum = [...find(item, 'ADSVCHMTS.LIST'), ...find(item, 'ADSVCHMTS')].reduce((sum, row) => {
    const pcs = quantity(firstTagText(row, ['PCS', 'PIECES']));
    return sum + (Number.isFinite(pcs) && pcs > 0 ? Math.round(pcs) : 0);
  }, 0);
  if (mtsSum > 0) return String(mtsSum);
  const udfMts = find(item, 'UDF:ADSVCHMTSPCS')
    .map((n) => Math.round(quantity(n.text)))
    .filter((n) => Number.isFinite(n) && n > 0)
    .reduce((a, b) => a + b, 0);
  if (udfMts > 0) return String(udfMts);
  const batchPcs = find(item, 'BATCHALLOCATIONS.LIST').reduce((sum, b) => {
    const raw = firstTagText(b, ['PCS', 'PIECES', 'NOOFPCS']) || (/\b(?:pcs|pieces)\b/i.test(text(b, 'ACTUALQTY')) ? text(b, 'ACTUALQTY') : '');
    const q = quantity(raw);
    return sum + (Number.isFinite(q) && q > 0 ? Math.round(q) : 0);
  }, 0);
  if (batchPcs > 0) return String(batchPcs);
  const udfPcs = quantity(firstDeepTagText([item], ['UDF:CENTURYTOTALPCS', 'UDF:CENTURYPCS', 'UDF:CENTURYPCSCOLL']));
  return Number.isFinite(udfPcs) && udfPcs > 0 ? String(Math.round(udfPcs)) : '';
}

function itemGstRate(item: XmlNode): number | undefined {
  const rates = all(item, 'RATEDETAILS.LIST');
  if (rates.length) {
    let igst = 0;
    let cgst = 0;
    let sgst = 0;
    for (const r of rates) {
      const head = text(r, 'GSTRATEDUTYHEAD').toUpperCase();
      const val = amount(text(r, 'GSTRATE'));
      if (val <= 0) continue;
      if (head.includes('IGST') || head.includes('INTEGRATED')) igst = Math.max(igst, val);
      else if (head.includes('CGST') || head.includes('CENTRAL')) cgst = Math.max(cgst, val);
      else if (head.includes('SGST') || head.includes('STATE') || head.includes('UTGST')) sgst = Math.max(sgst, val);
    }
    const combined = round2(igst || cgst + sgst);
    if (combined > 0) return combined;
  }
  const direct = amount(firstTagText(item, ['RATEOFINVOICETAX', 'GSTRATE']));
  return direct > 0 ? round2(direct) : undefined;
}

export function stockHsnByName(items: XmlNode[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const item of items) {
    const hsn = cut(firstDeepTagText([item], ['HSNCODE', 'GSTHSNSACCODE', 'HSNSACCODE', 'GSTOVRDNHSNSACCODE']), 24);
    if (!hsn) continue;
    for (const key of [nameOf(item), text(item, 'PARTNO'), text(item, 'MAILINGNAME')]) {
      const norm = key.trim().toLowerCase();
      if (norm) map.set(norm, hsn);
    }
  }
  return map;
}

function invoiceGoodsLine(item: XmlNode, fallbackBale = '', stockHsn?: Map<string, string>) {
  const base = goodsLine(item);
  const batchBale = all(item, 'BATCHALLOCATIONS.LIST')
    .map((b) => text(b, 'BATCHNAME').trim())
    .filter((s) => s && !/^primary\s+batch$|^\u0004?\s*any$|not applicable|end of list/i.test(s))
    .join(', ');
  const bale = cut(
    firstDeepTagText([item], ['UDF:ADSVCHBALE', 'UDF:CENTURYBALENO', 'UDF:BALENO', 'UDF:CENTURYBALE', 'BALENO', 'BALE']) ||
      batchBale ||
      fallbackBale,
    60,
  );
  const pieces = cut(explicitItemPieces(item), 30);
  const hsn = cut(
    firstDeepTagText([item], ['GSTHSNSACCODE', 'HSNSACCODE', 'HSNCODE', 'GSTOVRDNHSNSACCODE', 'HSNMASTERNAME']) ||
      stockHsn?.get(base.item.trim().toLowerCase()) ||
      '',
    24,
  );
  const gstRate = itemGstRate(item);
  return {
    ...base,
    ...(bale ? { bale } : {}),
    ...(pieces ? { pieces } : {}),
    ...(hsn ? { hsn } : {}),
    ...(gstRate !== undefined ? { gstRate } : {}),
  };
}

export function toInvoice(v: XmlNode, config: ConnectorConfig, stockHsn?: Map<string, string>): TallyInvoiceVoucher {
  const rule = (source: string) => new RegExp(source, 'i');
  const rules = {
    cgst: rule(config.ledgers.cgst),
    sgst: rule(config.ledgers.sgst),
    igst: rule(config.ledgers.igst),
    discount: rule(config.ledgers.discount),
    roundOff: rule(config.ledgers.roundOff),
  };
  const voucherType = cut(text(v, 'VOUCHERTYPENAME') || 'Sales', 60);
  const isProforma = /p(?:ro|er)[-\s]?forma/i.test(voucherType);
  const party = text(v, 'PARTYLEDGERNAME');
  const items = itemLines(v);
  // The sales ledgers the goods are booked to reappear as ledger lines; they are the goods, not extra charges.
  const salesLedgers = new Set(
    items.flatMap((item) => all(item, 'ACCOUNTINGALLOCATIONS.LIST').map((a) => text(a, 'LEDGERNAME'))),
  );
  const sums = { total: 0, cgst: 0, sgst: 0, igst: 0, discount: 0, other: 0, roundOff: 0 };
  const ledgerRows: { label: string; pct: number; amount: number; kind: 'discount' | 'charge' | 'tax' | 'roundOff' }[] = [];
  for (const line of ledgerLines(v)) {
    const name = text(line, 'LEDGERNAME');
    const value = amount(text(line, 'AMOUNT'));
    const pct = round2(
      amount(firstDeepTagText([line], ['BASICRATEOFINVOICETAX', 'RATEOFINVOICETAX', 'DISCOUNTRATE', 'VATASSESSABLERATE', 'RATE'])),
    );
    if (yes(line, 'ISPARTYLEDGER') || name === party) {
      sums.total -= value;
    } else if (rules.cgst.test(name)) {
      sums.cgst += value;
      ledgerRows.push({ label: name, pct, amount: round2(value), kind: 'tax' });
    } else if (rules.sgst.test(name)) {
      sums.sgst += value;
      ledgerRows.push({ label: name, pct, amount: round2(value), kind: 'tax' });
    } else if (rules.igst.test(name)) {
      sums.igst += value;
      ledgerRows.push({ label: name, pct, amount: round2(value), kind: 'tax' });
    } else if (rules.roundOff.test(name)) {
      sums.roundOff += value;
      ledgerRows.push({ label: name, pct: 0, amount: round2(value), kind: 'roundOff' });
    } else if (rules.discount.test(name)) {
      const disc = Math.abs(value);
      sums.discount += disc;
      ledgerRows.push({ label: name, pct, amount: -round2(disc), kind: 'discount' });
    } else if (items.length > 0 && !salesLedgers.has(name) && value < 0) {
      sums.discount -= value;
      ledgerRows.push({ label: name, pct, amount: round2(value), kind: 'discount' });
    } else if (!salesLedgers.has(name)) {
      sums.other += value;
      if (items.length > 0 && Math.abs(value) >= 0.005) {
        ledgerRows.push({ label: name, pct, amount: round2(value), kind: 'charge' });
      }
    }
  }
  // Item invoices carry the goods in their item lines; accounting invoices in the sales ledger line.
  const goods = items.length ? items.reduce((sum, item) => sum + amount(text(item, 'AMOUNT')), 0) : sums.other;
  const charges = items.length ? sums.other : 0;
  const orderRef = extractOrderRef(v, config);
  const headerBale = firstDeepTagText([v], ['UDF:ADSVCHBALE', 'UDF:CENTURYBALENO', 'UDF:BALENO', 'UDF:CENTURYBALE', 'BALENO', 'BALE', 'BASICSHIPVESSELNO']);
  const goodsLines = items.slice(0, 500).map((item) => invoiceGoodsLine(item, headerBale, stockHsn));
  const baleNo = cut(
    headerBale || [...new Set(goodsLines.map((l) => l.bale).filter((b): b is string => Boolean(b)))].join(', '),
    120,
  );
  const orderDate = isoDate(
    all(v, 'INVOICEORDERLIST.LIST').map((n) => text(n, 'BASICORDERDATE')).find(Boolean) || text(v, 'BASICORDERDATE'),
  );
  const deliveryNote = cut(invoiceDeliveryNoteRefs(v).join(', '), 120);
  const deliveryNoteDate = isoDate(
    all(v, 'INVOICEDELNOTES.LIST')
      .map((n) => text(n, 'BASICSHIPPINGDATE') || text(n, 'BASICDELIVERYNOTEDATE'))
      .find(Boolean) ||
      text(v, 'BASICSHIPPINGDATE') ||
      text(v, 'BASICDELIVERYNOTEDATE'),
  );
  const eWayBillNo = cut(
    text(v, 'EWAYBILLNO') ||
      all(v, 'EWAYBILLDETAILS.LIST')
        .map((e) => text(e, 'BILLNUMBER') || text(e, 'EWAYBILLNO'))
        .find(Boolean) ||
      text(v, 'EWAYBILLDETAILS'),
    60,
  );
  const dispatchDocNo = cut(text(v, 'BASICSHIPDOCUMENTNO'), 60);
  const rawAgent =
    text(v, 'BASICAGENTNAME') ||
    text(v, 'EICHECKPOST') ||
    firstDeepTagText([v], ['UDF:AGENTNAME', 'UDF:LINEAGENTNAME', 'AGENTNAME']);
  const agentName = /^(sundry debtors|sundry creditors|not applicable|end of list|primary|direct party)$/i.test(rawAgent.trim())
    ? ''
    : cut(rawAgent, 120);
  const paymentTerms = cut(text(v, 'BASICDUEDATEOFPYMT') || text(v, 'PAYMENTTERMS') || text(v, 'BASICORDERTERMS'), 120);
  const irn = cut(text(v, 'IRN') || text(v, 'EINVIRN') || firstDeepTagText([v], ['IRN', 'EINVIRN', 'UDF:IRN']), 120);
  const ackNo = cut(
    text(v, 'IRNACKNO') ||
      text(v, 'ACKNO') ||
      firstDeepTagText([v], ['IRNACKNO', 'ACKNO', 'ACKNOWLEDGEMENTNO', 'UDF:IRNACKNO']),
    60,
  );
  const ackDate = isoDate(
    text(v, 'IRNACKDATE') ||
      text(v, 'ACKDATE') ||
      firstDeepTagText([v], ['IRNACKDATE', 'ACKDATE', 'ACKNOWLEDGEMENTDATE', 'UDF:IRNACKDATE']),
  );
  const qrCode = cut(
    text(v, 'IRNQRCODE') ||
      text(v, 'QRCODE') ||
      firstDeepTagText([v], ['IRNQRCODE', 'QRCODE', 'QRCODESTRING', 'EINVOICEQRCODE', 'SIGNEDQRCODE', 'SIGNEDQR', 'IRNQR', 'UDF:IRNQRCODE']),
    4000,
  );
  const buyerName = cut(text(v, 'PARTYMAILINGNAME') || text(v, 'BASICBUYERNAME'), 200);
  const buyerAddress = cut(
    lines(v, 'BASICBUYERADDRESS.LIST', 'BASICBUYERADDRESS').join(', ') ||
      lines(v, 'ADDRESS.LIST', 'ADDRESS').join(', ') ||
      text(v, 'BASICBUYERADDRESS'),
    500,
  );
  const buyerState = cut(text(v, 'STATENAME') || text(v, 'CONSIGNEESTATENAME'), 80);
  const narration = cut(text(v, 'NARRATION'), 1000);
  return {
    ...identity(v),
    voucherType,
    ...(isProforma ? { isProforma: true } : {}),
    orderRef: cut(orderRef.toUpperCase(), 60),
    ...(orderDate ? { orderDate } : {}),
    ...(deliveryNote ? { deliveryNote } : {}),
    ...(deliveryNoteDate ? { deliveryNoteDate } : {}),
    ...(dispatchDocNo ? { dispatchDocNo } : {}),
    ...(baleNo ? { baleNo } : {}),
    ...(eWayBillNo ? { eWayBillNo } : {}),
    ...(agentName ? { agentName } : {}),
    ...(paymentTerms ? { paymentTerms } : {}),
    ...(irn ? { irn } : {}),
    ...(ackNo ? { ackNo } : {}),
    ...(ackDate ? { ackDate } : {}),
    ...(qrCode ? { qrCode } : {}),
    ...(Math.abs(sums.roundOff) >= 0.005 ? { roundOff: round2(sums.roundOff) } : {}),
    ...(narration ? { narration } : {}),
    ...(ledgerRows.length ? { ledgerRows } : {}),
    party: cut(party, 200),
    gstin: cut(text(v, 'PARTYGSTIN'), 20),
    ...(buyerName ? { buyerName } : {}),
    ...(buyerAddress ? { buyerAddress } : {}),
    ...(buyerState ? { buyerState } : {}),
    subtotal: round2(goods),
    discount: round2(sums.discount),
    taxable: round2(goods - sums.discount + charges),
    cgst: round2(sums.cgst),
    sgst: round2(sums.sgst),
    igst: round2(sums.igst),
    total: round2(sums.total),
    transport: cut(text(v, 'BASICSHIPPEDBY'), 120),
    bookedTo: cut(text(v, 'BASICFINALDESTINATION'), 120),
    lr: cut(text(v, 'BILLOFLADINGNO'), 40),
    lines: goodsLines,
    ...(!orderRef && identity(v).date >= '2026-10-01' ? { diag: summarizeVoucherDiag(v, 580) } : {}),
  };
}

export function toSalesOrder(
  v: XmlNode,
  config: Pick<ConnectorConfig, 'orderRef' | 'ledgers'>,
): TallySalesOrderVoucher {
  const { guid, number, date, cancelled } = identity(v);
  const party = text(v, 'PARTYLEDGERNAME') || text(v, 'PARTYNAME');
  const masterId = Number(text(v, 'MASTERID')) || undefined;
  const alterId = Number(text(v, 'ALTERID')) || undefined;
  const orderRef =
    matchOrderRef(
      [
        text(v, 'BASICORDERREF'),
        ...all(v, 'INVOICEORDERLIST.LIST').map(allText),
        text(v, 'REFERENCE'),
        text(v, 'NARRATION'),
        number,
      ].join(' '),
      new RegExp(config.orderRef, 'i'),
    ) || number;
  // Tally's own Order No. field, never the voucher number and never Other References: the office renumbers orders here,
  // and a reference left over from our own push is not that number.
  const orderNo = text(v, 'BASICORDERREF').trim();
  const items = itemLines(v);
  const lines = items.map(goodsLine);
  // A Sales Order raised in Tally by hand can carry its own discount and tax rows; the office's figures are what the app must show.
  const rule = (source: string) => new RegExp(source, 'i');
  const rules = {
    cgst: rule(config.ledgers.cgst),
    sgst: rule(config.ledgers.sgst),
    igst: rule(config.ledgers.igst),
    discount: rule(config.ledgers.discount),
  };
  const salesLedgers = new Set(
    items.flatMap((item) => all(item, 'ACCOUNTINGALLOCATIONS.LIST').map((a) => text(a, 'LEDGERNAME'))),
  );
  const charges = { cgst: 0, sgst: 0, igst: 0, discount: 0 };
  for (const line of ledgerLines(v)) {
    const name = text(line, 'LEDGERNAME');
    if (yes(line, 'ISPARTYLEDGER') || name === party) continue;
    const value = amount(text(line, 'AMOUNT'));
    if (rules.cgst.test(name)) charges.cgst += value;
    else if (rules.sgst.test(name)) charges.sgst += value;
    else if (rules.igst.test(name)) charges.igst += value;
    else if (rules.discount.test(name)) charges.discount += Math.abs(value);
    else if (items.length > 0 && !salesLedgers.has(name) && value < 0) charges.discount -= value;
  }
  const batches = items.flatMap((item) => all(item, 'BATCHALLOCATIONS.LIST'));
  const preCloseReason = cut(
    text(v, 'ORDERPRECLOSEREASON') ||
      text(v, 'PRECLOSEREASON') ||
      batches.map((b) => text(b, 'ORDERPRECLOSEREASON') || text(b, 'PRECLOSEREASON')).find(Boolean) ||
      '',
    240,
  );
  const voucherPreClosed =
    yes(v, 'ISORDERPRECLOSED') ||
    yes(v, 'ISPRECLOSED') ||
    Boolean(text(v, 'ORDERPRECLOSEDATE') || text(v, 'PRECLOSEDATE'));
  const allBatchesPreClosed =
    batches.length > 0 &&
    batches.every((b) =>
      Boolean(text(b, 'ORDERPRECLOSEDATE') || text(b, 'PRECLOSEDATE') || text(b, 'ORDERPRECLOSEREASON') || yes(b, 'ISPRECLOSED')),
    );
  const preClosed = !cancelled && (voucherPreClosed || allBatchesPreClosed);
  const total = Math.abs(amount(text(v, 'AMOUNT'))) || lines.reduce((s, l) => s + l.amount, 0);
  return {
    guid,
    number,
    masterId,
    alterId,
    date,
    party: cut(party, 200),
    transporter: cut(text(v, 'BASICSHIPPEDBY'), 200),
    deliveryPlace: cut(text(v, 'BASICFINALDESTINATION'), 500),
    agent: cut(text(v, 'EICHECKPOST') || text(v, 'BASICAGENTNAME'), 200),
    orderRef: cut(orderRef, 60),
    orderNo: cut(orderNo, 60),
    total: round2(total),
    cgst: round2(Math.abs(charges.cgst)),
    sgst: round2(Math.abs(charges.sgst)),
    igst: round2(Math.abs(charges.igst)),
    discount: round2(Math.abs(charges.discount)),
    narration: cut(text(v, 'UDF:ADSVCHNARR') || text(v, 'NARRATION'), 500),
    lines,
    cancelled,
    preClosed,
    preCloseReason,
  };
}

function determinePaymentMethod(
  kind: string,
  hasBank: boolean,
  hasCash: boolean,
  narration = '',
): 'Bank Transfer' | 'UPI' | 'NEFT' | 'RTGS' | 'Cheque' | 'Cash' {
  if (kind.includes('cheque')) return 'Cheque';
  if (kind.includes('upi')) return 'UPI';
  if (kind.includes('rtgs')) return 'RTGS';
  if (kind.includes('neft')) return 'NEFT';
  if (/\b(?:chq|cheque)\b/i.test(narration)) return 'Cheque';
  if (/\bupi\b/i.test(narration)) return 'UPI';
  if (/\brtgs\b/i.test(narration)) return 'RTGS';
  if (/\bneft\b/i.test(narration)) return 'NEFT';
  if (!hasBank && hasCash) return 'Cash';
  return 'Bank Transfer';
}

function extractRefFromNarration(narration: string): string {
  const match = narration.match(/[-/\s]([A-Z0-9]{10,30})\s*$/i);
  return match && /\d/.test(match[1]!) ? match[1]! : '';
}

// A receipt: its bill-wise lines against invoices ("Agst Ref") say what it settles; the bank line says how it was paid.
export function toReceipt(v: XmlNode): TallyReceiptVoucher {
  const lines = ledgerLines(v);
  const bills = lines.flatMap((line) =>
    all(line, 'BILLALLOCATIONS.LIST')
      .filter((bill) => /agst/i.test(text(bill, 'BILLTYPE')) && text(bill, 'NAME'))
      .map((bill) => ({ number: cut(text(bill, 'NAME'), 40), amount: round2(Math.abs(amount(text(bill, 'AMOUNT')))) })),
  );
  // Every line carries an empty bank list; the bank line's holds the instrument.
  const bank = lines
    .flatMap((line) => all(line, 'BANKALLOCATIONS.LIST'))
    .find((b) => text(b, 'TRANSACTIONTYPE') || text(b, 'INSTRUMENTNUMBER'));
  const narration = cut(text(v, 'UDF:ADSVCHNARR') || text(v, 'NARRATION'), 500);
  const kind = text(bank, 'TRANSACTIONTYPE').toLowerCase();
  const cash = lines.some((line) => /cash/i.test(text(line, 'LEDGERNAME')));
  const method = determinePaymentMethod(kind, Boolean(bank), cash, narration);
  const updatedAt = cut(text(v, 'UPDATEDDATETIME'), 40);
  const party = cut(
    text(v, 'PARTYLEDGERNAME') || text(lines.find((line) => amount(text(line, 'AMOUNT')) > 0), 'LEDGERNAME'),
    200,
  );
  const totalAmount = round2(receiptTotal(v));
  return {
    ...identity(v),
    party,
    amount: totalAmount,
    method,
    ref: cut(text(bank, 'INSTRUMENTNUMBER') || text(bank, 'UNIQUEREFERENCENUMBER') || text(v, 'REFERENCE') || extractRefFromNarration(narration), 80),
    ...(narration ? { narration } : {}),
    ...(updatedAt ? { updatedAt } : {}),
    bills: bills.slice(0, 200),
  };
}

// A stock item under every name it has in Tally (name, aliases, part number) and its GUID, which is how the platform
// matches it to a product it created or adopted; the names catch a product the link was never written on.
export function toStock(item: XmlNode): TallyStockItem {
  const aliases = all(child(item, 'LANGUAGENAME.LIST'), 'NAME.LIST').flatMap((list) =>
    all(list, 'NAME').map((name) => name.text.trim()),
  );
  const names = [...new Set([item.attrs.NAME ?? text(item, 'NAME'), ...aliases, text(item, 'PARTNO')].filter(Boolean))];
  return {
    names: names.slice(0, 20).map((name) => cut(name, 200)),
    closing: quantity(text(item, 'CLOSINGBALANCE')),
    guid: cut(text(item, 'GUID'), 120),
  };
}

const nameOf = (node: XmlNode) => node.attrs.NAME ?? text(node, 'NAME');
const lines = (node: XmlNode | undefined, list: string, item: string) =>
  all(child(node, list), item)
    .map((line) => line.text.trim())
    .filter(Boolean);

function toCompany(company: XmlNode): TallyCompanyReport {
  const email = cut(firstDeepTagText([company], ['EMAIL', 'COMPANYEMAIL']), 200);
  const cin = cut(firstDeepTagText([company], ['CORPORATEIDENTITYNO', 'CIN', 'UDF:CIN']), 60);
  const udyamNum = firstDeepTagText([company], ['CZUDYAM', 'CZMSMEREG', 'UDYAMREGNUMBER', 'UDYAMNO', 'MSMEREGNUMBER', 'UDYAMREGNO', 'UDF:UDYAM']);
  const msmeType = firstDeepTagText([company], ['CZMSMETYPE', 'ENTERPRISETYPE', 'MSMETYPE']);
  const udyam = cut(udyamNum && msmeType && !udyamNum.includes(msmeType) ? `${udyamNum} (${msmeType})` : udyamNum, 120);
  const gstin = cut(firstDeepTagText([company], ['CZGSTIN', 'CZGSTIN2', 'GSTREGISTRATIONNUMBER', 'COMPANYGSTIN', 'GSTIN', 'PARTYGSTIN']), 20);
  const state = cut(firstDeepTagText([company], ['STATENAME', 'STATE']), 80);
  const listAddress = lines(company, 'ADDRESS.LIST', 'ADDRESS');
  const computedAddr = text(company, 'CZADDRESS')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const address = (listAddress.length ? listAddress : computedAddr).slice(0, 10).map((line) => cut(line, 200));
  return {
    name: cut(nameOf(company), 200),
    guid: cut(text(company, 'GUID'), 120),
    formalName: cut(text(company, 'BASICCOMPANYFORMALNAME'), 200),
    mailingName: cut(text(company, 'BASICCOMPANYFORMALNAME'), 200),
    address,
    state,
    pin: cut(text(company, 'PINCODE'), 20),
    gstin,
    ...(email ? { email } : {}),
    ...(cin ? { cin } : {}),
    ...(udyam ? { udyam } : {}),
  };
}

export function masterIdentity(node: XmlNode) {
  const guid = text(node, 'GUID');
  if (!guid) throw new Error('the master has no GUID');
  return {
    guid: cut(guid, 120),
    masterId: Number(text(node, 'MASTERID')) || 0,
    alterId: Number(text(node, 'ALTERID')) || 0,
    name: cut(nameOf(node), 200),
  };
}

// Every plain value the mailing block carries, by its own tag, for a build that names these two fields differently.
const mailingFields = (mailing: XmlNode | undefined) =>
  Object.fromEntries(
    (mailing?.children ?? [])
      .filter((c) => !c.children.length && c.text.trim() && c.name !== 'APPLICABLEFROM')
      .slice(0, 40)
      .map((c) => [c.name, cut(c.text.trim(), 200)] as const),
  );
// What the ledger holds at its own level that could be one of these two fields, kept beside the mailing values: the names asked
// for, and any other tag that reads like one, so a book that spells them another way can be read from the platform without
// another connector release.
const partyFieldPattern = /DELIVER|TRANSPORT|SHIPP|DESTINATION|PLACE/i;
const ledgerFields = (node: XmlNode, tags: readonly string[]) => {
  const found = new Map<string, string>();
  for (const field of node.children) {
    if (found.size >= 30) break;
    const value = field.text.trim();
    if (!value || field.children.length) continue;
    if (tags.includes(field.name) || partyFieldPattern.test(field.name)) found.set(field.name, cut(value, 200));
  }
  return Object.fromEntries(found);
};

function findTag(node: XmlNode | undefined, tags: readonly string[]): string | undefined {
  if (!node) return undefined;
  for (const t of tags) {
    const target = t.toUpperCase();
    const child = node.children.find(
      (c) =>
        c.name.toUpperCase() === target ||
        c.name.toUpperCase() === `${target}.LIST` ||
        c.attrs?.DESC?.toUpperCase() === t.replace(/^UDF:/i, '').replaceAll('_', ' ').toUpperCase(),
    );
    if (child) {
      if (child.text.trim()) return child.text.trim();
      const sub = child.children.find((c) => c.text.trim());
      if (sub) return sub.text.trim();
      return '';
    }
  }
  return undefined;
}

// TallyPrime 4 keeps a party's address and GST registration in dated lists; earlier releases in plain fields.
export function toLedger(node: XmlNode): TallyLedger {
  const mailing = all(node, 'LEDMAILINGDETAILS.LIST').at(-1);
  const gst = all(node, 'LEDGSTREGDETAILS.LIST').at(-1);
  const deliveryPlace = findTag(mailing, deliveryPlaceTags) ?? findTag(node, deliveryPlaceTags);
  const transportName = findTag(mailing, transportNameTags) ?? findTag(node, transportNameTags);

  return {
    ...masterIdentity(node),
    group: cut(text(node, 'PARENT'), 200),
    mailingName: cut(text(mailing, 'MAILINGNAME') || lines(node, 'MAILINGNAME.LIST', 'MAILINGNAME')[0] || '', 200),
    address: (mailing ? lines(mailing, 'ADDRESS.LIST', 'ADDRESS') : lines(node, 'ADDRESS.LIST', 'ADDRESS'))
      .slice(0, 10)
      .map((line) => cut(line, 200)),
    state: cut(text(mailing, 'STATE') || text(node, 'LEDSTATENAME') || text(node, 'STATENAME'), 80),
    pin: cut(text(mailing, 'PINCODE') || text(node, 'PINCODE'), 20),
    gstin: cut(text(gst, 'GSTIN') || text(node, 'PARTYGSTIN'), 20),
    contact: cut(text(node, 'LEDGERCONTACT'), 120),
    mobile: cut(text(node, 'LEDGERMOBILE') || text(node, 'LEDGERPHONE'), 60),
    email: cut(text(node, 'EMAIL'), 200),
    ...(deliveryPlace !== undefined ? { deliveryPlace: cut(deliveryPlace, 500) } : {}),
    ...(transportName !== undefined ? { transportName: cut(transportName, 200) } : {}),
    mailing: {
      ...ledgerFields(node, [...deliveryPlaceTags, ...transportNameTags]),
      ...mailingFields(mailing),
    },
  };
}

// The master's GST rate is the integrated rate of its latest GST details, or central and state added up.
function gstRateOf(item: XmlNode) {
  const rates = all(all(all(item, 'GSTDETAILS.LIST').at(-1), 'STATEWISEDETAILS.LIST').at(-1), 'RATEDETAILS.LIST');
  const rate = (head: RegExp) =>
    amount(
      text(
        rates.find((r) => head.test(text(r, 'GSTRATEDUTYHEAD'))),
        'GSTRATE',
      ),
    );
  return rate(/igst|integrated/i) || rate(/cgst|central/i) + rate(/sgst|state/i);
}

export const toStockGroup = (node: XmlNode): TallyStockGroup => ({
  ...masterIdentity(node),
  parent: cut(text(node, 'PARENT'), 200),
  gstRate: Math.min(100, Math.max(0, gstRateOf(node))),
});

// A category is only its identity and name: Tally files items under it, but it holds no rates of its own.
export const toStockCategory = (node: XmlNode): TallyStockCategory => masterIdentity(node);

function extractReorder(node: XmlNode): string {
  const direct = firstOf(node, 'REORDERLEVEL', 'REORDERQTY', 'REORDER_LEVEL', 'UDF:REORDERLEVEL');
  if (direct) return direct;
  for (const listName of ['REORDERBASE.LIST', 'REORDERLEVEL.LIST', 'REORDERBASE', 'REORDERLEVEL']) {
    for (const sub of all(node, listName)) {
      const val = firstOf(sub, 'REORDERLEVEL', 'REORDERQTY', 'REORDER_LEVEL', 'RATE', 'QUANTITY');
      if (val) return val;
    }
  }
  return (
    find(node, 'REORDERLEVEL')
      .map((n) => n.text.trim())
      .find(Boolean) ??
    find(node, 'REORDERQTY')
      .map((n) => n.text.trim())
      .find(Boolean) ??
    ''
  );
}

export function toStockMaster(node: XmlNode, requested: readonly string[] = DEFAULT_ITEM_FIELDS): TallyStockMaster {
  const identity = masterIdentity(node);
  const aliases = all(child(node, 'LANGUAGENAME.LIST'), 'NAME.LIST')
    .flatMap((list) => all(list, 'NAME').map((name) => name.text.trim()))
    .filter((name) => name && name !== identity.name);
  const partNo = text(node, 'PARTNO') || find(node, 'MAILINGNAME')[0]?.text.trim() || '';
  return {
    ...identity,
    aliases: [...new Set(aliases)].slice(0, 20).map((name) => cut(name, 200)),
    partNo: cut(partNo, 120),
    // The Sort No., Dimension and Re-order Level as far as this connector knows their names; the platform resolves them from `fields`.
    sortNo: cut(firstOf(node, 'SORTNO', 'SORTNUMBER', 'UDF:SORTNO'), 120),
    width: cut(firstOf(node, 'DIMENSION', 'WIDTH', 'UDF:DIMENSION'), 40),
    reorder: cut(extractReorder(node), 60),
    // Every value Tally returned for a requested name, by name: the platform decides which name means Sort No. or Dimension.
    fields: fieldsOf(node, requested),
    group: cut(text(node, 'PARENT'), 200),
    category: cut(text(node, 'CATEGORY'), 200),
    unit: cut(text(node, 'BASEUNITS'), 40),
    gstRate: Math.min(100, Math.max(0, gstRateOf(node))),
    // The rates the item holds where Tally answered for them; the masters export fills in what a collection read leaves out.
    prices: itemPrices(node),
    batchEnabled: /^yes$/i.test(text(node, 'ISBATCHWISEON')),
    description: cut(text(node, 'DESCRIPTION'), 1000),
  };
}

// The values an item holds under the requested names, by name; a name the item has nothing under is left out.
function fieldsOf(node: XmlNode, names: readonly string[]) {
  const found: Record<string, string> = {};
  for (const name of names) {
    const value = text(node, name).trim() || find(node, name.replace(/\.\*$/, ''))[0]?.text.trim() || '';
    if (value) found[name] = cut(value, 200);
  }
  return found;
}

// What a receipt voucher credits to its party: prefer the party ledger line (captures On Account receipts too),
// falling back to bill-wise allocations when ledger lines are absent.
function receiptTotal(v: XmlNode) {
  const lines = ledgerLines(v);
  const partyName = text(v, 'PARTYLEDGERNAME').trim().toLowerCase();
  const partyLines = partyName ? lines.filter((line) => text(line, 'LEDGERNAME').trim().toLowerCase() === partyName) : [];
  const target = partyLines.length ? partyLines : lines.filter((line) => amount(text(line, 'AMOUNT')) > 0);
  if (target.length) return Math.abs(target.reduce((sum, line) => sum + amount(text(line, 'AMOUNT')), 0));
  return Math.abs(find(v, 'BILLALLOCATIONS.LIST').reduce((sum, bill) => sum + amount(text(bill, 'AMOUNT')), 0));
}
