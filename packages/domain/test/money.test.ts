// Hand-computed checks for the money functions: pricing, slab discounts, GST split, paise rounding and proforma totals.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as D from '../src/index.js';

const products: D.ProductRef[] = [
  { id: 'A', name: 'Poplin White', shortNo: 'ST-1', gstRate: 5 },
  { id: 'B', name: 'Satin Blue', shortNo: 'ST-2', gstRate: 12 },
];
const line = (productId: string, qty: number, price: number, lineStatus: D.OrderItem['lineStatus'] = 'approved') => ({
  productId,
  qty,
  price,
  lineStatus,
});

describe('rupeesOf / paiseOf', () => {
  it('splits in whole paise, so a value a hair under a rupee never prints 100 paise', () => {
    const v = 128.2 * 100;
    expect(v).toBe(12819.999999999998);
    expect([D.rupeesOf(v), D.paiseOf(v)]).toEqual(['12,820', '00']);
    expect([D.rupeesOf(12787.999999999998), D.paiseOf(12787.999999999998)]).toEqual(['12,788', '00']);
  });

  it('rounds half a paisa up, through binary noise', () => {
    expect([D.rupeesOf(0.995), D.paiseOf(0.995)]).toEqual(['1', '00']);
    expect([D.rupeesOf(1.005), D.paiseOf(1.005)]).toEqual(['1', '01']);
    expect([D.rupeesOf(0.004), D.paiseOf(0.004)]).toEqual(['0', '00']);
  });

  it('groups Indian style and pads paise to two digits', () => {
    expect([D.rupeesOf(118.5), D.paiseOf(118.5)]).toEqual(['118', '50']);
    expect([D.rupeesOf(1234567.8), D.paiseOf(1234567.8)]).toEqual(['12,34,567', '80']);
    expect([D.rupeesOf(0), D.paiseOf(0)]).toEqual(['0', '00']);
    expect([D.rupeesOf(75000), D.paiseOf(75000)]).toEqual(['75,000', '00']);
  });

  it('prints the magnitude of a negative value in both columns', () => {
    expect([D.rupeesOf(-1234.56), D.paiseOf(-1234.56)]).toEqual(['1,234', '56']);
    expect([D.rupeesOf(-0.5), D.paiseOf(-0.5)]).toEqual(['0', '50']);
  });
});

describe('configured offer evaluation (no hardcoded slabs)', () => {
  const createdOffers: D.ProformaOffer[] = [
    { id: 'vol-2', label: 'Wholesale Volume 2%', type: 'volume', minAmount: 60000, pct: 2, active: true },
    { id: 'vol-5', label: 'Mega Volume 5%', type: 'volume', minAmount: 250000, pct: 5, active: true },
    { id: 'gen-1', label: 'Seasonal Fest', type: 'general', minAmount: 25000, pct: 1, active: true },
    { id: 'pro-4', label: 'Proforma Advance', type: 'proforma', minAmount: 100000, pct: 4, active: true },
    { id: 'off-paused', label: 'Paused Offer', type: 'volume', minAmount: 1000, pct: 10, active: false },
  ];

  it('returns zero offers and zero discountPct when no offers are created in Offers & Reminders', () => {
    const t = D.calcTotals([line('A', 2500, 100)], products);
    expect(t.discountPct).toBe(0);
    expect(t.discount).toBe(0);
    expect(D.evaluateOffers([], 250000, 'Proforma')).toMatchObject({
      discountPct: 0,
      proformaPct: 0,
      applied: [],
    });
  });

  it('evaluates created proforma, volume, and general offers by minAmount and payMode without deducting money', () => {
    const normal = D.evaluateOffers(createdOffers, 70000, 'Normal');
    expect(normal.discountPct).toBe(2);
    expect(normal.discountLabel).toBe('Wholesale Volume 2%');
    expect(normal.proformaPct).toBe(0);
    expect(normal.applied).toEqual([
      { id: 'vol-2', label: 'Wholesale Volume 2%', pct: 2, type: 'volume' },
      { id: 'gen-1', label: 'Seasonal Fest', pct: 1, type: 'general' },
    ]);

    const proforma = D.evaluateOffers(createdOffers, 260000, 'Proforma');
    expect(proforma.discountPct).toBe(5);
    expect(proforma.proformaPct).toBe(4);
    expect(proforma.applied).toHaveLength(3);
  });

  it('a subtotal of 59,999.50 gets no discount when no offer qualifies', () => {
    // 59,999.50 at 5% GST: GST 2,999.975 rounds to 3,000.
    const t = D.calcTotals([line('A', 1, 59999.5)], products);
    expect(t).toEqual({
      subtotal: 59999.5,
      discountPct: 0,
      discount: 0,
      taxable: 59999.5,
      cgst: 1499.99,
      sgst: 1499.99,
      gst: 2999.98,
      total: 62999.48,
    });
  });
});

