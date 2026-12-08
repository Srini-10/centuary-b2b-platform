import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DAY, NOW, loadPrototype, toItem, toProduct } from './prototype.ts';

const { Z, lakh, greeting, INRc } = loadPrototype();
const db = Z.makeDb();
const plain = (value: unknown) => structuredClone(value);

// The seeded orders are all whole metres at whole rupees in the 2% and 3% slabs; these carts add paise rates, decimal
// metres, a value just under a rupee (128.2 x 100), the 5% slab, mixed 5% / 12% GST and a rejected line.
const extraCarts = [
  [{ p: 'P1', qty: 128.2, price: 100 }],
  [
    { p: 'P2', qty: 1234.5, price: 118.75 },
    { p: 'P13', qty: 600.25, price: 198.5 },
  ],
  [{ p: 'P4', qty: 2000.5, price: 125.25 }],
  [
    { p: 'P5', qty: 499.99, price: 120.01 },
    { p: 'P14', qty: 10, price: 99.99, lineStatus: 'rejected' },
  ],
];

const carts = [
  ...db.orders.map((o: any) => o.items.map((it: any) => ({ ...it, lineStatus: 'approved' }))),
  ...extraCarts.map((items) => items.map((it) => ({ lineStatus: 'approved', ...it }))),
].map((items: any[]) => {
  const totals = Z.calcTotals(db, items);
  const offer = Z.proformaOfferFor(db, totals.subtotal);
  return {
    items: items.map(toItem),
    totals: plain(totals),
    offerId: offer ? offer.id : null,
    proforma: [5, 7, 9].map((pct) => ({ pct, totals: plain(Z.withProforma(totals, pct)) })),
  };
});

const amounts = [0, 0.4, 5, 999, 1000, 12345, 59999, 99999, 100000, 150000, 1245800, 9999999, 10000000, 16005000, -52000.5];
const instants = [NOW, NOW - 3 * DAY, Date.parse('2026-01-01T18:29:59Z'), Date.parse('2026-08-18T09:35:00Z'), Date.parse('2026-12-31T20:00:00Z')];
const hours = Array.from({ length: 24 }, (_, h) => Date.parse('2026-09-27T00:00:00Z') + (h * 60 - 330) * 60000);

const fixtures = {
  seller: plain(Z.SELLER),
  flows: plain({ order: Z.ORDER_FLOW, proforma: Z.PROFORMA_FLOW, branches: Z.ORDER_BRANCHES, pay: Z.PAY_FLOW, sample: Z.SAMPLE_STATUS, pricelist: Z.PRICELIST_STATUS }),
  products: db.products.map(toProduct),
  offers: plain(db.proformaOffers),
  carts,
  metres: [[4, 30], [4, 32.5], [0, 30], [3, null], [2.5, 12.4]].map(([cut, piece]) => [cut, piece, Z.metresFor(cut, piece)]),
  format: {
    INR: amounts.map((n) => [n, Z.INR(n)]),
    INRc: amounts.filter((n) => n >= 0).map((n) => [n, INRc(n)]),
    lakh: amounts.filter((n) => n >= 0).map((n) => [n, lakh(n)]),
    fmtDate: instants.map((t) => [new Date(t).toISOString(), Z.fmtDate(new Date(t).toISOString())]),
    fmtDT: instants.map((t) => [new Date(t).toISOString(), Z.fmtDT(new Date(t).toISOString())]),
    fmtShortDate: instants.map((t) => [new Date(t).toISOString(), new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })]),
    istDate: instants.map((t) => [new Date(t).toISOString(), new Date(t).toLocaleDateString('en-CA')]),
    todayLine: instants.map((t) => [new Date(t).toISOString(), Z.todayLine(new Date(t))]),
    greeting: hours.map((t) => [new Date(t).toISOString(), greeting(new Date(t))]),
  },
};

writeFileSync(join(import.meta.dirname, '../fixtures/golden.json'), JSON.stringify(fixtures, null, 2) + '\n');
console.log(`fixtures/golden.json — ${carts.length} carts, ${amounts.length} amounts, ${instants.length} instants`);
