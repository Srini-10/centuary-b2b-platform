import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { PushReceipt, PushSalesOrder, PushStockItem } from '@cz/contracts';
import { DISPATCH_TAGS, esc, missingLedgers, receiptXml, salesOrderCancelXml, salesOrderXml, stockCategoryXml, stockItemXml } from './tally-xml.ts';
import { find, parseXml } from './xml.ts';

// Every opened element is closed in order: the parts of the XML Tally would refuse if they were wrong.
function wellFormed(xml: string) {
  const stack: string[] = [];
  for (const [, closing, name, , selfClosing] of xml.matchAll(/<(\/?)([\w.:-]+)((?:\s+[\w.:-]+\s*=\s*"[^"]*")*)\s*(\/?)>/g)) {
    if (selfClosing) continue;
    if (closing) assert.equal(stack.pop(), name, `unexpected </${name}>`);
    else stack.push(name!);
  }
  assert.deepEqual(stack, [], 'unclosed elements');
}
const value = (xml: string, name: string) => find(parseXml(xml), name)[0]?.text;

const so: PushSalesOrder = {
  ref: 'ORD-1043',
  date: '2026-10-11',
  dueDate: '',
  party: 'Jain Textiles',
  address: ['Shop 12', 'Bazaar Street'],
  state: 'Tamil Nadu',
  pin: '638001',
  gstin: '33AABCT1332L1Z1',
  narration: 'Delivery: Ready Delivery | Transport: KPN Travels & Co | Volume discount (2%): Rs. 1,500',
  transporter: 'KPN Travels & Co',
  deliveryPlace: 'Godown, 7 Mill Road, Salem',
  agent: 'Jinesh Jain',
  lines: [{ item: 'Prince-91 (P)', qty: 1000, unit: 'Mtr', rate: 75, amount: 75000 }],
  salesLedger: 'Intra State Sales',
  discountLedger: 'Trade Discount',
  cgstLedger: 'Output CGST',
  sgstLedger: 'Output SGST',
  igstLedger: 'IGST Output',
  discount: 1500,
  cgst: 1837.5,
  sgst: 1837.5,
  igst: 0,
  total: 77175,
};

describe('Sales Order voucher', () => {
  it('carries the ORD number as the order reference, the dispatch details and the narration', () => {
    const xml = salesOrderXml(so);
    wellFormed(xml);
    assert.equal(value(xml, 'REFERENCE'), 'ORD-1043');
    assert.equal(value(xml, 'BASICORDERREF'), undefined);
    assert.equal(value(xml, DISPATCH_TAGS.transporter), 'KPN Travels & Co');
    assert.equal(value(xml, DISPATCH_TAGS.deliveryPlace), 'Godown, 7 Mill Road, Salem');
    assert.equal(value(xml, DISPATCH_TAGS.agent), 'Jinesh Jain');
    assert.equal(value(xml, 'NARRATION'), so.narration);
    assert.ok(xml.includes('KPN Travels &amp; Co'), 'text is escaped');
    assert.equal(value(xml, 'STOCKITEMNAME'), 'Prince-91 (P)');
  });

  it('leaves blank dispatch details out instead of clearing what Tally has', () => {
    const xml = salesOrderXml({ ...so, transporter: '', agent: '  ' });
    wellFormed(xml);
    assert.equal(find(parseXml(xml), DISPATCH_TAGS.transporter).length, 0);
    assert.equal(find(parseXml(xml), DISPATCH_TAGS.agent).length, 0);
    assert.equal(value(xml, DISPATCH_TAGS.deliveryPlace), 'Godown, 7 Mill Road, Salem');
  });

  it('matches buyer and consignee fields 1-for-1 so Tally hides Consignee when F12 toggle is No', () => {
    const xml = salesOrderXml({
      ...so,
      address: ['Plot 14, Textile Park', 'Industrial Area'],
      state: 'Tamil Nadu',
      pin: '638052',
      gstin: '33AAACZ1234A1Z5',
    });
    wellFormed(xml);
    assert.equal(value(xml, 'PARTYNAME'), 'Jain Textiles');
    assert.equal(value(xml, 'PARTYMAILINGNAME'), 'Jain Textiles');
    assert.equal(value(xml, 'BASICBUYERNAME'), 'Jain Textiles');
    assert.equal(value(xml, 'CONSIGNEEMAILINGNAME'), 'Jain Textiles');
    assert.equal(value(xml, 'STATENAME'), 'Tamil Nadu');
    assert.equal(value(xml, 'CONSIGNEESTATENAME'), 'Tamil Nadu');
    assert.equal(value(xml, 'PARTYPINCODE'), '638052');
    assert.equal(value(xml, 'CONSIGNEEPINCODE'), '638052');
    assert.equal(value(xml, 'PARTYGSTIN'), '33AAACZ1234A1Z5');
    assert.equal(value(xml, 'CONSIGNEEGSTIN'), '33AAACZ1234A1Z5');
    assert.equal(value(xml, 'ADDRESS'), 'Plot 14, Textile Park');
    assert.equal(value(xml, 'BASICBUYERADDRESS'), 'Plot 14, Textile Park');
    assert.equal(value(xml, 'CONSIGNEECOUNTRYNAME'), 'India');
  });

  it('numbers the Sales Order voucher on Create to match the Order No.', () => {
    const xml = salesOrderXml(so);
    wellFormed(xml);
    assert.equal(value(xml, 'VOUCHERNUMBER'), 'ORD-1043');
  });

  it('writes Tally ♦ Any batch prefix (&#4; Any) on batch allocations', () => {
    const xml = salesOrderXml(so);
    assert.match(xml, /<BATCHNAME>&#4; Any<\/BATCHNAME>/);
  });

  it('alters the Sales Order Tally already has, naming its voucher number and GUID', () => {
    const xml = salesOrderXml(so, 'Alter', { guid: '5f0c2a5e', masterId: 1204, alterId: 8841, number: 'SO/26-27/0009', date: '2026-10-08' });
    wellFormed(xml);
    assert.match(xml, /ACTION="Alter"/);
    assert.match(xml, /DATE="08-Oct-2026"/);
    assert.match(xml, /TAGNAME="Voucher Number" TAGVALUE="SO\/26-27\/0009"/);
    assert.equal(value(xml, 'VOUCHERNUMBER'), 'SO/26-27/0009');
    assert.equal(value(xml, 'GUID'), '5f0c2a5e');
    assert.equal(value(xml, 'MASTERID'), '1204');
    assert.equal(value(xml, 'ALTERID'), '8841');
    assert.equal(value(xml, 'REFERENCE'), 'ORD-1043');
  });

  it('cancels a Sales Order by naming it the way an alteration does, with no lines of its own', () => {
    const xml = salesOrderCancelXml({ guid: '5f0c2a5e', masterId: 1204, alterId: 8841, number: 'SO/26-27/0009', date: '2026-10-08' });
    wellFormed(xml);
    assert.match(xml, /ACTION="Cancel"/);
    assert.match(xml, /VCHTYPE="Sales Order"/);
    assert.match(xml, /DATE="08-Oct-2026"/);
    assert.match(xml, /TAGNAME="Voucher Number" TAGVALUE="SO\/26-27\/0009"/);
    assert.equal(value(xml, 'VOUCHERNUMBER'), 'SO/26-27/0009');
    assert.equal(value(xml, 'GUID'), '5f0c2a5e');
    assert.equal(find(parseXml(xml), 'ALLINVENTORYENTRIES.LIST').length, 0);
  });
});

const item: PushStockItem = { name: 'Prince-91 (P)', alias: '', partNo: '', sortNo: 'S-17', width: '91', reorder: '', group: 'Cotton', category: 'Poplin', unit: 'Mtr', gstRate: 5, hsn: '', rate: 0, priceLevel: '', batchEnabled: false, description: '' };

describe('Stock item', () => {
  it('files the item under its stock category and sends its Sort no. and Width to their own Tally fields', () => {
    const xml = stockItemXml('Create', 'Prince-91 (P)', item);
    wellFormed(xml);
    assert.equal(value(xml, 'CATEGORY'), 'Poplin');
    assert.equal(value(xml, 'SORTNO'), 'S-17');
    assert.equal(value(xml, 'DIMENSION'), '91');
    assert.equal(value(xml, 'PARENT'), 'Cotton');
    assert.equal(value(xml, 'ISBATCHWISEON'), 'No');
    // Part No. belongs to the accountant: the platform's Sort no. never goes there.
    assert.equal(find(parseXml(xml), 'PARTNO').length, 0);
  });

  it('sets ISBATCHWISEON to Yes when batchEnabled is true', () => {
    const xml = stockItemXml('Create', 'Prince-91 (P)', { ...item, batchEnabled: true });
    wellFormed(xml);
    assert.equal(value(xml, 'ISBATCHWISEON'), 'Yes');
  });

  it('never sends a short number: with no alias the item has only its own name', () => {
    const names = find(parseXml(stockItemXml('Create', 'Prince-91 (P)', item)), 'NAME.LIST')[0]!.children.map((n) => n.text);
    assert.deepEqual(names, ['Prince-91 (P)']);
  });

  it('leaves the category, Part No., Sort No. and Dimension out when blank', () => {
    const xml = stockItemXml('Alter', 'Prince-91 (P)', { ...item, category: '', partNo: '', sortNo: '', width: '' });
    assert.equal(find(parseXml(xml), 'CATEGORY').length, 0);
    assert.equal(find(parseXml(xml), 'PARTNO').length, 0);
    assert.equal(find(parseXml(xml), 'SORTNO').length, 0);
    assert.equal(find(parseXml(xml), 'DIMENSION').length, 0);
  });
});

describe('Stock category', () => {
  it('is a master of its own name, addressed by the name Tally holds it under', () => {
    const xml = stockCategoryXml('Create', 'Poplin', { name: 'Poplin' });
    wellFormed(xml);
    assert.equal(xml.startsWith('<STOCKCATEGORY NAME="Poplin" ACTION="Create">'), true);
    assert.equal(value(xml, 'NAME'), 'Poplin');
  });
});

const receipt: PushReceipt = { ref: 'UPI/774102239', date: '2026-10-11', party: 'Jain Textiles', ledger: 'Bank', amount: 5000, invoice: 'INV-8803', narration: 'UPI UPI/774102239 — recorded in the platform' };

describe('Receipt voucher', () => {
  it('credits the party against the invoice and debits the bank or cash ledger for the same amount', () => {
    const xml = receiptXml(receipt);
    wellFormed(xml);
    const entries = find(parseXml(xml), 'ALLLEDGERENTRIES.LIST');
    assert.equal(entries.length, 2);
    assert.deepEqual(entries.map((e) => find(e, 'AMOUNT')[0]!.text), ['5000', '-5000']);
    assert.equal(value(xml, 'BILLTYPE'), 'Agst Ref');
    assert.equal(find(parseXml(xml), 'BILLALLOCATIONS.LIST')[0]!.children.find((c) => c.name === 'NAME')?.text, 'INV-8803');
    assert.equal(entries[1]!.children.find((c) => c.name === 'LEDGERNAME')?.text, 'Bank');
  });
});

describe('Missing ledgers Tally names', () => {
  it('files the tax ledgers a refused Sales Order names under their Tally groups', () => {
    const xml = salesOrderXml(so);
    assert.deepEqual(missingLedgers(["Ledger 'Output CGST' does not exist!", "Ledger 'Output SGST' does not exist!"], xml), [
      { name: 'Output CGST', parent: 'Duties & Taxes' },
      { name: 'Output SGST', parent: 'Duties & Taxes' },
    ]);
  });

  it('leaves the party and any ledger the voucher does not name to the platform and the office', () => {
    const xml = salesOrderXml(so);
    assert.deepEqual(missingLedgers(["Ledger 'Jain Textiles' does not exist!", "Ledger 'Sales' does not exist!"], xml), []);
  });

  it('reports a ledger whose name gives no group instead of guessing one', () => {
    const xml = receiptXml({ ...receipt, ledger: 'HDFC Current A/c' });
    assert.deepEqual(missingLedgers(["Ledger 'HDFC Current A/c' does not exist!"], xml), [{ name: 'HDFC Current A/c', parent: null }]);
  });
});

describe('XML character encoding and numeric entities', () => {
  it('escapes Unicode em dash to numeric character reference and round-trips cleanly', () => {
    const rawAddress = '14 Avinashi Road, Tirupur – 641603';
    const escaped = esc(rawAddress);
    // Escaped string is 100% 7-bit ASCII
    assert.equal(escaped, '14 Avinashi Road, Tirupur &#8211; 641603');
    assert.match(escaped, /^[\x00-\x7F]*$/);

    // In salesOrderXml, address carries the numeric entity
    const xml = salesOrderXml({ ...so, address: [rawAddress] });
    wellFormed(xml);
    assert.ok(xml.includes('<ADDRESS>14 Avinashi Road, Tirupur &#8211; 641603</ADDRESS>'));

    // When read back by XML parser, decodes back into the exact Unicode character
    const parsedNode = parseXml(xml);
    const parsedAddr = find(parsedNode, 'ADDRESS')[0]?.text;
    assert.equal(parsedAddr, rawAddress);
  });
});