describe('calcTotals', () => {
  it('applies passed volume offer pct without deducting from taxable total: 2,500 m x Rs 100 at 5% GST', () => {
    expect(D.calcTotals([line('A', 2500, 100)], products, false, 5)).toEqual({
      subtotal: 250000,
      discountPct: 5,
      discount: 0,
      taxable: 250000,
      cgst: 6250,
      sgst: 6250,
      gst: 12500,
      total: 262500,
    });
  });

  it('preserves 2-decimal GST and splits equally when even in paise', () => {
    // 1,010 at 5% = 50.50 -> CGST 25.25 + SGST 25.25.
    const t = D.calcTotals([line('A', 10, 101)], products);
    expect([t.gst, t.cgst, t.sgst, t.total]).toEqual([50.5, 25.25, 25.25, 1060.5]);
  });

  it('mixed 5% and 12% lines with zero hardcoded slab by default', () => {
    const t = D.calcTotals([line('A', 1000, 50), line('B', 200, 100)], products);
    expect(t).toEqual({
      subtotal: 70000,
      discountPct: 0,
      discount: 0,
      taxable: 70000,
      cgst: 2450,
      sgst: 2450,
      gst: 4900,
      total: 74900,
    });
    // A 5% proforma: display-only (not deducted); taxable and total stay unchanged.
    expect(D.withProforma(t, 5)).toEqual({
      ...t,
      proformaPct: 5,
      proformaDiscount: 0,
    });
  });

  it('skips rejected lines and charges 5% GST on an unknown product', () => {
    const t = D.calcTotals([line('A', 10, 100), line('B', 1000, 1000, 'rejected'), line('X', 10, 100)], products);
    expect([t.subtotal, t.gst, t.total]).toEqual([2000, 100, 2100]);
  });

  it('withProforma with no offer leaves the totals alone', () => {
    const t = D.calcTotals([line('A', 10, 100)], products);
    expect(D.withProforma(t, 0)).toEqual({ ...t, proformaPct: 0, proformaDiscount: 0 });
  });

  it('lineTotals prices only the live lines', () => {
    const t = D.lineTotals([
      { qty: 1000, price: 50, gstRate: 5, lineStatus: 'approved' },
      { qty: 200, price: 100, gstRate: 12, lineStatus: 'rejected' },
    ]);
    expect([t.subtotal, t.discount, t.total]).toEqual([50000, 0, 52500]);
  });
});

describe('golden carts', () => {
  // golden.json is produced by the prototype's own code and is also what the Dart domain is tested against.
  const golden = JSON.parse(readFileSync(join(import.meta.dirname, '../fixtures/golden.json'), 'utf8'));
  it('every cart computes subtotal without injecting hardcoded slab discounts', () => {
    for (const cart of golden.carts) {
      const totals = D.calcTotals(cart.items, golden.products);
      expect(Math.abs(totals.subtotal - D.round2(cart.totals.subtotal))).toBeLessThanOrEqual(0.02);
      expect(totals.discountPct).toBe(0);
      expect(totals.discount).toBe(0);
      expect(totals.taxable).toBe(totals.subtotal);
      expect(D.proformaOfferFor<D.ProformaOffer>(golden.offers, totals.subtotal)?.id ?? null).toBe(cart.offerId);
      for (const p of cart.proforma) {
        const pf = D.withProforma(totals, p.pct);
        expect(pf.proformaPct).toBe(p.pct);
        expect(pf.proformaDiscount).toBe(0);
        expect(pf.total).toBe(totals.total);
      }
    }
  });
});

