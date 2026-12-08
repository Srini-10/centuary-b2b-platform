import { describe, expect, it } from 'vitest';
import { directLineInputSchema } from '@cz/contracts';
import { OrdersService } from './orders.service.js';

describe('directLineInputSchema', () => {
  const productId = 'f41cdea8-f92a-5ebb-bc64-6d5e79faf013';

  it('validates Tan x cut piece mode lines', () => {
    const res = directLineInputSchema.safeParse({
      productId,
      tan: 10,
      cutPiece: 30,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.tan).toBe(10);
      expect(res.data.cutPiece).toBe(30);
    }
  });

  it('validates Total metres mode lines with optional cut', () => {
    const res = directLineInputSchema.safeParse({
      productId,
      qty: 500,
      cutLen: 30,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.qty).toBe(500);
      expect(res.data.cutLen).toBe(30);
    }
  });

  it('validates Total metres mode lines without cut', () => {
    const res = directLineInputSchema.safeParse({
      productId,
      qty: 250,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.qty).toBe(250);
      expect(res.data.cutLen).toBeUndefined();
    }
  });

  it('rejects legacy lines with cut and cutPiece without tan', () => {
    const res = directLineInputSchema.safeParse({
      productId,
      cut: 30,
      cutPiece: 10,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toBe(
        'Send tan and cutPiece (cut length in metres); the legacy cut field is not supported.',
      );
    }
  });

  it('resolves { tan, cutPiece } and { qty, cutLen } and throws 400 for legacy { cut, cutPiece }', () => {
    const svc = new OrdersService({} as never, {} as never, {} as never, {} as never, {} as never);
    const resolve = (svc as unknown as { resolveLineQuantity: (l: Record<string, unknown>, i: number) => unknown })
      .resolveLineQuantity.bind(svc);
    expect(resolve({ productId, tan: 10, cutPiece: 100 }, 0)).toEqual({
      qty: 1000,
      tan: 10,
      cutPiece: 100,
      cutLen: null,
    });
    expect(resolve({ productId, qty: 500, cutLen: 30 }, 0)).toEqual({
      qty: 500,
      tan: null,
      cutPiece: null,
      cutLen: 30,
    });
    expect(() => resolve({ productId, cut: 10, cutPiece: 100 }, 0)).toThrowError(
      /the legacy cut field is not supported/,
    );
  });
});
