import { describe, expect, it } from 'vitest';
import { orderLabel, orderNoOf } from './order-ref.js';

describe('orderNoOf and orderLabel', () => {
  it('returns orderNumber when present', () => {
    expect(orderNoOf({ number: 25, orderNumber: 24 })).toBe(24);
  });

  it('prefers tallySoNumber when present', () => {
    expect(orderNoOf({ number: 25, orderNumber: 24, tallySoNumber: '24/26-27' })).toBe(24);
  });

  it('returns null when orderNumber is missing and must NEVER fall back to number', () => {
    expect(orderNoOf({ number: 25, orderNumber: null })).toBeNull();
    expect(orderNoOf({ number: 25, orderNumber: undefined })).toBeNull();
  });

  it('orderLabel returns requestRef when order has no orderNumber or tallySoNumber', () => {
    expect(orderLabel({ number: 25, orderNumber: null })).toBe('REQ-25');
  });

  it('orderLabel returns orderRef when order has approved orderNumber', () => {
    const d = new Date('2026-11-06T12:00:00Z');
    expect(orderLabel({ number: 25, orderNumber: 24 }, d)).toBe('24/26-27');
  });
});
