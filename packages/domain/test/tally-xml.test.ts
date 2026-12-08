import { describe, expect, it } from 'vitest';
import * as D from '../src/index.js';

const DATE = '2026-10-11T05:00:00.000Z';
const products: D.TallyProduct[] = [
  { id: 'P1', name: 'Prince-91 (P)', shortNo: 'ST-NEVER-SENT', gstRate: 5, unit: 'Meters', tallyItem: 'Prince-91 (P)' },
];
const order: D.TallyOrder = {
  id: 'ORD-9',
  orderNo: 'ORD-9',
  status: 'Approved',
  payMode: 'Normal',
  placedAt: DATE,
  customerId: 'C1',
  items: [{ productId: 'P1', qty: 1000, price: 75, lineStatus: 'approved' }],
  delivery: { mode: 'Ready Delivery' },
  transport: 'Kataria Transport & Co <test>',
  remarks: 'Pack "carefully"',
  timeline: [{ state: 'Approved', at: DATE }],
};
const voucher = D.tallySalesOrder({
  order,
  customer: { business: 'Jain Textiles', address: '5 Mill Rd, Salem' },
  agent: { name: 'Jinesh Jain' },
  products,
  salesLedger: 'Intra State Sales',
  date: DATE,
});

describe('tally xml', () => {
  it('dates are YYYYMMDD in IST, including just after midnight there', () => {
    expect(D.tallyDate(DATE)).toBe('20261011');
    expect(D.tallyDate('2026-10-10T18:30:00Z')).toBe('20261011');
    expect(D.tallyDate('2026-10-10T18:29:59Z')).toBe('20261010');
  });

  it('escapes anything that would break the XML', () => {
    expect(D.xmlEscape(`a&b<c>"d"'e'`)).toBe('a&amp;b&lt;c&gt;&quot;d&quot;&apos;e&apos;');
    const xml = D.tallySalesOrderXml(voucher, 'Century Clothing Demo');
    expect(xml).toContain('Kataria Transport &amp; Co &lt;test&gt;');
    expect(xml).toContain('Pack &quot;carefully&quot;');
    expect(xml).not.toContain('<test>');
  });

  it('a sales order carries the order number, dispatch details, narration and the linked item, never the short number', () => {
    const xml = D.tallySalesOrderXml(voucher, 'Century Clothing Demo');
    expect(xml).toContain('VCHTYPE="Sales Order" ACTION="Create"');
    expect(xml).toContain(`<${D.TALLY_TAGS.reference}>ORD-9</${D.TALLY_TAGS.reference}>`);
    expect(xml).toContain(`<${D.TALLY_TAGS.orderNo}>ORD-9</${D.TALLY_TAGS.orderNo}>`);
    expect(xml).toContain(`<${D.TALLY_TAGS.transporterName}>`);
    expect(xml).toContain(`<${D.TALLY_TAGS.deliveryPlace}>5 Mill Rd, Salem</${D.TALLY_TAGS.deliveryPlace}>`);
    expect(xml).toContain(`<${D.TALLY_TAGS.lineAgentName}>Jinesh Jain</${D.TALLY_TAGS.lineAgentName}>`);
    expect(xml).toContain('<NARRATION>Delivery: Ready Delivery | Transport:');
    expect(xml).not.toContain('Volume discount');
    expect(xml).not.toContain('Rs.');
    expect(xml).toContain('<STOCKITEMNAME>Prince-91 (P)</STOCKITEMNAME>');
    expect(xml).toContain('<LEDGERNAME>Intra State Sales</LEDGERNAME>');
    expect(xml).toContain('<RATE>75.00/Mtr</RATE>');
    expect(xml).toContain('<ACTUALQTY> 1000.00 Mtr</ACTUALQTY>');
    expect(xml).not.toContain('ST-NEVER-SENT');
  });

  it('the due date follows the order: scheduled dispatch, else expected delivery, else the order date', () => {
    expect(voucher.dueDate).toBe(DATE);
    const sched = D.tallySalesOrder({
      order: { ...order, delivery: { mode: 'Scheduled Delivery', date: '2026-11-05' }, expectedDelivery: '2026-11-20' },
      customer: null,
      products,
      salesLedger: 'S',
      date: DATE,
    });
    expect(D.tallySalesOrderXml(sched, 'C')).toContain('<ORDERDUEDATE>20261105</ORDERDUEDATE>');
    const expected = D.tallySalesOrder({
      order: { ...order, expectedDelivery: '2026-11-20' },
      customer: null,
      products,
      salesLedger: 'S',
      date: DATE,
    });
    expect(D.tallySalesOrderXml(expected, 'C')).toContain('<ORDERDUEDATE>20261120</ORDERDUEDATE>');
  });

  it('leaves the voucher number out so Tally auto-numbers, and sends it when the app numbers it', () => {
    expect(D.tallySalesOrderXml(voucher, 'C')).not.toContain('<VOUCHERNUMBER>');
    expect(D.tallySalesOrderXml({ ...voucher, voucherNo: D.tallyVoucherNo(1, DATE) }, 'C')).toContain(
      '<VOUCHERNUMBER>1/26-27</VOUCHERNUMBER>',
    );
  });

  it('a blank transporter or agent is left out rather than sent empty', () => {
    const xml = D.tallySalesOrderXml(
      { ...voucher, dispatchDetails: { transporterName: '', deliveryPlace: 'X', lineAgentName: '' } },
      'C',
    );
    expect(xml).not.toContain(`<${D.TALLY_TAGS.transporterName}>`);
    expect(xml).not.toContain(`<${D.TALLY_TAGS.lineAgentName}>`);
    expect(xml).toContain(`<${D.TALLY_TAGS.deliveryPlace}>X</${D.TALLY_TAGS.deliveryPlace}>`);
  });

  it('a receipt credits the party, debits the bank or cash ledger, and the two sides balance', () => {
    const xml = D.tallyReceiptXml(
      {
        date: DATE,
        party: 'Jain Textiles',
        bankOrCashLedger: 'Cash',
        amount: 5000,
        invoiceRef: 'INV-1',
        narration: 'UPI/1',
      },
      'C',
    );
    expect(xml).toContain('VCHTYPE="Receipt"');
    expect(xml).toContain('<AMOUNT>5000.00</AMOUNT>');
    expect(xml).toContain('<AMOUNT>-5000.00</AMOUNT>');
    expect(xml).toContain('<BILLTYPE>Agst Ref</BILLTYPE>');
  });

  it('delete targets one voucher by number and date', () => {
    const xml = D.tallyDeleteVoucherXml('Sales Order', '2/26-27', DATE, 'C');
    expect(xml).toContain('ACTION="Delete"');
    expect(xml).toContain('TAGVALUE="2/26-27"');
    expect(xml).toContain('DATE="20261011"');
  });

  it('every read request names the company', () => {
    for (const make of [
      D.tallyCompanyXml,
      D.tallySalesLedgersXml,
      D.tallyLedgersXml,
      D.tallyStockItemsXml,
      D.tallyStockCategoriesXml,
      D.tallyDiscoverSalesOrdersXml,
      D.tallyReceiptsXml,
    ])
      expect(make('Century & Co')).toContain('<SVCURRENTCOMPANY>Century &amp; Co</SVCURRENTCOMPANY>');
  });
});
