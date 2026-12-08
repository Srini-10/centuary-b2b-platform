import { describe, expect, it } from 'vitest';
import { assessOrderPacking, canTransition, isAutoClosePackedMetres, isCloseEligibleMetres, isFullyPackedMetres, isPartiallyPackedMetres, packingPct, packingProgressLabel, type ProductRef } from '../src/index.js';

const products: ProductRef[] = [
  { id: 'P1', name: 'Poplin White', shortNo: 'ST-1', gstRate: 5 },
  { id: 'P2', name: 'Satin Blue', shortNo: 'ST-2', gstRate: 5 },
];

describe('80% Fully Packed display threshold, 100% auto-close, and per-quality coverage', () => {
  it('treats >= 80% as Fully Packed and >0% to <80% as Partially packed', () => {
    expect(isFullyPackedMetres(300, 300)).toBe(true);
    expect(isPartiallyPackedMetres(300, 300)).toBe(false);

    expect(isFullyPackedMetres(300, 299)).toBe(true);
    expect(isPartiallyPackedMetres(300, 299)).toBe(false);

    expect(isFullyPackedMetres(300, 240)).toBe(true);
    expect(isPartiallyPackedMetres(300, 240)).toBe(false);

    expect(isFullyPackedMetres(300, 239.99)).toBe(false);
    expect(isPartiallyPackedMetres(300, 239.99)).toBe(true);

    expect(isFullyPackedMetres(150, 100)).toBe(false);
    expect(isPartiallyPackedMetres(150, 100)).toBe(true);
  });

  it('requires every active ordered quality to be covered and 100% packed for autoCloseEligible on multi-quality orders', () => {
    const twoLineOrder = [
      { productId: 'P1', qty: 250, price: 100, lineStatus: 'approved' as const },
      { productId: 'P2', qty: 50, price: 120, lineStatus: 'approved' as const },
    ];
    // 250/300 = 83.3% (>= 80% Fully Packed for display), but Satin Blue was never packed -> not autoCloseEligible.
    const oneCovered = assessOrderPacking({
      items: twoLineOrder,
      products,
      slips: [
        {
          status: 'Completed',
          qualities: [{ sortNos: ['ST-1'], quality: 'Poplin White', rate: 100, pieces: [{ sortNo: 'ST-1', metres: 250 }] }],
        },
      ],
    });
    expect(oneCovered.allQualitiesCovered).toBe(false);
    expect(oneCovered.fullyPacked).toBe(true);
    expect(oneCovered.partiallyPacked).toBe(false);
    expect(oneCovered.autoCloseEligible).toBe(false);

    // Both covered at 81.7% (245/300) -> Fully Packed display, but autoCloseEligible remains false (< 100%).
    const partialBoth = assessOrderPacking({
      items: twoLineOrder,
      products,
      slips: [
        {
          status: 'Completed',
          qualities: [
            { sortNos: ['ST-1'], quality: 'Poplin White', rate: 100, pieces: [{ sortNo: 'ST-1', metres: 200 }] },
            { sortNos: ['ST-2'], quality: 'Satin Blue', rate: 120, pieces: [{ sortNo: 'ST-2', metres: 45 }] },
          ],
        },
      ],
    });
    expect(partialBoth.allQualitiesCovered).toBe(true);
    expect(partialBoth.fullyPacked).toBe(true);
    expect(partialBoth.partiallyPacked).toBe(false);
    expect(partialBoth.autoCloseEligible).toBe(false);
    expect(partialBoth.ratio).toBe(81);

    // Both Poplin White (250) and Satin Blue (50) packed = 300/300 (100%) -> autoCloseEligible.
    const bothCovered = assessOrderPacking({
      items: twoLineOrder,
      products,
      slips: [
        {
          status: 'Completed',
          qualities: [
            { sortNos: ['ST-1'], quality: 'Poplin White', rate: 100, pieces: [{ sortNo: 'ST-1', metres: 250 }] },
            { sortNos: ['ST-2'], quality: 'Satin Blue', rate: 120, pieces: [{ sortNo: 'ST-2', metres: 50 }] },
          ],
        },
      ],
    });
    expect(bothCovered.allQualitiesCovered).toBe(true);
    expect(bothCovered.fullyPacked).toBe(true);
    expect(bothCovered.autoCloseEligible).toBe(true);
    expect(bothCovered.ratio).toBe(100);
  });

  it('allows manual closing from Packed, Payment Confirmed, Invoice Generated, and Dispatched, but not Approved', () => {
    expect(canTransition('Approved', 'Closed', 'Normal')).toBe(false);
    expect(canTransition('Packed', 'Closed', 'Normal')).toBe(true);
    expect(canTransition('Packed', 'Closed', 'Proforma')).toBe(true);
    expect(canTransition('Payment Confirmed', 'Closed', 'Proforma')).toBe(true);
    expect(canTransition('Invoice Generated', 'Closed', 'Normal')).toBe(true);
    expect(canTransition('Dispatched', 'Closed', 'Normal')).toBe(true);
  });

  it('enforces exact 80% threshold (79.99% fails, 80% qualifies) and floored packingProgressLabel', () => {
    expect(isCloseEligibleMetres(100, 79)).toBe(false);
    expect(isCloseEligibleMetres(100, 79.99)).toBe(false);
    expect(isCloseEligibleMetres(100, 80)).toBe(true);
    expect(isCloseEligibleMetres(100, 99.99)).toBe(true);
    expect(isFullyPackedMetres(100, 79.99)).toBe(false);
    expect(isFullyPackedMetres(100, 80)).toBe(true);
    expect(isFullyPackedMetres(100, 99.99)).toBe(true);
    expect(isAutoClosePackedMetres(100, 99.99)).toBe(false);
    expect(isAutoClosePackedMetres(100, 100)).toBe(true);

    expect(packingPct(100, 0)).toBe(0);
    expect(packingPct(100, 79.99)).toBe(79);
    expect(packingPct(100, 80)).toBe(80);
    expect(packingPct(100, 99.99)).toBe(99);
    expect(packingPct(100, 100)).toBe(100);
    expect(packingPct(100, 105)).toBe(100);

    expect(packingProgressLabel(100, 0)).toBe('Not Packed');
    expect(packingProgressLabel(100, 40)).toBe('40% Packed');
    expect(packingProgressLabel(100, 79.99)).toBe('79% Packed');
    expect(packingProgressLabel(100, 80)).toBe('Fully Packed');
    expect(packingProgressLabel(100, 99.99)).toBe('Fully Packed');
    expect(packingProgressLabel(100, 100)).toBe('Fully Packed');
  });
});
