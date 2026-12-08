import { describe, expect, it } from 'vitest';
import { amountInWords, companyPanFromGstin, financialYear, fmtSlashDate, formatBaleDescription, formatOrderRef, INR, inr2, isPlaceholderVoucher, parseBaleDescription, parseOrderNumber, realVoucherNo } from '../src/format.js';
import { calcTotals } from '../src/pricing.js';
import { timelineSteps } from '../src/ordering.js';

describe('Financial Year & Order Ref formatting', () => {
  it('calculates Indian financial year correctly for different dates', () => {
    // October 2026 -> 26-27
    expect(financialYear('2026-10-03')).toBe('26-27');
    // April 1, 2026 -> 26-27
    expect(financialYear('2026-04-01')).toBe('26-27');
    // March 31, 2027 -> 26-27
    expect(financialYear('2027-03-31')).toBe('26-27');
    // April 1, 2027 -> 27-28
    expect(financialYear('2027-04-01')).toBe('27-28');
    // January 15, 2026 -> 25-26
    expect(financialYear('2026-01-15')).toBe('25-26');
  });

  it('formats order reference as count/FY (e.g. 1/26-27)', () => {
    expect(formatOrderRef(1, '2026-10-03')).toBe('1/26-27');
    expect(formatOrderRef(1045, '2026-10-08')).toBe('1045/26-27');
    // If already in count/FY format, returns as-is
    expect(formatOrderRef('1/26-27')).toBe('1/26-27');
    // If legacy string format like ORD-1045, extracts number and applies FY
    expect(formatOrderRef('ORD-1045', '2026-10-08')).toBe('1045/26-27');
  });

  it('parses order numbers from various formats', () => {
    expect(parseOrderNumber('1/26-27')).toBe(1);
    expect(parseOrderNumber('1045/26-27')).toBe(1045);
    expect(parseOrderNumber('ORD-1045')).toBe(1045);
    expect(parseOrderNumber('ORD1045')).toBe(1045);
    expect(parseOrderNumber('ord-9302')).toBe(9302);
    expect(parseOrderNumber('1045')).toBe(1045);
    expect(parseOrderNumber('')).toBeNull();
    expect(parseOrderNumber(null)).toBeNull();
  });

  it('marks Packed as done on timeline when a direct Tally invoice advances Approved to Invoice Generated', () => {
    const steps = timelineSteps(
      'Invoice Generated',
      'Normal',
      [
        { state: 'Pending Approval', at: '2026-11-10T10:00:00Z', note: 'Requested' },
        { state: 'Approved', at: '2026-11-11T10:00:00Z', note: 'Approved' },
        { state: 'Invoice Generated', at: '2026-11-12T10:00:00Z', note: 'Invoice 15/26-27' },
      ],
      { Packed: [{ text: 'Direct GST invoice raised in Tally (no packing slip)', at: '2026-11-12T10:00:00Z' }] },
    );
    const packed = steps.find((s) => s.state === 'Packed');
    expect(packed?.done).toBe(true);
    expect(packed?.current).toBe(false);
    expect(packed?.notes).toEqual(['Direct GST invoice raised in Tally (no packing slip)']);
    expect(packed?.noteEntries).toEqual([
      { text: 'Direct GST invoice raised in Tally (no packing slip)', at: '2026-11-12T10:00:00Z' },
    ]);
  });

  it('keeps individual noteEntries timestamps for multiple events and string/object extraNotes on the same step', () => {
    const steps = timelineSteps(
      'Packed',
      'Normal',
      [
        { state: 'Pending Approval', at: '2026-12-02T11:42:00Z', note: 'Placed by Karthik Subramani (Admin)' },
        { state: 'Packed', at: '2026-12-02T13:08:00Z', note: 'Delivery Note 22/26-27 (PS-954) synced from Tally — 250 m (1 pcs)' },
        { state: 'Packed', at: '2026-12-02T13:15:00Z', note: 'Delivery Note 23/26-27 (PS-955) synced from Tally — 50 m (1 pcs)' },
      ],
      {
        Packed: [
          { text: 'Fully packed (300 / 300 m) · 2 completed', at: '2026-12-02T13:15:00Z' },
          'Manual note without timestamp',
        ],
      },
    );
    const pending = steps.find((s) => s.state === 'Pending Approval');
    expect(pending?.noteEntries).toEqual([
      { text: 'Placed by Karthik Subramani (Admin)', at: '2026-12-02T11:42:00Z' },
    ]);
    const packed = steps.find((s) => s.state === 'Packed');
    expect(packed?.noteEntries).toEqual([
      { text: 'Delivery Note 22/26-27 (PS-954) synced from Tally — 250 m (1 pcs)', at: '2026-12-02T13:08:00Z' },
      { text: 'Delivery Note 23/26-27 (PS-955) synced from Tally — 50 m (1 pcs)', at: '2026-12-02T13:15:00Z' },
      { text: 'Fully packed (300 / 300 m) · 2 completed', at: '2026-12-02T13:15:00Z' },
      { text: 'Manual note without timestamp', at: null },
    ]);
    expect(packed?.notes).toEqual(packed?.noteEntries.map((n) => n.text));
  });

  it('formats Indian currency words, PAN, and Bale descriptions accurately', () => {
    expect(inr2(35550)).toBe('35,550.00');
    expect(amountInWords(35550)).toBe('Indian Rupees Thirty Five Thousand Five Hundred Fifty Only');
    expect(amountInWords(126000.5)).toBe('Indian Rupees One Lakh Twenty Six Thousand and Fifty Paise Only');
    expect(companyPanFromGstin('33AACCC6966G1ZM')).toBe('AACCC6966G');
    expect(parseBaleDescription('Bale 1029')).toEqual({ baleNo: '1029', remarks: '' });
    expect(parseBaleDescription('Bale 1029 · PERFORMA')).toEqual({ baleNo: '1029', remarks: 'PERFORMA' });
    expect(parseBaleDescription('Urgent')).toEqual({ baleNo: '', remarks: 'Urgent' });
    expect(formatBaleDescription('1029', 'PERFORMA')).toBe('Bale 1029 · PERFORMA');
    expect(fmtSlashDate('2026-11-28')).toBe('28/11/2026');
    expect(fmtSlashDate('28/11/2026')).toBe('28/11/2026');
    expect(fmtSlashDate('')).toBe('');
  });

  it('distinguishes synthetic WEB-/LEGACY/ placeholder vouchers from real Tally voucher numbers', () => {
    expect(isPlaceholderVoucher('LEGACY/20')).toBe(true);
    expect(isPlaceholderVoucher('legacy/20')).toBe(true);
    expect(isPlaceholderVoucher('APP/26-27/WEB-15')).toBe(true);
    expect(isPlaceholderVoucher('20/26-27')).toBe(false);
    expect(realVoucherNo('LEGACY/20')).toBeNull();
    expect(realVoucherNo('APP/26-27/WEB-15')).toBeNull();
    expect(realVoucherNo(' 20/26-27 ')).toBe('20/26-27');
    expect(realVoucherNo(null)).toBeNull();
  });

  it('formats INR with exact two decimal places and preserves 2-decimal calcTotals precision', () => {
    expect(INR(100)).toBe('₹100.00');
    expect(INR(100.5)).toBe('₹100.50');
    expect(INR(100.25)).toBe('₹100.25');
    expect(INR(100.99)).toBe('₹100.99');
    const t = calcTotals([{ productId: 'p1', qty: 100, price: 128.2 }], [{ id: 'p1', gstRate: 5 }]);
    expect(t.subtotal).toBe(12820);
    expect(t.cgst).toBe(320.5);
    expect(t.sgst).toBe(320.5);
    expect(t.total).toBe(13461);
  });
});
