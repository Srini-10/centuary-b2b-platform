import { realVoucherNo } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, max, ne } from 'drizzle-orm';
import { AuditService } from '../../common/audit/audit.service.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { auditLog, orders, tallyOutbox } from '../../database/schema/index.js';

@Injectable()
export class OrderReviewService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
  ) {}

  // List outbox events for an order, highlighting blocking events and events held back behind them
  async getBlockedEvents(orderId: string) {
    const events = await this.db
      .select()
      .from(tallyOutbox)
      .where(eq(tallyOutbox.orderId, orderId))
      .orderBy(asc(tallyOutbox.eventSeq));

    const blockingIndex = events.findIndex((e) => e.status === 'needs_review' || e.status === 'failed');
    const blockingEvent = blockingIndex >= 0 ? events[blockingIndex] : null;

    return {
      orderId,
      isBlocked: blockingEvent !== null,
      blockingEventId: blockingEvent?.id ?? null,
      events: events.map((e, idx) => ({
        ...e,
        isBlocking: blockingEvent?.id === e.id,
        isHeldBack: blockingIndex >= 0 && idx > blockingIndex,
      })),
    };
  }

  private async loadBlockedOrderEvent(orderId: string, emptyMessage: string) {
    const [order] = await this.db.select().from(orders).where(eq(orders.id, orderId));
    if (!order) throw notFound('Order');

    const [blocked] = await this.db
      .select()
      .from(tallyOutbox)
      .where(
        and(
          eq(tallyOutbox.orderId, orderId),
          inArray(tallyOutbox.status, ['needs_review', 'failed']),
        ),
      )
      .orderBy(asc(tallyOutbox.eventSeq));

    if (!blocked) throw new AppError('validation_failed', 400, emptyMessage);
    return { order, blocked };
  }

  private resetOutboxPatch(actorId: string, now: Date, payload?: Record<string, unknown>) {
    return {
      ...(payload ? { payload } : {}),
      status: 'pending' as const,
      nextRetryAt: now,
      retryCount: 0,
      errorCode: null,
      errorMessage: null,
      claimedBy: null,
      claimedUntil: null,
      reviewedBy: actorId,
      reviewedAt: now,
      updatedAt: now,
    };
  }

  // Retry action: resets failing/needs_review event to pending with audit trail
  async retry(actor: AuthUser, orderId: string, reason: string) {
    const { order, blocked } = await this.loadBlockedOrderEvent(
      orderId,
      'No event in needs_review or failed status for this order',
    );

    const now = new Date();
    await this.db.transaction(async (tx) => {
      await tx
        .update(tallyOutbox)
        .set(this.resetOutboxPatch(actor.id, now))
        .where(eq(tallyOutbox.id, blocked.id));

      await tx.update(orders).set({ syncStatus: 'pending', updatedAt: now }).where(eq(orders.id, orderId));

      await this.audit.record(tx, actor, {
        module: 'tally_outbox',
        action: 'review_retry',
        ref: realVoucherNo(order.voucherNo) ?? order.number.toString(),
        before: blocked.status,
        after: 'pending',
      });

      // Insert extra audit metadata
      await tx.insert(auditLog).values({
        companyId: order.companyId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: 'admin',
        module: 'tally_outbox',
        action: 'review_retry',
        ref: realVoucherNo(order.voucherNo) ?? order.number.toString(),
        before: blocked.status,
        after: 'pending',
        targetType: 'tally_outbox',
        targetId: blocked.id,
        reason,
        details: { eventSeq: blocked.eventSeq, eventType: blocked.eventType },
      });
    });

    return { success: true, outboxId: blocked.id, newStatus: 'pending' };
  }

  // Re-date action: rewrite payload date if never synced, or queue alter event if already in Tally
  async redate(actor: AuthUser, orderId: string, input: { newDate: string; reason: string }) {
    const { order, blocked } = await this.loadBlockedOrderEvent(
      orderId,
      'No event in needs_review or failed status to re-date',
    );

    const now = new Date();
    await this.db.transaction(async (tx) => {
      // Check if voucher was never synced in Tally
      const voucherAlreadySynced = order.tallySoGuid && order.tallySoSyncedAt;

      if (!voucherAlreadySynced && blocked.eventType === 'create') {
        // Rewrite the create event payload in-place
        const oldPayload = (blocked.payload as Record<string, unknown> | null) ?? {};
        const oldSalesOrder = oldPayload.salesOrder as Record<string, unknown> | undefined;
        const oldDate = (oldPayload.date as string | undefined) ?? order.orderedAt?.toISOString()?.slice(0, 10);
        const newPayload = {
          ...oldPayload,
          date: input.newDate,
          salesOrder: oldSalesOrder
            ? {
                ...oldSalesOrder,
                date: input.newDate,
                narration: `${(oldSalesOrder.narration as string | undefined) || ''} (Original order date: ${oldDate})`.trim(),
              }
            : oldPayload.salesOrder,
        };

        await tx
          .update(tallyOutbox)
          .set(this.resetOutboxPatch(actor.id, now, newPayload))
          .where(eq(tallyOutbox.id, blocked.id));

        await tx.update(orders).set({ syncStatus: 'pending', updatedAt: now }).where(eq(orders.id, orderId));
      } else {
        // Voucher already exists in Tally: mark current blocked as reviewed and queue an 'alter' event
        const [maxSeqRow] = await tx
          .select({ maxSeq: max(tallyOutbox.eventSeq) })
          .from(tallyOutbox)
          .where(eq(tallyOutbox.orderId, orderId));

        const nextSeq = (maxSeqRow?.maxSeq ?? 1) + 1;

        await tx
          .update(tallyOutbox)
          .set({
            status: 'synced',
            reviewedBy: actor.id,
            reviewedAt: now,
            updatedAt: now,
          })
          .where(eq(tallyOutbox.id, blocked.id));

        await tx.insert(tallyOutbox).values({
          companyId: order.companyId,
          orderId,
          kind: 'sales_order',
          refId: order.id,
          action: 'upsert',
          eventSeq: nextSeq,
          eventType: 'alter',
          tallyGuid: blocked.tallyGuid,
          payload: {
            ref: realVoucherNo(order.voucherNo) ?? order.number.toString(),
            date: input.newDate,
            reason: input.reason,
          },
          status: 'pending',
          nextRetryAt: now,
        });

        await tx.update(orders).set({ syncStatus: 'pending', updatedAt: now }).where(eq(orders.id, orderId));
      }

      await tx.insert(auditLog).values({
        companyId: order.companyId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: 'admin',
        module: 'tally_outbox',
        action: 'review_redate',
        ref: realVoucherNo(order.voucherNo) ?? order.number.toString(),
        before: blocked.status,
        after: `Redated to ${input.newDate}`,
        targetType: 'tally_outbox',
        targetId: blocked.id,
        reason: input.reason,
        details: { newDate: input.newDate },
      });
    });

    return { success: true, orderId, newDate: input.newDate };
  }

  // Resolve action: either (a) verify manual entry via connector lookup, or (b) abandon order and void later events
  async resolve(actor: AuthUser, orderId: string, input: { action: 'entered_manually' | 'abandon'; reason: string }) {
    const { order, blocked } = await this.loadBlockedOrderEvent(
      orderId,
      'No event in needs_review or failed status to resolve',
    );

    const now = new Date();
    await this.db.transaction(async (tx) => {
      if (input.action === 'entered_manually') {
        // Connector will perform single-voucher lookup in Tally before marking it synced
        await tx
          .update(tallyOutbox)
          .set({
            eventType: 'verify_manual',
            status: 'pending',
            nextRetryAt: now,
            claimedBy: null,
            claimedUntil: null,
            reviewedBy: actor.id,
            reviewedAt: now,
            updatedAt: now,
          })
          .where(eq(tallyOutbox.id, blocked.id));

        await tx.update(orders).set({ syncStatus: 'syncing', updatedAt: now }).where(eq(orders.id, orderId));
      } else {
        // Abandon order: cancel order and void all pending events for it
        await tx
          .update(orders)
          .set({
            status: 'Cancelled',
            syncStatus: 'failed',
            updatedAt: now,
          })
          .where(eq(orders.id, orderId));

        await tx
          .update(tallyOutbox)
          .set({
            status: 'failed',
            errorMessage: `Order abandoned by admin: ${input.reason}`,
            claimedBy: null,
            claimedUntil: null,
            reviewedBy: actor.id,
            reviewedAt: now,
            updatedAt: now,
          })
          .where(and(eq(tallyOutbox.orderId, orderId), ne(tallyOutbox.status, 'synced')));
      }

      await tx.insert(auditLog).values({
        companyId: order.companyId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: 'admin',
        module: 'tally_outbox',
        action: `review_resolve_${input.action}`,
        ref: realVoucherNo(order.voucherNo) ?? order.number.toString(),
        before: blocked.status,
        after: input.action === 'entered_manually' ? 'verify_manual' : 'abandoned',
        targetType: 'tally_outbox',
        targetId: blocked.id,
        reason: input.reason,
        details: { action: input.action },
      });
    });

    return { success: true, orderId, action: input.action };
  }
}
