import type { DateInput } from './format.js';
import type { TallySalesOrder } from './tally.js';

/* The XML TallyPrime's HTTP interface (port 9000) speaks, for testing by hand with Postman or curl. It mirrors what the
   connector writes (apps/tally-connector/src/tally-xml.ts), so what you test here is what the app sends.

   The order reference and the two dispatch tags (Dispatched through, Destination) are the ones the connector already
   uses against TallyPrime. The agent tag is the standard carrier/agent one and is not yet confirmed against the
   client's Tally: its screens rename several labels (Transporter Name, Delivery Place, Line / Agent Name), so run the
   "discover" request and correct a tag here and in the connector if Tally shows a different name. */
export const TALLY_TAGS = {
  voucher: { type: 'Sales Order', view: 'Invoice Voucher View' },
  // The ORD number goes in the voucher's reference and its order reference, as the connector writes it.
  reference: 'REFERENCE',
  orderNo: 'BASICORDERREF',
  transporterName: 'BASICSHIPPEDBY', // Dispatch Details: Transporter Name
  deliveryPlace: 'BASICFINALDESTINATION', // Dispatch Details: Delivery Place
  lineAgentName: 'BASICAGENTNAME', // Dispatch Details: Line / Agent Name
} as const;

export const xmlEscape = (s: string): string =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

// Tally dates are YYYYMMDD in the company's (Indian) calendar.
export function tallyDate(value: DateInput): string {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));
  const get = (t: string) => p.find((x) => x.type === t)!.value;
  return get('year') + get('month') + get('day');
}

const money = (n: number) => n.toFixed(2);
const tag = (name: string, value: string | number | undefined | null) =>
  value === undefined || value === null || value === '' ? '' : `<${name}>${xmlEscape(String(value))}</${name}>`;

const exportEnvelope = (company: string, body: string) =>
  `<ENVELOPE>
  <HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>CZ Collection</ID></HEADER>
  <BODY><DESC>
    <STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT><SVCURRENTCOMPANY>${xmlEscape(company)}</SVCURRENTCOMPANY></STATICVARIABLES>
    <TDL><TDLMESSAGE>
      ${body}
    </TDLMESSAGE></TDL>
  </DESC></BODY>
</ENVELOPE>`;

const collection = (type: string, fetch: string, extra = '') =>
  `<COLLECTION NAME="CZ Collection" ISMODIFY="No"><TYPE>${type}</TYPE>${extra}<FETCH>${fetch}</FETCH></COLLECTION>`;

// Read from Tally ------------------------------------------------------------------------------------------------
export const tallyCompanyXml = (company: string) =>
  exportEnvelope(
    company,
    collection('Company', 'Name,Address,StateName,Pincode,PhoneNumber,Email,IncomeTaxNumber,GSTRegistrationNumber'),
  );
// Sales ledgers live under the "Sales Accounts" group; the seller ledger dropdown is this list
export const tallySalesLedgersXml = (company: string) =>
  exportEnvelope(
    company,
    collection('Ledger', 'Name,Parent', '<CHILDOF>Sales Accounts</CHILDOF><BELONGSTO>Yes</BELONGSTO>'),
  );
export const tallyLedgersXml = (company: string) =>
  exportEnvelope(company, collection('Ledger', 'Name,Parent,Address,LedgerMobile,PartyGSTIN'));
// The product form's "Tally item" dropdown
export const tallyStockItemsXml = (company: string) =>
  exportEnvelope(company, collection('Stock Item', 'Name,Parent,Category,BaseUnits'));
// The product form's "Category" dropdown
export const tallyStockCategoriesXml = (company: string) =>
  exportEnvelope(company, collection('Stock Category', 'Name,Parent'));
// Every field Tally holds for Sales Orders: use it to see the exact tag names for Order no., Transporter and Delivery place
export const tallyDiscoverSalesOrdersXml = (company: string) =>
  exportEnvelope(
    company,
    `<COLLECTION NAME="CZ Collection" ISMODIFY="No"><TYPE>Voucher</TYPE><CHILDOF>Sales Order</CHILDOF><BELONGSTO>Yes</BELONGSTO><NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>`,
  );
export const tallyReceiptsXml = (company: string) =>
  exportEnvelope(
    company,
    `<COLLECTION NAME="CZ Collection" ISMODIFY="No"><TYPE>Voucher</TYPE><CHILDOF>Receipt</CHILDOF><BELONGSTO>Yes</BELONGSTO><NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>`,
  );

// Write to Tally -------------------------------------------------------------------------------------------------
const importEnvelope = (company: string, voucher: string) =>
  `<ENVELOPE>
  <HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER>
  <BODY><IMPORTDATA>
    <REQUESTDESC><REPORTNAME>Vouchers</REPORTNAME><STATICVARIABLES><SVCURRENTCOMPANY>${xmlEscape(company)}</SVCURRENTCOMPANY></STATICVARIABLES></REQUESTDESC>
    <REQUESTDATA><TALLYMESSAGE xmlns:UDF="TallyUDF">
${voucher}
    </TALLYMESSAGE></REQUESTDATA>
  </IMPORTDATA></BODY>
</ENVELOPE>`;

export type VoucherAction = 'Create' | 'Alter' | 'Delete';

