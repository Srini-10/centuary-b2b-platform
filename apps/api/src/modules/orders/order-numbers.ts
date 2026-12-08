import { sql } from 'drizzle-orm';
import type { Tx } from '../../database/client.js';

// The next number of a company's ORD series. The company's series is locked while it is worked out, so two approvals — or
// an approval and a history pull — can never take the same number.
export async function nextOrderNumber(tx: Tx, companyId: string): Promise<number> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${companyId}))`);
  const { rows } = await tx.execute<{ n: number }>(sql`select coalesce(max(order_number), 0) + 1 as n from app.orders where company_id = ${companyId}`);
  return Number(rows[0]!.n);
}
