import { describe, expect, it } from 'vitest';
import * as D from '../src/index.js';
import { DAY, NOW, loadPrototype, toItem, toOrder, toProduct, toSlip } from '../scripts/prototype.ts';

const { Z, lakh, greeting, INRc } = loadPrototype();
const db = Z.makeDb();
const products = db.products.map(toProduct);
const orders = db.orders.map(toOrder);
const slips = db.packingSlips.map(toSlip);
const plain = (value: unknown) => JSON.parse(JSON.stringify(value));
const orderOf = (inv: any) => db.orders.find((o: any) => o.id === inv.orderId || o.orderNo === inv.orderId);

describe('pricing matches the prototype', () => {
  it('calcTotals and withProforma for every order, as placed and as a cart', () => {
    for (const o of db.orders) {
      const cart = o.items.map((it: any) => ({ ...it, lineStatus: 'approved' }));
      for (const items of [o.items, cart]) {
        const expected = Z.calcTotals(db, items);
        const totals = D.calcTotals(items.map(toItem), products);
        expect(totals.subtotal).toBe(expected.subtotal);
        expect(totals.discountPct).toBe(0);
        expect(totals.discount).toBe(0);
        expect(totals.taxable).toBe(totals.subtotal);
        for (const pct of [0, 5, 7, 9]) {
          const pf = D.withProforma(totals, pct);
          expect(pf.proformaPct).toBe(pct);
          expect(pf.proformaDiscount).toBe(0);
          expect(pf.total).toBe(totals.total);
        }
      }
    }
  });

  it('documented cart example: P1 500 m + P13 600 m (zero hardcoded discountPct)', () => {
    const items = [
      { productId: 'P1', qty: 500, price: 118 },
      { productId: 'P13', qty: 600, price: 198 },
    ];
    const totals = D.calcTotals(items, products);
    expect(totals.discountPct).toBe(0);
    expect(totals.discount).toBe(0);
    expect(totals.total).toBe(195006);
    expect(D.withProforma(totals, 5).total).toBe(195006);
  });

  it('proforma offers and cut metres', () => {
    for (const subtotal of [0, 59999, 60000, 100000, 119999, 120000, 249999, 250000, 300000, 600000]) {
      expect(D.proformaOfferFor<D.ProformaOffer>(db.proformaOffers, subtotal)?.id ?? null).toBe(Z.proformaOfferFor(db, subtotal)?.id ?? null);
    }
    for (const [cut, piece] of [[4, 30], [4, 32.5], [0, 30], [3, null], ['2.5', '12.4']] as const)
      expect(D.metresFor(cut, piece)).toBe(Z.metresFor(cut, piece));
  });
});

describe('packing and invoicing match the prototype', () => {
  it('slip, sort and order totals', () => {
    for (const [i, s] of db.packingSlips.entries()) {
      expect(D.slipTotals(slips[i]!)).toEqual(Z.slipTotals(s));
      for (const [j, q] of s.qualities.entries()) expect(D.sortTotals(slips[i]!.qualities[j]!)).toEqual(plain(Z.sortTotals(q)));
    }
    for (const o of db.orders) expect(D.orderPacked(slips.filter((s: any) => s.orderId === o.id))).toEqual(Z.orderPacked(db, o.id));
  });

  it('quality prefill and quality-to-line matching', () => {
    for (const [i, o] of db.orders.entries()) {
      const expected = plain(Z.qualitiesForOrder(db, o)).map((q: any) => ({ ...q, rate: q.rate === '' ? null : q.rate }));
      expect(D.qualitiesForOrder(orders[i]!, products)).toEqual(expected);
    }
    for (const [i, s] of db.packingSlips.entries()) {
      const o = db.orders.find((x: any) => x.id === s.orderId);
      const mapped = toOrder(o);
      for (const [j, q] of s.qualities.entries()) {
        const line = D.lineForQuality(mapped, products, slips[i]!.qualities[j]!);
        const expected = Z.lineForQuality(db, o, q);
        expect(line ? mapped.items.indexOf(line) : -1).toBe(expected ? o.items.indexOf(expected) : -1);
      }
    }
  });

  it('invoice rows and figures for every seeded invoice and every per-slip office copy', () => {
    const copies = db.packingSlips
      .filter((s: any) => s.status === 'Completed')
      .map((s: any) => ({ ...db.invoices.find((i: any) => i.orderId === s.orderId), id: `COPY-${s.id}`, slipId: s.id, orderId: s.orderId, proformaPct: 0 }));
    for (const inv of [...db.invoices, ...copies]) {
      const o = orderOf(inv);
      const port = D.invoiceFigures(inv, { order: o ? toOrder(o) : null, slips, products });
      const expected = Z.invoiceFigures(db, inv);
      expect(port.rows).toEqual(plain(expected.rows));
      expect(port.goods).toBe(D.round2(expected.goodsExact));
      expect(port.discountPct).toBe(port.fromPacking ? 0 : inv.discountPct);
      expect(port.discount).toBe(0);
      expect(port.proformaDiscount).toBe(0);
    }
  });
});