// An approved order as a Sales Order voucher. voucherNo null = Tally auto-numbers it (the app's order number goes in Order no.)
export function tallySalesOrderXml(order: TallySalesOrder, company: string, action: VoucherAction = 'Create'): string {
  const date = tallyDate(order.date);
  const items = order.items
    .map((it) => {
      const qty = `${it.qty.toFixed(2)} ${it.unit === 'Kgs' ? 'Kgs' : 'Mtr'}`;
      return `      <ALLINVENTORYENTRIES.LIST>
        ${tag('STOCKITEMNAME', it.stockItem)}
        <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
        <RATE>${money(it.rate)}/${it.unit === 'Kgs' ? 'Kgs' : 'Mtr'}</RATE>
        <AMOUNT>${money(it.amount)}</AMOUNT>
        <ACTUALQTY> ${qty}</ACTUALQTY>
        <BILLEDQTY> ${qty}</BILLEDQTY>
        <BATCHALLOCATIONS.LIST>
          <GODOWNNAME>Main Location</GODOWNNAME>
          <BATCHNAME>&#4; Any</BATCHNAME>
          <ORDERNO>${xmlEscape(order.orderNo)}</ORDERNO>
          <ORDERDUEDATE>${tallyDate(order.dueDate)}</ORDERDUEDATE>
          <AMOUNT>${money(it.amount)}</AMOUNT>
          <ACTUALQTY> ${qty}</ACTUALQTY>
          <BILLEDQTY> ${qty}</BILLEDQTY>
        </BATCHALLOCATIONS.LIST>
        <ACCOUNTINGALLOCATIONS.LIST>
          <LEDGERNAME>${xmlEscape(order.salesLedger)}</LEDGERNAME>
          <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
          <AMOUNT>${money(it.amount)}</AMOUNT>
        </ACCOUNTINGALLOCATIONS.LIST>
      </ALLINVENTORYENTRIES.LIST>`;
    })
    .join('\n');
  const voucher = `      <VOUCHER VCHTYPE="${TALLY_TAGS.voucher.type}" ACTION="${action}" OBJVIEW="${TALLY_TAGS.voucher.view}">
        <DATE>${date}</DATE>
        <VOUCHERTYPENAME>${TALLY_TAGS.voucher.type}</VOUCHERTYPENAME>
        ${tag('VOUCHERNUMBER', order.voucherNo)}
        <PARTYLEDGERNAME>${xmlEscape(order.partyLedger)}</PARTYLEDGERNAME>
        <BASICBUYERNAME>${xmlEscape(order.partyLedger)}</BASICBUYERNAME>
        <PERSISTEDVIEW>${TALLY_TAGS.voucher.view}</PERSISTEDVIEW>
        <ISINVOICE>Yes</ISINVOICE>
        ${tag(TALLY_TAGS.reference, order.orderNo)}
        ${tag(TALLY_TAGS.orderNo, order.orderNo)}
        ${tag(TALLY_TAGS.transporterName, order.dispatchDetails.transporterName)}
        ${tag(TALLY_TAGS.deliveryPlace, order.dispatchDetails.deliveryPlace)}
        ${tag(TALLY_TAGS.lineAgentName, order.dispatchDetails.lineAgentName)}
        ${tag('NARRATION', order.narration)}
${items}
      </VOUCHER>`;
  return importEnvelope(company, voucher);
}

export interface TallyReceipt {
  date: DateInput;
  party: string;
  bankOrCashLedger: string;
  amount: number;
  invoiceRef: string;
  narration: string;
  voucherNo?: string | null;
}

// A payment recorded in the app, posted as a Receipt voucher against the invoice it settles
export function tallyReceiptXml(r: TallyReceipt, company: string, action: VoucherAction = 'Create'): string {
  const voucher = `      <VOUCHER VCHTYPE="Receipt" ACTION="${action}">
        <DATE>${tallyDate(r.date)}</DATE>
        <VOUCHERTYPENAME>Receipt</VOUCHERTYPENAME>
        ${tag('VOUCHERNUMBER', r.voucherNo)}
        <PARTYLEDGERNAME>${xmlEscape(r.party)}</PARTYLEDGERNAME>
        ${tag('NARRATION', r.narration)}
        <ALLLEDGERENTRIES.LIST>
          <LEDGERNAME>${xmlEscape(r.party)}</LEDGERNAME>
          <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
          <AMOUNT>${money(r.amount)}</AMOUNT>
          <BILLALLOCATIONS.LIST>
            <NAME>${xmlEscape(r.invoiceRef)}</NAME>
            <BILLTYPE>Agst Ref</BILLTYPE>
            <AMOUNT>${money(r.amount)}</AMOUNT>
          </BILLALLOCATIONS.LIST>
        </ALLLEDGERENTRIES.LIST>
        <ALLLEDGERENTRIES.LIST>
          <LEDGERNAME>${xmlEscape(r.bankOrCashLedger)}</LEDGERNAME>
          <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
          <AMOUNT>-${money(r.amount)}</AMOUNT>
        </ALLLEDGERENTRIES.LIST>
      </VOUCHER>`;
  return importEnvelope(company, voucher);
}

// Remove a voucher this kit created (needs the number Tally gave it and its date)
export function tallyDeleteVoucherXml(type: string, voucherNo: string, date: DateInput, company: string): string {
  return importEnvelope(
    company,
    `      <VOUCHER DATE="${tallyDate(date)}" TAGNAME="Voucher Number" TAGVALUE="${xmlEscape(voucherNo)}" VCHTYPE="${xmlEscape(type)}" ACTION="Delete">
        <DATE>${tallyDate(date)}</DATE>
        <VOUCHERTYPENAME>${xmlEscape(type)}</VOUCHERTYPENAME>
        <VOUCHERNUMBER>${xmlEscape(voucherNo)}</VOUCHERNUMBER>
      </VOUCHER>`,
  );
}