describe('proformaFor', () => {
  const order: D.InvoiceOrder = {
    id: 'O1',
    orderNo: 'ORD-1',
    items: [{ productId: 'A', qty: 200, price: 100, lineStatus: 'approved' }],
    proforma: { pct: 5 },
  };
  const slip: D.PackingSlip = {
    id: 'S1',
    orderId: 'O1',
    serialNo: '7',
    status: 'Completed',
    qualities: [
      {
        sortNos: ['ST-1'],
        quality: 'Poplin White',
        rate: null,
        pieces: [
          { sortNo: 'ST-1', metres: 64.1 },
          { sortNo: 'ST-1', metres: 64.1 },
        ],
      },
    ],
  };

  it('128.2 m x Rs 100 is exactly 12,820.00 and the advance is a whole 13,461.00 without discount deduction', () => {
    // 12,820 -> no slab; GST 641 (CGST 321 + SGST 320). Proforma 5% is display-only, not deducted.
    const p = D.proformaFor(order, products, slip);
    expect(p.lines).toEqual([
      { lNo: 'ST-1', desc: 'Poplin White', pieces: 2, metres: 128.2, rate: 100, amount: 12820, productId: 'A' },
    ]);
    expect(p.totals).toEqual({
      subtotal: 12820,
      discountPct: 0,
      discount: 0,
      taxable: 12820,
      cgst: 320.5,
      sgst: 320.5,
      gst: 641,
      total: 13461,
      proformaPct: 5,
      proformaDiscount: 0,
    });
    expect([D.rupeesOf(p.totals.total), D.paiseOf(p.totals.total)]).toEqual(['13,461', '00']);
  });

  it('prices each line to the paisa at the slip rate', () => {
    // 33.33 m x Rs 100.05 = 3,334.6665 -> 3,334.67.
    const p = D.proformaFor({ ...order, proforma: null }, products, {
      qualities: [{ sortNos: ['ST-1'], quality: '', rate: 100.05, pieces: [{ sortNo: 'ST-1', metres: 33.33 }] }],
    });
    expect(p.lines[0]!.amount).toBe(3334.67);
    expect([p.totals.subtotal, p.totals.gst, p.totals.total]).toEqual([3334.67, 166.73, 3501.4]);
  });

  it('matches the invoice for the same slip when there is no proforma discount', () => {
    const noOffer = { ...order, proforma: null };
    const slip2: D.PackingSlip = {
      ...slip,
      qualities: [
        {
          ...slip.qualities[0]!,
          pieces: [
            { sortNo: 'ST-1', metres: 300 },
            { sortNo: 'ST-1', metres: 400 },
          ],
        },
      ],
    };
    // 700 m x 100 = 70,000 -> 2% eligible (not deducted) -> taxable 70,000; GST 3,500 -> 1,750 + 1,750.
    const p = D.proformaFor(noOffer, products, slip2);
    const inv = D.invoiceFigures(
      { slipId: 'S1', subtotal: 0, discountPct: 0, discount: 0, taxable: 0, cgst: 0, sgst: 0, total: 0 },
      { order: noOffer, slips: [slip2], products },
    );
    expect(p.totals.total).toBe(73500);
    expect(inv.total).toBe(p.totals.total);
    expect([inv.taxable, inv.cgst, inv.sgst]).toEqual([p.totals.taxable, p.totals.cgst, p.totals.sgst]);
  });
});

describe('financial year', () => {
  it('turns over at midnight IST on 1 April', () => {
    expect(D.fyStart('2027-03-31T18:29:59Z')).toBe('2026-04-01');
    expect(D.fyQuarterStart('2027-03-31T18:29:59Z')).toBe('2027-01-01');
    expect(D.fyStart('2027-03-31T18:30:00Z')).toBe('2027-04-01');
    expect(D.fyQuarterStart('2027-03-31T18:30:00Z')).toBe('2027-04-01');
  });

  it('quarters run Apr-Jun, Jul-Sep, Oct-Dec, Jan-Mar', () => {
    expect(D.fyQuarterStart('2026-06-30T12:00:00Z')).toBe('2026-04-01');
    expect(D.fyQuarterStart('2026-07-01T12:00:00Z')).toBe('2026-07-01');
    expect(D.fyQuarterStart('2026-12-31T12:00:00Z')).toBe('2026-10-01');
    expect(D.fyQuarterStart('2027-02-15T12:00:00Z')).toBe('2027-01-01');
  });
});