describe('parties and reminders match the prototype', () => {
  it('agent received value', () => {
    for (const a of db.agents) expect(D.agentReceived(a.id, db.customers, db.invoices)).toEqual(Z.agentReceived(db, a.id));
  });

  it('late payments, average days and top products', () => {
    for (const c of db.customers) {
      expect(D.latePaymentCount(c.id, db.invoices, 30, NOW)).toBe(Z.latePaymentCount(db, c.id));
      expect(D.avgPaymentDays(c.id, db.invoices)).toBe(Z.avgPaymentDays(db, c.id));
      expect(D.topProductsFor(c.id, orders, products)).toEqual(plain(Z.topProductsFor(db, c.id)));
    }
  });

  it('payment reminders across time', () => {
    for (const inv of db.invoices)
      for (const now of [NOW, NOW - 40 * DAY, NOW - 60 * DAY, NOW - 70 * DAY, NOW - 90 * DAY])
        expect(D.reminderFor(inv, 30, now)).toEqual(plain(Z.reminderFor(db, inv, now)));
  });
});

describe('formatting and flow match the prototype', () => {
  it('money', () => {
    for (const n of [0, 0.4, 5, 999, 1000, 12345, 59999, 99999, 100000, 150000, 1245800, 9999999, 10000000, 16005000, -52000.5]) {
      expect(D.INR(n)).toBe((n < 0 ? '−₹' : '₹') + D.inr2(Math.abs(n)));
      if (n >= 100000) {
        expect(D.INRc(n)).toBe(INRc(n));
        expect(D.lakh(n)).toBe(lakh(n));
      } else if (n >= 0) {
        expect(D.INRc(n)).toBe(D.INR(n));
        expect(D.lakh(n)).toBe(lakh(n));
      }
    }
    for (const n of [0, 12.5, 12345.5, 1234567.25]) expect(D.formatNumber(n)).toBe(n.toLocaleString('en-IN'));
  });

  it('dates, times and greetings in IST', () => {
    const start = Date.parse('2026-01-01T00:00:00Z');
    for (let t = start; t < start + 365 * DAY; t += 13 * DAY + 3 * 3600000 + 17 * 60000) {
      const iso = new Date(t).toISOString();
      expect(D.fmtDate(iso)).toBe(Z.fmtDate(iso));
      expect(D.fmtDT(iso)).toBe(Z.fmtDT(iso));
      expect(D.fmtDayMonth(iso)).toBe(new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
      expect(D.fmtShortDate(iso)).toBe(new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }));
      expect(D.istDate(iso)).toBe(new Date(t).toLocaleDateString('en-CA'));
      expect(D.todayLine(iso)).toBe(Z.todayLine(new Date(t)));
      expect(D.greeting(iso)).toBe(greeting(new Date(t)));
    }
  });

  it('seller letterhead', () => {
    expect(D.SELLER).toEqual(plain(Z.SELLER));
  });

  it('GST state codes and the Tally error kinds of two-way sync', () => {
    expect(D.gstStateCode('33AABFS1429B1Z5')).toBe('33');
    expect(D.stateNameFor('33AABFS1429B1Z5')).toBe('Tamil Nadu');
    expect(D.stateNameFor('29AAACB1234C1Z1')).toBe('Karnataka');
    expect(D.gstStateCode('')).toBeNull();
    expect(D.stateNameFor('99XYZ')).toBe('');
    expect(D.TALLY_ERROR_KINDS).toEqual(expect.arrayContaining(['ledger', 'stock_group', 'stock_item', 'sales_order', 'conflict']));
  });

  it('order flow helpers', () => {
    for (const s of D.ORDER_STATUSES) expect(D.nextStates(s)).toEqual(plain(Z.nextStates(s)));
    for (const o of db.orders) {
      expect(D.flowFor(o.payMode)).toEqual(plain(Z.flowFor(o)));
      expect(D.orderRef(o)).toBe(Z.orderRef(o));
      expect(D.requestNo(o)).toBe(Z.requestNo(o));
    }
  });
});

