// Writes docs/tally/: the XML requests, a Postman collection and a curl script for testing the data that goes to and
// comes from TallyPrime. Everything is built by the same functions the Phase 5 connector will use (dist/index.js).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type * as Domain from '../src/index.ts';

// Types come from source so typecheck works on a clean checkout; the code runs from the built dist.
const D = (await import('../dist/index.js' as string)) as typeof Domain;

const out = join(import.meta.dirname, '../../../docs/tally');
mkdirSync(join(out, 'xml'), { recursive: true });

const C = '{{company}}';
const DATE = '2026-10-11T05:00:00.000Z';

// The test order uses masters the client's Tally already has (seen on the shared screen): party Jain Textiles,
// item "Prince-91 (P)", sales ledger "Intra State Sales", agent Jinesh Jain. 1000 m x 75 = 75,000 earns the 2% volume slab.
const products: Domain.TallyProduct[] = [
  { id: 'P1', name: 'Prince-91 (P)', shortNo: 'ST-IGNORED', gstRate: 5, unit: 'Meters', tallyItem: 'Prince-91 (P)' },
];
const order: Domain.TallyOrder = {
  id: 'ORD-TEST-001',
  orderNo: 'ORD-TEST-001',
  status: 'Approved',
  payMode: 'Normal',
  placedAt: DATE,
  customerId: 'C1',
  items: [{ productId: 'P1', qty: 1000, price: 75, lineStatus: 'approved' }],
  delivery: { mode: 'Ready Delivery' },
  transport: 'TEST Transport Co',
  remarks: 'Test order sent from the Centuary app',
  deliveryPlace: 'TEST Godown, Salem',
  timeline: [{ state: 'Approved', at: DATE }],
};
const voucher = D.tallySalesOrder({
  order,
  customer: { business: 'Jain Textiles', address: 'Erode' },
  agent: { name: 'Jinesh Jain' },
  products,
  salesLedger: 'Intra State Sales',
  date: DATE,
});

const files: {
  file: string;
  title: string;
  group: 'Read from Tally' | 'Send to Tally' | 'Check and clean up';
  note: string;
  xml: string;
}[] = [
  {
    file: '01-company.xml',
    title: 'Company details (seller details)',
    group: 'Read from Tally',
    note: 'Feeds the Seller details card on the Tally page.',
    xml: D.tallyCompanyXml(C),
  },
  {
    file: '02-sales-ledgers.xml',
    title: 'Sales ledgers (seller ledger dropdown)',
    group: 'Read from Tally',
    note: 'Ledgers under Sales Accounts. "Intra State Sales" should be in the list.',
    xml: D.tallySalesLedgersXml(C),
  },
  {
    file: '03-stock-items.xml',
    title: 'Stock items (product "Tally item" dropdown)',
    group: 'Read from Tally',
    note: 'Item names must match exactly, e.g. "Prince-91 (P)".',
    xml: D.tallyStockItemsXml(C),
  },
  {
    file: '04-stock-categories.xml',
    title: 'Stock categories (product "Category" dropdown)',
    group: 'Read from Tally',
    note: 'Feeds the Category dropdown on the product form.',
    xml: D.tallyStockCategoriesXml(C),
  },
  {
    file: '05-party-ledgers.xml',
    title: 'Party ledgers',
    group: 'Read from Tally',
    note: 'Customer names in the app must equal a ledger name here, e.g. "Jain Textiles".',
    xml: D.tallyLedgersXml(C),
  },
  {
    file: '06-discover-sales-order-fields.xml',
    title: 'DISCOVER: every field Tally holds on Sales Orders',
    group: 'Read from Tally',
    note: 'Run this first. In the answer find your existing order (1/26-27) and note the exact tag names for Order no., Transporter Name, Delivery Place, Line / Agent Name. If they differ from TALLY_TAGS in packages/domain/src/tally-xml.ts, tell me.',
    xml: D.tallyDiscoverSalesOrdersXml(C),
  },
  {
    file: '10-create-sales-order.xml',
    title: 'Create Sales Order ORD-TEST-001 (what the app sends on approval)',
    group: 'Send to Tally',
    note: 'Tally auto-numbers the voucher. Then open it in Tally: Order no., Transporter Name, Delivery Place, Line / Agent Name and Narration should be filled.',
    xml: D.tallySalesOrderXml(voucher, C),
  },
  {
    file: '11-create-receipt.xml',
    title: 'Create Receipt (a payment recorded in the app)',
    group: 'Send to Tally',
    note: 'Posts Rs. 5,000 from Jain Textiles against reference INV-TEST-1 into the Cash ledger. Change the ledger if you bank differently.',
    xml: D.tallyReceiptXml(
      {
        date: DATE,
        party: 'Jain Textiles',
        bankOrCashLedger: 'Cash',
        amount: 5000,
        invoiceRef: 'INV-TEST-1',
        narration: 'UPI/TEST0001 - recorded in Centuary app',
      },
      C,
    ),
  },
  {
    file: '20-verify-sales-orders.xml',
    title: 'Check: list Sales Orders (is ORD-TEST-001 there?)',
    group: 'Check and clean up',
    note: 'Same request as the discover step. Look for ORD-TEST-001 and the voucher number Tally gave it.',
    xml: D.tallyDiscoverSalesOrdersXml(C),
  },
  {
    file: '21-verify-receipts.xml',
    title: 'Check: list Receipts (is the test receipt there?)',
    group: 'Check and clean up',
    note: 'Receipts entered in Tally come back to the app the same way.',
    xml: D.tallyReceiptsXml(C),
  },
  {
    file: '30-delete-test-sales-order.xml',
    title: 'Clean up: delete the test Sales Order',
    group: 'Check and clean up',
    note: 'Set voucherNo and voucherDate (YYYYMMDD) to what step 20 shows, then run.',
    xml: D.tallyDeleteVoucherXml('Sales Order', '{{voucherNo}}', '2026-10-11T05:00:00.000Z', C).replaceAll(
      '20261011',
      '{{voucherDate}}',
    ),
  },
];

