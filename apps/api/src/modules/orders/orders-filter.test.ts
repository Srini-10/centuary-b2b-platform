import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it, vi } from 'vitest';
import { OrdersRepository } from './orders.repository.js';

describe('OrdersRepository order list filtering', () => {
  it('page(orders) enforces valid numeric/FY tallySoNumber regex and excludes Cancelled Tally-book placeholders', async () => {
    const capturedWheres: { sql: string; params: unknown[] }[] = [];
    const dialect = new PgDialect();

    const makeChain = (rows: unknown[]) => {
      const p = Promise.resolve(rows) as unknown as Record<string, unknown> & Promise<unknown[]>;
      p.innerJoin = vi.fn().mockImplementation(() => p);
      p.leftJoin = vi.fn().mockImplementation(() => p);
      p.where = vi.fn().mockImplementation((w: unknown) => {
        if (w) capturedWheres.push(dialect.sqlToQuery(w as Parameters<PgDialect['sqlToQuery']>[0]));
        return p;
      });
      p.orderBy = vi.fn().mockImplementation(() => p);
      p.offset = vi.fn().mockImplementation(() => p);
      p.limit = vi.fn().mockImplementation(() => p);
      return p;
    };

    let call = 0;
    const mockDb = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation(() => {
          call++;
          return makeChain(call === 1 ? [] : [{ n: 0 }]);
        }),
      })),
    };

    const repo = new OrdersRepository(mockDb as never);
    const viewer = { kind: 'staff', id: 'u1', companyId: 'comp-1', companies: ['comp-1'], role: 'owner' } as never;

    await repo.page({ stage: 'orders', offset: 0, limit: 20 } as never, viewer);

    expect(capturedWheres.length).toBeGreaterThanOrEqual(1);
    const sqlText = capturedWheres[0]!.sql;
    expect(sqlText).toContain('order_number');
    expect(sqlText).toContain('tally_so_number');
    expect(sqlText).toContain("~* '(^|[^0-9/])[0-9]+/[0-9]{2}-[0-9]{2}|(^|[^a-z])ord-?[0-9]+|^[0-9]+$'");
    expect(sqlText).toContain("placed_by");
    expect(sqlText).toContain("'Tally (%'");
    expect(sqlText).toContain("'Cancelled'");

    // Verify PostgreSQL POSIX regex semantics equivalence on sample values
    const pgRegex = /(^|[^0-9/])[0-9]+\/[0-9]{2}-[0-9]{2}|(^|[^a-z])ord-?[0-9]+|^[0-9]+$/i;
    expect(pgRegex.test('51/26-27')).toBe(true);
    expect(pgRegex.test('ORD-51')).toBe(true);
    expect(pgRegex.test('51')).toBe(true);
    expect(pgRegex.test('')).toBe(false);
    expect(pgRegex.test('REQ-53')).toBe(false);
  });
});