describe('tally hand-off matches the prototype', () => {
  const tallyProducts = db.products.map((p: any) => ({ ...toProduct(p), unit: p.units === 'Kgs' ? 'Kgs' : 'Meters', tallyItem: p.tallyItem }));
  const agentOf = (o: any) => (o.agentId ? db.agents.find((a: any) => a.id === o.agentId) : null);
  const customerOf = (o: any) => db.customers.find((c: any) => c.id === o.customerId);
  const tallyOrder = (o: any) => ({ ...toOrder(o), status: o.status, payMode: o.payMode, placedAt: o.placedAt, timeline: o.timeline, delivery: o.delivery, expectedDelivery: o.expectedDelivery, transport: o.transport, remarks: o.remarks, deliveryPlace: o.deliveryPlace });

  it('financial year and voucher number, either side of 1 April IST', () => {
    for (const at of ['2026-03-31T18:29:59Z', '2026-03-31T18:30:00Z', '2026-09-27T06:30:00Z', '2027-03-31T18:29:59Z', '2027-03-31T18:30:00Z', '2026-01-01T00:00:00Z']) {
      expect(D.tallyFY(at)).toBe(Z.tallyFY(at));
      expect(D.tallyVoucherNo(7, at)).toBe(Z.tallyVoucherNo(7, at));
    }
    expect(D.tallyVoucherNo(1, '2026-10-11T05:00:00Z')).toBe('1/26-27');
    expect(D.tallyFY('2026-03-31T18:29:59Z')).toBe('25-26');
  });

  it('only approved orders are pushable, in every status', () => {
    for (const o of db.orders) expect(D.tallyPushable(tallyOrder(o))).toBe(Z.tallyPushable(o));
    for (const status of D.ORDER_STATUSES)
      for (const payMode of D.PAY_MODES) {
        const o = { ...db.orders[0], status, payMode };
        expect(D.tallyPushable(tallyOrder(o))).toBe(Z.tallyPushable(o));
      }
    const pending = tallyOrder(db.orders.find((o: any) => o.status === 'Pending Approval'));
    expect(D.tallyPushable(pending)).toBe(false);
    expect(D.tallyPushable({ ...pending, status: 'Approved' })).toBe(true);
    expect(D.tallyPushable({ ...pending, status: 'Approved', items: pending.items.map((it: any) => ({ ...it, lineStatus: 'rejected' })) })).toBe(false);
  });

  it('narration and the sales order payload for every order', () => {
    for (const o of db.orders) {
      const live = o.items.filter((it: any) => it.lineStatus !== 'rejected');
      const base = D.calcTotals(live.map(toItem), products);
      const baseFig = o.proforma && o.payMode === 'Proforma' ? D.withProforma(base, o.proforma.pct) : D.withProforma(base, 0);
      const fig = { ...baseFig, ...(o.proforma && o.payMode === 'Proforma' ? { proformaLabel: o.proforma.label } : {}) };
      const narr = D.tallyNarration(o, fig);
      expect(narr.text).not.toMatch(/:\s*Rs\./);
      expect(D.tallyTransporter(o)).toBe(Z.tallyTransporter(o));
      const date = '2026-09-01T05:00:00.000Z';
      const actual = D.tallySalesOrder({ order: tallyOrder(o), customer: customerOf(o), agent: agentOf(o), products: tallyProducts, salesLedger: db.tally.salesLedger, voucherNo: '3/26-27', date });
      expect(actual.narration).toBe(narr.text);
    }
  });

  it('the proforma order carries transport, remarks, and created offer names in the narration without hardcoded volume slabs', () => {
    const o = db.orders.find((x: any) => x.id === 'ORD-1042');
    const v = D.tallySalesOrder({
      order: {
        ...tallyOrder(o),
        discount: { pct: 3, label: 'Bulk Buyer Slab' },
        proforma: { pct: 5, label: 'Proforma Advance' },
      },
      customer: customerOf(o),
      agent: agentOf(o),
      products: tallyProducts,
      salesLedger: 'Intra State Sales',
    });
    expect(v.voucherType).toBe('Sales Order');
    expect(v.voucherNo).toBeNull();
    expect(v.orderNo).toBe('ORD-1042');
    expect(v.dispatchDetails).toEqual({ transporterName: "Customer's own transporter", deliveryPlace: '31 Texvalley Market Rd, Erode – 638012', lineAgentName: 'Ramesh Kumar' });
    expect(v.narration).toContain("Transport: Customer's own transporter");
    expect(v.narration).toContain('Customer remarks: Please pack in 2 rolls of 350 m each.');
    expect(v.narration).toContain('Bulk Buyer Slab (3%)');
    expect(v.narration).toContain('Proforma Advance (5%)');
    expect(v.narration).not.toContain('Rs.');
  });

  it('rejected lines never go to Tally, and a carrier-less transport leaves the transporter blank', () => {
    const o = tallyOrder(db.orders.find((x: any) => x.status === 'Approved'));
    const items = [...o.items, { ...o.items[0]!, productId: 'P2', lineStatus: 'rejected' as const }];
    const v = D.tallySalesOrder({ order: { ...o, items, transport: 'Customer pickup at mill' }, customer: { business: 'X', address: '5 Mill Rd, Salem' }, products: tallyProducts, salesLedger: 'S' });
    expect(v.items).toHaveLength(o.items.filter((it: any) => it.lineStatus !== 'rejected').length);
    expect(v.dispatchDetails.transporterName).toBe('');
    expect(v.narration).toContain('Transport: Customer pickup at mill');
  });

  it('a product with no Tally item holds the order back; a direct party has no agent name', () => {
    const o = tallyOrder(db.orders.find((x: any) => x.status === 'Approved'));
    for (const x of db.orders) expect(D.tallyUnlinked(tallyOrder(x), tallyProducts)).toEqual(Z.tallyUnlinked(db, x));
    expect(D.tallyUnlinked(o, tallyProducts)).toEqual([]);
    const unlinked = tallyProducts.map((p: any) => ({ ...p, tallyItem: '' }));
    expect(D.tallyUnlinked(o, unlinked).length).toBeGreaterThan(0);
    const linked = tallyProducts.map((p: any) => ({ ...p, tallyItem: 'Prince-91 (P)' }));
    const v = D.tallySalesOrder({ order: o, customer: { business: 'X', address: '5 Mill Rd, Salem' }, agent: null, products: linked, salesLedger: 'S' });
    expect(v.dispatchDetails.lineAgentName).toBe('');
    expect(v.items.every((i) => i.stockItem === 'Prince-91 (P)')).toBe(true);
  });

  it('delivery place is the one typed on the order, else the party address', () => {
    const o = tallyOrder(db.orders.find((x: any) => x.status === 'Approved'));
    const customer = { business: 'X', address: '5 Mill Rd, Salem' };
    const run = (order: any) => D.tallySalesOrder({ order, customer, agent: null, products: tallyProducts, salesLedger: 'S' }).dispatchDetails.deliveryPlace;
    expect(run(o)).toBe('5 Mill Rd, Salem');
    expect(run({ ...o, deliveryPlace: 'Godown, 12 Mill Road, Salem' })).toBe('Godown, 12 Mill Road, Salem');
    const typed = { ...db.orders.find((x: any) => x.status === 'Approved'), deliveryPlace: 'Godown, Salem' };
    expect(Z.tallySalesOrder(db, typed, { voucherNo: 'v' }).dispatchDetails.deliveryPlace).toBe('Godown, Salem');
  });

  it('lines without a variant print just the product name', () => {
    expect(D.lineVariantText({})).toBe('');
    expect(D.lineVariantText({ variant: { color: 'White', size: '44"', gsm: 95 } })).toBe('White · 44" · 95 GSM');
    expect(D.lineVariantText({ variant: { color: 'White', size: '44"', gsm: 95 } }, false)).toBe('White · 44"');
  });

  it('data directions: orders, payments, stock categories and product details are two-way, everything else one-way', () => {
    // The prototype's list is the same set of flows; directions and wording are the platform's, which now writes back
    // stock categories and a product's Sort no., Wth and Category instead of only reading them.
    expect(D.TALLY_FLOWS.map((f) => f.key)).toEqual(Z.TALLY_FLOWS.map((f: any) => f.key));
    expect(D.TALLY_FLOWS.filter((f) => f.dir === 'both').map((f) => f.key)).toEqual(['orders', 'payments', 'products', 'categories']);
    expect(D.TALLY_FLOWS.filter((f) => f.dir === 'toTally').map((f) => f.key)).toEqual([]);
  });

  it('receipts are never posted twice, in either direction', () => {
    const app = [
      { invoiceId: 'INV-1', ref: 'UTR1', amount: 100, tallyGuid: 'g1' },
      { invoiceId: 'INV-1', ref: 'UPI/9', amount: 50 },
      { invoiceId: 'INV-2', ref: 'CHQ 1', amount: 70 },
    ];
    const tally = [
      { invoiceId: 'INV-1', ref: 'UTR1', amount: 100, tallyGuid: 'g1' },
      { invoiceId: 'INV-2', ref: 'chq 1 ', amount: 70, tallyGuid: 'g2' },
      { invoiceId: 'INV-3', ref: 'NEFT7', amount: 900, tallyGuid: 'g3' },
    ];
    expect(D.planReceiptSync(app, tally)).toEqual({ toTally: [app[1]], toApp: [tally[2]] });
    expect(D.planReceiptSync(app, [])).toEqual({ toTally: app, toApp: [] });
  });

  it('orders: push, pull, or Tally wins on a conflict', () => {
    const s = { appVersion: 3, syncedAppVersion: 3, tallyAlterId: 9, syncedAlterId: 9 };
    expect(D.planOrderSync(s)).toBe('none');
    expect(D.planOrderSync({ ...s, appVersion: 4 })).toBe('push');
    expect(D.planOrderSync({ ...s, tallyAlterId: 10 })).toBe('pull');
    expect(D.planOrderSync({ ...s, appVersion: 4, tallyAlterId: 10 })).toBe('conflict');
  });

  it('seeded orders: approved ones are in Tally, numbered per financial year; pending ones are not', () => {
    for (const o of db.orders) expect(!!o.tally).toBe(Z.tallyPushable(o));
    const nos = db.orders.filter((o: any) => o.tally).map((o: any) => Number(o.tally.voucherNo.split('/')[0])).sort((a: number, b: number) => a - b);
    expect(nos).toEqual(nos.map((_: number, i: number) => i + 1));
  });
});
