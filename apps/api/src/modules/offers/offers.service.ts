import type { Offer, OfferInput, ReminderSettings, ReminderSettingsInput } from '@cz/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, gt, isNull, sql } from 'drizzle-orm';
import { AuditService, changed, created, deleted } from '../../common/audit/audit.service.js';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import { notFound } from '../../common/errors/app-error.js';
import type { Db, Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { customers, invoices, proformaOffers } from '../../database/schema/index.js';
import { invoiceRef, receivable, reminderOf } from '../invoices/invoices.service.js';
import { SettingsService } from '../settings/settings.service.js';

const MODULE = 'Offers';

@Injectable()
export class OffersService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
  ) {}

  list(viewer: AuthUser): Promise<Offer[]> {
    return this.db
      .select({ id: proformaOffers.id, label: proformaOffers.label, type: proformaOffers.type, minAmount: proformaOffers.minAmount, pct: proformaOffers.pct, active: proformaOffers.active, note: proformaOffers.note })
      .from(proformaOffers)
      .where(and(eq(proformaOffers.companyId, companyOf(viewer)), isNull(proformaOffers.deletedAt)))
      .orderBy(asc(proformaOffers.createdAt), asc(proformaOffers.minAmount));
  }

  create(actor: AuthUser, input: OfferInput): Promise<Offer> {
    return this.db.transaction(async (tx) => {
      const [offer] = await tx.insert(proformaOffers).values({ ...input, companyId: companyOf(actor) }).returning();
      await this.audit.record(tx, actor, created(MODULE, input.label));
      return this.toOffer(offer!);
    });
  }

  update(actor: AuthUser, id: string, input: OfferInput): Promise<Offer> {
    return this.db.transaction(async (tx) => {
      const offer = await this.find(tx, id, companyOf(actor));
      const [next] = await tx.update(proformaOffers).set(input).where(eq(proformaOffers.id, id)).returning();
      await this.audit.record(tx, actor, changed(MODULE, input.label, offer, input));
      return this.toOffer(next!);
    });
  }

  setActive(actor: AuthUser, id: string, active: boolean): Promise<Offer> {
    return this.db.transaction(async (tx) => {
      const offer = await this.find(tx, id, companyOf(actor));
      const [next] = await tx.update(proformaOffers).set({ active }).where(eq(proformaOffers.id, id)).returning();
      await this.audit.record(tx, actor, changed(MODULE, offer.label, { active: offer.active }, { active }, 'Activate/Deactivate'));
      return this.toOffer(next!);
    });
  }

  // Offers are soft-deleted, so orders keep the offer they were priced with.
  remove(actor: AuthUser, id: string): Promise<void> {
    return this.db.transaction(async (tx) => {
      const offer = await this.find(tx, id, companyOf(actor));
      await tx.update(proformaOffers).set({ deletedAt: new Date(), active: false }).where(eq(proformaOffers.id, id));
      await this.audit.record(tx, actor, deleted(MODULE, offer.label));
    });
  }

  // The settings with a live preview of how the countdown reads on a few open invoices.
  async reminders(viewer: AuthUser): Promise<ReminderSettings> {
    const companyId = companyOf(viewer);
    const current = await this.settings.reminders(companyId);
    const open = await this.db
      .select({ invoice: invoices, business: customers.business })
      .from(invoices)
      .innerJoin(customers, eq(customers.id, invoices.customerId))
      .where(and(receivable, eq(invoices.companyId, companyId), gt(sql`${invoices.total} - ${invoices.paid}`, 0)))
      .orderBy(asc(invoices.number))
      .limit(4);
    return {
      ...current,
      preview: open.map(({ invoice, business }) => ({ id: invoice.id, number: invoiceRef(invoice), business, reminder: reminderOf(invoice, current.reminderDays) })),
    };
  }

  setReminders(actor: AuthUser, input: ReminderSettingsInput): Promise<ReminderSettings> {
    return this.db
      .transaction(async (tx) => {
        const before = await this.settings.reminders(companyOf(actor), tx);
        await this.settings.setReminders(tx, companyOf(actor), input);
        await this.audit.record(tx, actor, changed('Settings', 'Settings', { ...before }, { ...input }, 'Update settings'));
      })
      .then(() => this.reminders(actor));
  }

  private async find(tx: Tx, id: string, companyId: string) {
    const [offer] = await tx
      .select()
      .from(proformaOffers)
      .where(and(eq(proformaOffers.id, id), eq(proformaOffers.companyId, companyId), isNull(proformaOffers.deletedAt)))
      .for('update');
    if (!offer) throw notFound('Offer');
    return offer;
  }

  private toOffer(o: typeof proformaOffers.$inferSelect): Offer {
    return { id: o.id, label: o.label, type: o.type, minAmount: o.minAmount, pct: o.pct, active: o.active, note: o.note };
  }
}
