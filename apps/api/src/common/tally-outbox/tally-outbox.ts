import { and, eq, isNull, sql } from 'drizzle-orm';
import type { DbOrTx } from '../../database/client.js';
import { companies, customerCompanies, type TallyOutboxKind, tallyOutbox } from '../../database/schema/index.js';

// Queued in the caller's transaction.
// When offlineSyncV2 is false (default): exact origin/main behavior without event_seq.
// When offlineSyncV2 is true: sales orders are sequentially numbered and serialized with row-locks.
export async function enqueue(
  db: DbOrTx,
  companyId: string,
  kind: TallyOutboxKind,
  refId: string,
  action: 'upsert' | 'delete' | 'create' | 'cancel' = 'upsert',
  payload: Record<string, unknown> = {},
) {
  const [co] = await db
    .select({ offlineSyncV2: companies.offlineSyncV2 })
    .from(companies)
    .where(eq(companies.id, companyId));

  if (co?.offlineSyncV2 && kind === 'sales_order') {
    // 1. Lock the order row to serialize concurrent edits for this order
    await db.execute(sql`SELECT id FROM app.orders WHERE id = ${refId} FOR UPDATE`);

    // 2. Query next sequence number for this order
    const [maxRow] = await db
      .select({ maxSeq: sql<number>`COALESCE(MAX(${tallyOutbox.eventSeq}), 0)` })
      .from(tallyOutbox)
      .where(sql`${tallyOutbox.orderId} = ${refId} OR ${tallyOutbox.refId} = ${refId}`);

    const eventSeq = (Number(maxRow?.maxSeq) || 0) + 1;
    let eventType: 'create' | 'alter' | 'cancel' = 'alter';
    if (action === 'cancel') eventType = 'cancel';
    else if (action === 'create' && eventSeq === 1) eventType = 'create';

    // 3. Insert sequential outbox event with deterministic order GUID
    await db.insert(tallyOutbox).values({
      companyId,
      orderId: refId,
      kind: 'sales_order',
      refId,
      action,
      eventSeq,
      eventType,
      tallyGuid: refId,
      status: 'pending',
      payload,
    });
    return;
  }

  // Flag OFF or non-order master: exact origin/main behavior
  await db
    .insert(tallyOutbox)
    .values({ companyId, kind, refId, action, payload })
    .onConflictDoUpdate({
      target: [tallyOutbox.companyId, tallyOutbox.kind, tallyOutbox.refId],
      targetWhere: sql`${tallyOutbox.status} = 'pending' and ${tallyOutbox.orderId} is null`,
      set: { action, updatedAt: new Date() },
    });
}

// A customer's details live in one party ledger per company it buys from.
export async function enqueueLedgers(db: DbOrTx, customerId: string) {
  const rows = await db
    .select({ companyId: customerCompanies.companyId })
    .from(customerCompanies)
    .where(and(eq(customerCompanies.customerId, customerId), isNull(customerCompanies.removedAt)));
  await rows.reduce(
    (chain, row) => chain.then(() => enqueue(db, row.companyId, 'ledger', customerId)),
    Promise.resolve(),
  );
}