for (const f of files) writeFileSync(join(out, 'xml', f.file), f.xml + '\n');

const groups = ['Read from Tally', 'Send to Tally', 'Check and clean up'] as const;
const request = (f: (typeof files)[number]) => ({
  name: f.title,
  request: {
    method: 'POST',
    header: [{ key: 'Content-Type', value: 'text/xml; charset=utf-8' }],
    body: { mode: 'raw', raw: f.xml, options: { raw: { language: 'xml' } } },
    url: { raw: '{{tallyUrl}}', host: ['{{tallyUrl}}'] },
    description: f.note,
  },
});
const collection = {
  info: {
    name: 'Centuary x TallyPrime',
    description:
      'Test what the Centuary app sends to and reads from TallyPrime. Set the variables (Tally URL and company name) first. Run the folders in order. Written from the standard Tally XML format and not yet run against the client Tally: step "DISCOVER" confirms the field names.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  variable: [
    { key: 'tallyUrl', value: 'http://localhost:9000' },
    { key: 'company', value: 'Century Clothing Demo' },
    { key: 'voucherNo', value: '2/26-27' },
    { key: 'voucherDate', value: '20261011' },
  ],
  item: [
    {
      name: '00 Is Tally reachable? (should say TallyPrime Server is Running)',
      request: { method: 'GET', header: [], url: { raw: '{{tallyUrl}}', host: ['{{tallyUrl}}'] } },
    },
    ...groups.map((g) => ({ name: g, item: files.filter((f) => f.group === g).map(request) })),
  ],
};
writeFileSync(join(out, 'centuary-tally.postman_collection.json'), JSON.stringify(collection, null, 2) + '\n');

const sh = `#!/usr/bin/env bash
# Test what the Centuary app sends to / reads from TallyPrime, from the terminal.
#   TALLY_URL=http://192.168.1.20:9000 COMPANY="Century Clothing Demo" ./tally-curl.sh <step>
# Steps: ping company sales-ledgers stock-items stock-categories party-ledgers discover create-order create-receipt
#        verify-orders verify-receipts delete-order (needs VOUCHER_NO and VOUCHER_DATE=YYYYMMDD)
set -euo pipefail
cd "$(dirname "$0")"
TALLY_URL="\${TALLY_URL:-http://localhost:9000}"
COMPANY="\${COMPANY:-Century Clothing Demo}"
step="\${1:-ping}"
case "$step" in
  ping) curl -s "$TALLY_URL"; echo; exit 0 ;;
  company) f=01-company ;;
  sales-ledgers) f=02-sales-ledgers ;;
  stock-items) f=03-stock-items ;;
  stock-categories) f=04-stock-categories ;;
  party-ledgers) f=05-party-ledgers ;;
  discover) f=06-discover-sales-order-fields ;;
  create-order) f=10-create-sales-order ;;
  create-receipt) f=11-create-receipt ;;
  verify-orders) f=20-verify-sales-orders ;;
  verify-receipts) f=21-verify-receipts ;;
  delete-order) f=30-delete-test-sales-order ;;
  *) echo "unknown step: $step"; exit 1 ;;
esac
# Fill the {{placeholders}}; the company name is XML-escaped, so "A & B Textiles" is safe
body=$(COMPANY="$COMPANY" VOUCHER_NO="\${VOUCHER_NO:-}" VOUCHER_DATE="\${VOUCHER_DATE:-}" perl -pe 'BEGIN { sub esc { my $s = shift; my $q = chr(39); $s =~ s/&/&amp;/g; $s =~ s/</&lt;/g; $s =~ s/>/&gt;/g; $s =~ s/"/&quot;/g; $s =~ s/$q/&apos;/g; return $s } } s/[{][{]company[}][}]/esc($ENV{COMPANY})/ge; s/[{][{]voucherNo[}][}]/esc($ENV{VOUCHER_NO})/ge; s/[{][{]voucherDate[}][}]/esc($ENV{VOUCHER_DATE})/ge;' "xml/$f.xml")
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
curl -s -X POST "$TALLY_URL" -H 'Content-Type: text/xml; charset=utf-8' --data-binary "$body" -o "$tmp"
# Tally often answers in UTF-16; show it as text either way
if [ "$(head -c2 "$tmp" | xxd -p)" = "fffe" ]; then iconv -f UTF-16 -t UTF-8 "$tmp"; else cat "$tmp"; fi
echo
`;
writeFileSync(join(out, 'tally-curl.sh'), sh, { mode: 0o755 });
console.log(`docs/tally — ${files.length} XML requests, Postman collection, curl script`);
console.log('narration:', voucher.narration);
