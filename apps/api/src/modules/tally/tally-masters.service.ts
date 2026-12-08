import type {
  ConnectorBatch,
  ConnectorListsInput,
  TallyLedger,
  TallyParty,
  TallyPrice,
  TallyStockCategory,
  TallyStockGroup,
  TallyStockMaster,
} from '@cz/contracts';
import { istDate, type TallyErrorKind, type Unit } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNull, max, or, sql } from 'drizzle-orm';
import { AuditService, changed, created } from '../../common/audit/audit.service.js';
import { CredentialsService } from '../../common/auth/credentials.service.js';
import type { Db, Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import {
  agentCompanies,
  agents,
  categories,
  companies,
  customerCompanies,
  customers,
  masterCache,
  products,
  stockCategories,
  tallyErrors,
  tallyOutbox,
  tallyParties,
  users,
  type TallyOutboxKind,
} from '../../database/schema/index.js';
import { cityOf } from '../customers/customers.service.js';
import { itemRate, itemReorderLevel, itemSortNo, itemWidth } from './item-fields.js';
import { Rejected, type SyncActor, TallyIngestService } from './tally-ingest.service.js';

const lower = (value: string) => value.trim().toLowerCase();

// Whether a reading holds the rates already stored. An item's AlterID doesn't move when the platform only just started
// asking for rates, so the stored list is the only way to tell a first reading from one that changed nothing.
const samePrices = (stored: unknown, read: TallyPrice[]) => JSON.stringify(stored ?? []) === JSON.stringify(read);

function unitOf(tally: string): Unit | null {
  const unit = lower(tally).replaceAll('.', '');
  if (['m', 'mt', 'mtr', 'mtrs', 'meter', 'meters', 'metre', 'metres'].includes(unit)) return 'Meters';
  if (['kg', 'kgs', 'kilogram', 'kilograms'].includes(unit)) return 'Kgs';
  if (['pc', 'pcs', 'piece', 'pieces', 'nos', 'no', 'unit', 'units'].includes(unit)) return 'Pieces';
  if (['pr', 'prs', 'pair', 'pairs'].includes(unit)) return 'Pairs';
  if (['bdl', 'bdls', 'bundle', 'bundles'].includes(unit)) return 'Bundles';
  return null;
}

// Tally's Dimension is free text; the catalogue keeps a width in centimetres, so anything unreadable leaves the old one.
function widthOf(dimension: string): number | null {
  const value = Number(dimension.replaceAll(',', '').trim());
  return dimension.trim() && Number.isFinite(value) && value >= 0 ? Math.min(value, 9999.99) : null;
}

// The address as the platform keeps it: Tally's lines, then the PIN unless the lines already carry it.
function addressOf(ledger: TallyLedger) {
  const lines = ledger.address
    .map((line) => line.trim())
    .filter(Boolean)
    .join(', ');
  return lines && ledger.pin && !lines.includes(ledger.pin) ? `${lines} – ${ledger.pin}` : lines;
}

function formatPartyFallbackAddress(party: { address?: string; state?: string; pin?: string }): string {
  if (party.address) return party.address;
  if (!party.state) return '—';
  if (party.pin) return `${party.state} – ${party.pin}`;
  return party.state;
}

function resolveStockItemGstRate(itemGst: number, groupGst: number, namedGst: number): number {
  if (itemGst > 0) return itemGst;
  if (groupGst > 0) return groupGst;
  return namedGst;
}

// Masters read from one company's books: party ledgers, stock groups and stock items, matched by GUID first.
@Injectable()
export class TallyMastersService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
    private readonly ingest: TallyIngestService,
    private readonly credentials: CredentialsService,
  ) {}

  ledgers(runId: string, companyId: string, ledgers: readonly TallyLedger[]) {
    return this.each(runId, companyId, 'ledger', ledgers, (tx, ledger, actor) =>
      this.ledger(tx, runId, companyId, ledger, actor),
    );
  }

  // The names the office picks from instead of typing: the sales and bank ledgers as Tally has them now.
  async lists(companyId: string, input: Omit<ConnectorListsInput, 'runId'>) {
    const names = (list: readonly string[]) =>
      [...new Set(list.map((name) => name.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const now = new Date().toISOString();
    const [before] = await this.db
      .select({ lists: companies.tallyLists })
      .from(companies)
      .where(eq(companies.id, companyId));
    // A read that didn't look at the item masters keeps what the last one that did saw.
    const itemFieldsSeen = input.itemFieldsSeen ? { ...input.itemFieldsSeen, at: now } : before?.lists.itemFieldsSeen;
    await this.db
      .update(companies)
      .set({
        tallyLists: {
          salesLedgers: names(input.salesLedgers),
          bankLedgers: names(input.bankLedgers),
          fetchedAt: now,
          ...(itemFieldsSeen ? { itemFieldsSeen } : {}),
        },
      })
      .where(eq(companies.id, companyId));
    if (input.agentGroups?.length) {
      const uniqueGroups = names(input.agentGroups);
      await this.db.transaction(async (tx) => {
        for (const groupName of uniqueGroups) {
          await this.ensureAgentForCompany(tx, companyId, groupName, {});
        }
      });
    }
  }

  stockGroups(runId: string, companyId: string, groups: readonly TallyStockGroup[]) {
    return this.each(runId, companyId, 'stock_group', groups, (tx, group, actor) =>
      this.stockGroup(tx, runId, companyId, group, actor),
    );
  }

  stockCategories(runId: string, companyId: string, rows: readonly TallyStockCategory[]) {
    return this.each(runId, companyId, 'stock_category', rows, (tx, row, actor) =>
      this.stockCategory(tx, companyId, row, actor),
    );
  }

  stockItems(runId: string, companyId: string, items: readonly TallyStockMaster[]) {
    return this.each(runId, companyId, 'stock_item', items, (tx, item, actor) =>
      this.stockItem(tx, runId, companyId, item, actor),
    );
  }

  // A write the connector found already made in Tally takes Tally's master as it stands.
  adoptLedger(tx: Tx, runId: string, companyId: string, ledger: TallyLedger, actor: SyncActor) {
    return this.ledger(tx, runId, companyId, ledger, actor);
  }

  adoptStockGroup(tx: Tx, runId: string, companyId: string, group: TallyStockGroup, actor: SyncActor) {
    return this.stockGroup(tx, runId, companyId, group, actor);
  }

  adoptStockItem(tx: Tx, runId: string, companyId: string, item: TallyStockMaster, actor: SyncActor) {
    return this.stockItem(tx, runId, companyId, item, actor);
  }

  // Sundry Debtors of the company that no customer matches yet, for the office to link.
  async parties(companyId: string): Promise<{ items: TallyParty[] }> {
    const rows = await this.db
      .select()
      .from(tallyParties)
      .where(and(eq(tallyParties.companyId, companyId), isNull(tallyParties.customerId)))
      .orderBy(asc(tallyParties.name));
    return {
      items: rows.map(
        ({ tallyGuid: _, tallyAlterId: __, seenAt: ___, customerId: ____, mailingDetails: _____, ...party }) => party,
      ),
    };
  }

  private async importSingleParty(tx: Tx, companyId: string, party: typeof tallyParties.$inferSelect, actor: SyncActor) {
    const loginId = await this.credentials.nextLoginId(tx, 'customer');
    const { passwordHash } = await this.credentials.temporaryPassword('customer');
    const email = party.email.trim() ? party.email.trim() : null;
    const [user] = await tx
      .insert(users)
      .values({ kind: 'customer', loginId, email, passwordHash })
      .returning({ id: users.id });

    const address = formatPartyFallbackAddress(party);
    const [newCust] = await tx
      .insert(customers)
      .values({
        userId: user!.id,
        business: party.name.trim(),
        contact: party.contact.trim() || party.mailingName.trim() || party.name.trim() || '—',
        mobile: party.mobile.trim() || '—',
        email,
        gstNo: party.gstin || null,
        city: cityOf(address) || party.state.trim() || '—',
        address,
      })
      .returning({ id: customers.id });

    const customerId = newCust!.id;
    await tx
      .insert(customerCompanies)
      .values({
        customerId,
        companyId,
        tallyLedgerName: party.name,
        tallyLedgerGroup: party.tallyLedgerGroup,
        tallyDeliveryPlace: party.deliveryPlace,
        tallyTransportName: party.transportName,
        tallyGuid: party.tallyGuid,
        tallyMasterId: null,
        tallyAlterId: party.tallyAlterId,
        tallySyncedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [customerCompanies.customerId, customerCompanies.companyId],
        set: {
          tallyGuid: party.tallyGuid,
          tallyLedgerName: party.name,
          tallyAlterId: party.tallyAlterId,
          tallySyncedAt: new Date(),
          removedAt: null,
          ...(party.tallyLedgerGroup ? { tallyLedgerGroup: party.tallyLedgerGroup } : {}),
          ...(party.deliveryPlace !== undefined ? { tallyDeliveryPlace: party.deliveryPlace } : {}),
          ...(party.transportName !== undefined ? { tallyTransportName: party.transportName } : {}),
        },
      });

    await tx.update(tallyParties).set({ customerId }).where(eq(tallyParties.id, party.id));
    await this.audit.recordAs(tx, actor, created('Customers', party.name, 'Tally sync — imported party ledger'));
  }

  // Import all unlinked Tally parties into customers
  async importParties(companyId: string, actor: SyncActor): Promise<{ imported: number }> {
    return this.db.transaction(async (tx) => {
      const unlinked = await tx
        .select()
        .from(tallyParties)
        .where(and(eq(tallyParties.companyId, companyId), isNull(tallyParties.customerId)))
        .for('update');
      let count = 0;
      await unlinked.reduce<Promise<void>>(
        (chain, party) =>
          chain.then(async () => {
            await this.importSingleParty(tx, companyId, party, actor);
            count++;
          }),
        Promise.resolve(),
      );
      return { imported: count };
    });
  }

  private async syncAgentLedger(tx: Tx, companyId: string, ledger: TallyLedger, gstin: string): Promise<boolean> {
    const [agent] = await tx
      .select({
        id: agents.id,
        currentGroup: agentCompanies.tallyLedgerGroup,
        deliveryPlace: agentCompanies.tallyDeliveryPlace,
        transportName: agentCompanies.tallyTransportName,
      })
      .from(agents)
      .innerJoin(agentCompanies, and(eq(agentCompanies.agentId, agents.id), eq(agentCompanies.companyId, companyId)))
      .where(
        or(
          sql`lower(trim(${agents.name})) = ${lower(ledger.name)}`,
          gstin ? sql`upper(${agents.gstPan}) = ${gstin}` : sql`false`,
        ),
      )
      .limit(1);
    if (!agent) return false;
    const next = {
      ...(ledger.group && agent.currentGroup !== ledger.group ? { tallyLedgerGroup: ledger.group } : {}),
      ...(ledger.deliveryPlace !== undefined && ledger.deliveryPlace !== agent.deliveryPlace
        ? { tallyDeliveryPlace: ledger.deliveryPlace }
        : {}),
      ...(ledger.transportName !== undefined && ledger.transportName !== agent.transportName
        ? { tallyTransportName: ledger.transportName }
        : {}),
    };
    if (Object.keys(next).length) {
      await tx
        .update(agentCompanies)
        .set(next)
        .where(and(eq(agentCompanies.agentId, agent.id), eq(agentCompanies.companyId, companyId)));
    }
    return true;
  }

  private async linkGroupCustomersToAgent(tx: Tx, companyId: string, groupName: string, agentId: string) {
    const clean = groupName.trim();
    if (!clean) return;
    await tx
      .update(customerCompanies)
      .set({ agentId })
      .where(
        and(
          eq(customerCompanies.companyId, companyId),
          isNull(customerCompanies.agentId),
          eq(sql`lower(trim(${customerCompanies.tallyLedgerGroup}))`, lower(clean)),
        ),
      );
  }

  private async agentForGroup(tx: Tx, companyId: string, groupName: string): Promise<string | null> {
    const clean = groupName.trim();
    if (!clean) return null;
    const [row] = await tx
      .select({ id: agents.id })
      .from(agents)
      .innerJoin(agentCompanies, and(eq(agentCompanies.agentId, agents.id), eq(agentCompanies.companyId, companyId)))
      .where(eq(sql`lower(trim(${agents.name}))`, lower(clean)))
      .limit(1);
    return row?.id ?? null;
  }

  private async ensureAgentForCompany(
    tx: Tx,
    companyId: string,
    name: string,
    opts: { gstPan?: string; mobile?: string; territory?: string; address?: string; group?: string; deliveryPlace?: string; transportName?: string },
  ): Promise<{ id: string; created: boolean }> {
    const existing = await this.agentForGroup(tx, companyId, name);
    if (existing) {
      await this.linkGroupCustomersToAgent(tx, companyId, name, existing);
      return { id: existing, created: false };
    }
    const loginId = await this.credentials.nextLoginId(tx, 'agent');
    const { passwordHash } = await this.credentials.temporaryPassword('agent');
    const [user] = await tx
      .insert(users)
      .values({ kind: 'agent', loginId, passwordHash })
      .returning({ id: users.id });
    const [newAgent] = await tx
      .insert(agents)
      .values({
        userId: user!.id,
        name: name.trim(),
        agency: '',
        gstPan: opts.gstPan ?? '',
        mobile: opts.mobile || '—',
        territory: opts.territory ?? '',
        address: opts.address ?? '',
        commissionPct: 0,
        joinedOn: istDate(Date.now()),
      })
      .returning({ id: agents.id });
    await tx
      .insert(agentCompanies)
      .values({
        agentId: newAgent!.id,
        companyId,
        tallyLedgerGroup: opts.group ?? '',
        tallyDeliveryPlace: opts.deliveryPlace ?? '',
        tallyTransportName: opts.transportName ?? '',
      })
      .onConflictDoNothing();
    await this.linkGroupCustomersToAgent(tx, companyId, name, newAgent!.id);
    return { id: newAgent!.id, created: true };
  }

  private async fillUnchangedLinkedLedger(
    tx: Tx,
    companyId: string,
    ledger: TallyLedger,
    linked: {
      customerId: string;
      tallyAlterId: number | null;
      tallyLedgerGroup: string | null;
      tallyDeliveryPlace: string | null;
      tallyTransportName: string | null;
    },
  ) {
    const fill = {
      ...(ledger.group !== undefined && ledger.group !== linked.tallyLedgerGroup ? { tallyLedgerGroup: ledger.group } : {}),
      ...(ledger.deliveryPlace !== undefined && ledger.deliveryPlace !== linked.tallyDeliveryPlace
        ? { tallyDeliveryPlace: ledger.deliveryPlace }
        : {}),
      ...(ledger.transportName !== undefined && ledger.transportName !== linked.tallyTransportName
        ? { tallyTransportName: ledger.transportName }
        : {}),
    };
    if (Object.keys(fill).length) {
      await tx
        .update(customerCompanies)
        .set(fill)
        .where(and(eq(customerCompanies.companyId, companyId), eq(customerCompanies.customerId, linked.customerId)));
    }
  }

  private async findMatchingCustomerForLedger(
    tx: Tx,
    companyId: string,
    ledger: TallyLedger,
    gstin: string,
  ): Promise<{ customerId: string; companyAssigned: string | null } | undefined> {
    const noGstin = sql`coalesce(${customers.gstNo}, '') = ''`;
    const inCompany = and(eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt));
    const byName = and(
      inCompany,
      noGstin,
      or(
        sql`lower(${customerCompanies.tallyLedgerName}) = ${lower(ledger.name)}`,
        sql`lower(${customers.business}) = ${lower(ledger.name)}`,
      ),
    );
    const rows = await tx
      .select({ customerId: customers.id, companyAssigned: customerCompanies.companyId })
      .from(customers)
      .leftJoin(
        customerCompanies,
        and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId)),
      )
      .where(
        and(
          or(isNull(customerCompanies.tallyGuid), eq(customerCompanies.tallyGuid, ledger.guid)),
          gstin ? or(sql`upper(${customers.gstNo}) = ${gstin}`, byName) : byName,
        ),
      )
      .orderBy(desc(sql`coalesce(upper(${customers.gstNo}) = ${gstin}, false)`))
      .limit(1);
    return rows[0];
  }

  private async createCustomerFromLedger(
    tx: Tx,
    companyId: string,
    ledger: TallyLedger,
    gstin: string,
    staged: Record<string, unknown> & { contact: string; mailingName: string; mobile: string; email: string; state: string; pin: string; address: string; tallyAlterId: number; seenAt: Date },
    actor: SyncActor,
  ) {
    if (ledger.name.trim().toLowerCase().startsWith('walk-in')) {
      await tx
        .insert(tallyParties)
        .values({ companyId, tallyGuid: ledger.guid, ...staged } as typeof tallyParties.$inferInsert)
        .onConflictDoUpdate({
          target: [tallyParties.companyId, tallyParties.tallyGuid],
          set: staged,
        });
      return;
    }

    const loginId = await this.credentials.nextLoginId(tx, 'customer');
    const { passwordHash } = await this.credentials.temporaryPassword('customer');
    const email = staged.email || null;
    const [user] = await tx
      .insert(users)
      .values({ kind: 'customer', loginId, email, passwordHash })
      .returning({ id: users.id });

    const address = formatPartyFallbackAddress(staged);
    const [newCust] = await tx
      .insert(customers)
      .values({
        userId: user!.id,
        business: ledger.name.trim(),
        contact: staged.contact || staged.mailingName || ledger.name.trim() || '—',
        mobile: staged.mobile || '—',
        email,
        gstNo: gstin || null,
        city: cityOf(address) || staged.state || '—',
        address,
      })
      .returning({ id: customers.id });

    const customerId = newCust!.id;
    const groupAgentId = await this.agentForGroup(tx, companyId, ledger.group);
    await tx
      .insert(customerCompanies)
      .values({
        customerId,
        companyId,
        ...(groupAgentId ? { agentId: groupAgentId } : {}),
        tallyLedgerName: ledger.name,
        tallyLedgerGroup: ledger.group,
        tallyDeliveryPlace: ledger.deliveryPlace ?? '',
        tallyTransportName: ledger.transportName ?? '',
        tallyGuid: ledger.guid,
        tallyMasterId: null,
        tallyAlterId: ledger.alterId,
        tallySyncedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [customerCompanies.customerId, customerCompanies.companyId],
        set: {
          tallyGuid: ledger.guid,
          tallyLedgerName: ledger.name,
          tallyAlterId: ledger.alterId,
          tallySyncedAt: new Date(),
          removedAt: null,
          ...(ledger.group ? { tallyLedgerGroup: ledger.group } : {}),
          ...(groupAgentId ? { agentId: sql`coalesce(${customerCompanies.agentId}, ${groupAgentId})` } : {}),
          ...(ledger.deliveryPlace !== undefined ? { tallyDeliveryPlace: ledger.deliveryPlace } : {}),
          ...(ledger.transportName !== undefined ? { tallyTransportName: ledger.transportName } : {}),
        },
      });

    await tx
      .insert(tallyParties)
      .values({ companyId, tallyGuid: ledger.guid, customerId, ...staged } as typeof tallyParties.$inferInsert)
      .onConflictDoUpdate({
        target: [tallyParties.companyId, tallyParties.tallyGuid],
        set: { ...staged, customerId },
      });

    await this.audit.recordAs(
      tx,
      actor,
      created('Customers', ledger.name.trim(), 'Tally sync — party auto-imported'),
    );
  }

  private buildStagedLedger(ledger: TallyLedger, gstin: string) {
    return {
      name: ledger.name,
      tallyLedgerGroup: ledger.group,
      gstin,
      mailingName: ledger.mailingName,
      address: addressOf(ledger),
      state: ledger.state,
      pin: ledger.pin,
      contact: ledger.contact,
      mobile: ledger.mobile,
      email: ledger.email,
      ...(ledger.deliveryPlace !== undefined ? { deliveryPlace: ledger.deliveryPlace } : {}),
      ...(ledger.transportName !== undefined ? { transportName: ledger.transportName } : {}),
      ...(ledger.mailing !== undefined ? { mailingDetails: ledger.mailing } : {}),
      tallyAlterId: ledger.alterId,
      seenAt: new Date(),
    };
  }

  private async createAgentFromLedger(
    tx: Tx,
    companyId: string,
    ledger: TallyLedger,
    gstin: string,
    staged: ReturnType<TallyMastersService['buildStagedLedger']>,
    actor: SyncActor,
  ) {
    const { created: isNew } = await this.ensureAgentForCompany(tx, companyId, ledger.name, {
      gstPan: gstin,
      mobile: staged.mobile || '—',
      territory: cityOf(staged.address) || staged.state || '',
      address: staged.address || '',
      group: ledger.group,
      deliveryPlace: ledger.deliveryPlace ?? '',
      transportName: ledger.transportName ?? '',
    });
    if (isNew) {
      await this.audit.recordAs(
        tx,
        actor,
        created('Agents', ledger.name.trim(), 'Tally sync — agent auto-imported'),
      );
    }
  }

  // A party is found by its GUID, then among existing customers by GSTIN or name; otherwise auto-created from Tally.
  private async ledger(tx: Tx, runId: string, companyId: string, ledger: TallyLedger, actor: SyncActor) {
    const gstin = ledger.gstin.trim().toUpperCase();
    if (await this.syncAgentLedger(tx, companyId, ledger, gstin)) return;
    if (/\b(agent|agents|broker|brokers|commission\s+agent|commission\s+agents)\b/i.test(ledger.group)) {
      const staged = this.buildStagedLedger(ledger, gstin);
      await this.createAgentFromLedger(tx, companyId, ledger, gstin, staged, actor);
      return;
    }

    const [linked] = await tx
      .select({
        customerId: customerCompanies.customerId,
        tallyAlterId: customerCompanies.tallyAlterId,
        tallyLedgerGroup: customerCompanies.tallyLedgerGroup,
        tallyDeliveryPlace: customerCompanies.tallyDeliveryPlace,
        tallyTransportName: customerCompanies.tallyTransportName,
        removedAt: customerCompanies.removedAt,
      })
      .from(customerCompanies)
      .where(and(eq(customerCompanies.companyId, companyId), eq(customerCompanies.tallyGuid, ledger.guid)))
      .for('update');
    if (linked?.tallyAlterId != null && ledger.alterId <= linked.tallyAlterId) {
      await this.fillUnchangedLinkedLedger(tx, companyId, ledger, linked);
      return;
    }

    const staged = this.buildStagedLedger(ledger, gstin);

    const matching = linked ? undefined : await this.findMatchingCustomerForLedger(tx, companyId, ledger, gstin);

    if (!linked && !matching) {
      await this.createCustomerFromLedger(tx, companyId, ledger, gstin, staged, actor);
      return;
    }

    const customerId = linked ? linked.customerId : matching!.customerId;
    // The office took this company off the customer: Tally's copy is kept for the party list, but it doesn't put the
    // company back on the customer or change the customer.
    if (linked?.removedAt) {
      await tx
        .insert(tallyParties)
        .values({ companyId, tallyGuid: ledger.guid, ...staged, customerId })
        .onConflictDoUpdate({
          target: [tallyParties.companyId, tallyParties.tallyGuid],
          set: { ...staged, customerId },
        });
      return;
    }
    if (linked) await this.superseded(tx, runId, companyId, 'ledger', customerId, ledger.name);
    const [before] = await tx.select().from(customers).where(eq(customers.id, customerId)).for('update');
    // Tally owns the party's tax and contact details; the business name and login email stay the platform's, so companies never rename each other's customer.
    const address = staged.address || before!.address;
    const next = {
      gstNo: gstin || before!.gstNo,
      address,
      city: cityOf(address),
      contact: ledger.contact.trim() || before!.contact,
      mobile: ledger.mobile.trim() || before!.mobile,
    };
    const entry = changed('Customers', before!.business, before!, next, 'Tally sync — party ledger');
    if (entry) await tx.update(customers).set(next).where(eq(customers.id, customerId));
    const groupAgentId = await this.agentForGroup(tx, companyId, ledger.group);
    await tx
      .insert(customerCompanies)
      .values({
        customerId,
        companyId,
        ...(groupAgentId ? { agentId: groupAgentId } : {}),
        tallyGuid: ledger.guid,
        tallyLedgerName: ledger.name,
        tallyLedgerGroup: ledger.group,
        tallyDeliveryPlace: ledger.deliveryPlace ?? '',
        tallyTransportName: ledger.transportName ?? '',
        tallyMasterId: ledger.masterId,
        tallyAlterId: ledger.alterId,
        tallySyncedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [customerCompanies.customerId, customerCompanies.companyId],
        set: {
          tallyGuid: ledger.guid,
          tallyLedgerName: ledger.name,
          tallyMasterId: ledger.masterId,
          tallyAlterId: ledger.alterId,
          tallySyncedAt: new Date(),
          // Only a group actually read replaces what is held; a connector too old to send one leaves the group alone.
          ...(ledger.group ? { tallyLedgerGroup: ledger.group } : {}),
          ...(groupAgentId ? { agentId: sql`coalesce(${customerCompanies.agentId}, ${groupAgentId})` } : {}),
          // Same for the mailing fields: an older connector sends neither, so what is held stays.
          ...(ledger.deliveryPlace !== undefined ? { tallyDeliveryPlace: ledger.deliveryPlace } : {}),
          ...(ledger.transportName !== undefined ? { tallyTransportName: ledger.transportName } : {}),
        },
      });
    await tx
      .insert(tallyParties)
      .values({ companyId, tallyGuid: ledger.guid, ...staged, customerId })
      .onConflictDoUpdate({ target: [tallyParties.companyId, tallyParties.tallyGuid], set: { ...staged, customerId } });
    await this.audit.recordAs(tx, actor, entry);
  }

  private async stockGroup(tx: Tx, runId: string, companyId: string, group: TallyStockGroup, actor: SyncActor) {
    const identity = {
      tallyName: group.name,
      tallyGuid: group.guid,
      tallyMasterId: group.masterId,
      tallyAlterId: group.alterId,
      tallySyncedAt: new Date(),
    };
    const [linked] = await tx
      .select()
      .from(categories)
      .where(and(eq(categories.companyId, companyId), eq(categories.tallyGuid, group.guid)))
      .for('update');
    // A category the office deleted stays deleted, and nothing newer than the last read means nothing to take.
    if (linked && (linked.deletedAt || (linked.tallyAlterId != null && group.alterId <= linked.tallyAlterId))) return;
    const [named] = linked
      ? [linked]
      : await tx
          .select()
          .from(categories)
          .where(
            and(
              eq(categories.companyId, companyId),
              isNull(categories.tallyGuid),
              isNull(categories.deletedAt),
              sql`lower(${categories.name}) = ${lower(group.name)}`,
            ),
          )
          .limit(1);
    if (named) {
      if (linked) await this.superseded(tx, runId, companyId, 'stock_group', named.id, named.name);
      await tx
        .update(categories)
        .set({ ...identity, name: group.name, gstRate: group.gstRate ?? 0 })
        .where(eq(categories.id, named.id));
      await this.audit.recordAs(
        tx,
        actor,
        changed('Categories', named.name, { name: named.name }, { name: group.name }, 'Tally sync — stock group'),
      );
      return;
    }
    const [last] = await tx
      .select({ sort: max(categories.sort) })
      .from(categories)
      .where(eq(categories.companyId, companyId));
    await tx.insert(categories).values({
      companyId,
      name: group.name,
      description: '',
      gstRate: group.gstRate ?? 0,
      sort: (last?.sort ?? -1) + 1,
      ...identity,
    });
    await this.audit.recordAs(tx, actor, created('Categories', group.name, 'Tally sync — stock group'));
  }

  // A category read by its GUID: the name is what the platform shows, but the GUID is what lets a later rename reach every product filed under it.
  private async stockCategory(tx: Tx, companyId: string, row: TallyStockCategory, actor: SyncActor) {
    const identity = {
      tallyName: row.name,
      tallyGuid: row.guid,
      tallyMasterId: row.masterId,
      tallyAlterId: row.alterId,
      tallySyncedAt: new Date(),
    };
    const [linked] = await tx
      .select()
      .from(stockCategories)
      .where(and(eq(stockCategories.companyId, companyId), eq(stockCategories.tallyGuid, row.guid)))
      .for('update');
    // A category the office deleted stays deleted, and nothing newer than the last read means nothing to take.
    if (linked && (linked.deletedAt || (linked.tallyAlterId != null && row.alterId <= linked.tallyAlterId))) return;
    const named =
      linked ??
      (
        await tx
          .select()
          .from(stockCategories)
          .where(
            and(
              eq(stockCategories.companyId, companyId),
              isNull(stockCategories.tallyGuid),
              isNull(stockCategories.deletedAt),
              sql`lower(${stockCategories.name}) = ${lower(row.name)}`,
            ),
          )
          .limit(1)
      )[0];
    if (named) {
      await tx
        .update(stockCategories)
        .set({ ...identity, name: row.name })
        .where(eq(stockCategories.id, named.id));
      // Products hold the name as text; the link is filled in from either spelling so the rename below reaches them.
      await tx
        .update(products)
        .set({ tallyCategoryId: named.id })
        .where(
          and(
            eq(products.companyId, companyId),
            inArray(sql`lower(${products.tallyCategory})`, [lower(named.name), lower(row.name)]),
          ),
        );
      if (named.name !== row.name) {
        await tx.update(products).set({ tallyCategory: row.name }).where(eq(products.tallyCategoryId, named.id));
        await this.audit.recordAs(
          tx,
          actor,
          changed(
            'Stock categories',
            named.name,
            { name: named.name },
            { name: row.name },
            'Tally sync — stock category renamed',
          ),
        );
      }
      return;
    }
    await tx.insert(stockCategories).values({ companyId, name: row.name, ...identity });
    await this.audit.recordAs(tx, actor, created('Stock categories', row.name, 'Tally sync — stock category'));
  }

  private async shouldSkipStockItem(
    tx: Tx,
    companyId: string,
    item: TallyStockMaster,
    linked: typeof products.$inferSelect | undefined,
    sortNo: string,
    width: number | null,
    reorder: number | null,
  ): Promise<boolean> {
    if (!linked) return false;
    if (linked.deletedAt || (linked.tallyAlterId != null && item.alterId < linked.tallyAlterId)) return true;
    if (
      linked.tallyAlterId === item.alterId &&
      sortNo === linked.sortNo &&
      (width === null || width === linked.wth) &&
      (reorder === null || reorder === linked.benchmark) &&
      samePrices(linked.tallyPrices, item.prices)
    ) {
      return true;
    }
    if (linked.tallyAlterId !== item.alterId) return false;
    const [waiting] = await tx
      .select({ id: tallyOutbox.id })
      .from(tallyOutbox)
      .where(
        and(
          eq(tallyOutbox.companyId, companyId),
          eq(tallyOutbox.kind, 'stock_item'),
          eq(tallyOutbox.refId, linked.id),
          inArray(tallyOutbox.status, ['pending', 'picked', 'failed']),
        ),
      )
      .limit(1);
    return Boolean(waiting);
  }

  private async updateMatchedStockItem(
    tx: Tx,
    ctx: { runId: string; companyId: string },
    item: TallyStockMaster,
    named: typeof products.$inferSelect,
    linked: typeof products.$inferSelect | undefined,
    resolved: {
      sortNo: string;
      width: number | null;
      reorder: number | null;
      rate: ReturnType<typeof itemRate>;
      unit: ReturnType<typeof unitOf>;
      groupId: string | null | undefined;
      groupGst: number;
      categoryId: string | null | undefined;
      identity: Record<string, unknown>;
    },
    actor: SyncActor,
  ) {
    if (linked && item.alterId > (linked.tallyAlterId ?? 0))
      await this.superseded(tx, ctx.runId, ctx.companyId, 'stock_item', named.id, named.shortNo);
    const seen = item.prices;
    // Never overwrite a manually saved App price if Tally's own price list didn't change (e.g. alterId bumped by our own push).
    const tallyPriceChanged = !samePrices(named.tallyPrices, seen);
    const [pendingPush] = await tx
      .select({ id: tallyOutbox.id })
      .from(tallyOutbox)
      .where(
        and(
          eq(tallyOutbox.companyId, ctx.companyId),
          eq(tallyOutbox.kind, 'stock_item'),
          eq(tallyOutbox.refId, named.id),
          inArray(tallyOutbox.status, ['pending', 'picked', 'failed']),
        ),
      )
      .limit(1);
    const next = {
      name: lower(item.name) === lower(named.shortNo) ? named.name : item.name,
      gstRate: resolveStockItemGstRate(item.gstRate, resolved.groupGst, named.gstRate),
      unit: resolved.unit ?? named.unit,
      categoryId: resolved.groupId ?? named.categoryId,
      batchEnabled: item.batchEnabled ?? named.batchEnabled,
      sortNo: resolved.sortNo || named.sortNo,
      wth: resolved.width ?? named.wth,
      benchmark: resolved.reorder ?? named.benchmark,
      tallyCategory: item.category || named.tallyCategory,
      tallyCategoryId: resolved.categoryId ?? named.tallyCategoryId,
      shortNo: named.shortNo === named.name && item.partNo ? item.partNo : named.shortNo,
      price: tallyPriceChanged && !pendingPush && resolved.rate ? resolved.rate.rate : named.price,
      tallyPrices: seen.length ? seen : named.tallyPrices,
      tallyPriceLevel: seen.length ? (resolved.rate?.level ?? '') : named.tallyPriceLevel,
    };
    await tx
      .update(products)
      .set({ ...next, ...resolved.identity })
      .where(eq(products.id, named.id));
    await this.audit.recordAs(tx, actor, changed('Products', named.shortNo, named, next, 'Tally sync — stock item'));
  }

  // An item is found by its GUID, then by any of its names against the short numbers; one the platform doesn't sell yet comes in switched off.
  private async stockItem(tx: Tx, runId: string, companyId: string, item: TallyStockMaster, actor: SyncActor) {
    const identity = {
      tallyName: item.name,
      tallyGuid: item.guid,
      tallyMasterId: item.masterId,
      tallyAlterId: item.alterId,
      tallySyncedAt: new Date(),
    };
    const names = [...new Set([item.partNo, ...item.aliases, item.name].map((name) => name.trim()).filter(Boolean))];
    const [linked] = await tx
      .select()
      .from(products)
      .where(and(eq(products.companyId, companyId), eq(products.tallyGuid, item.guid)))
      .for('update');
    const sortNo = itemSortNo(item);
    const width = widthOf(itemWidth(item));
    // The books' own Re-order Level, which is what the catalogue measures its stock against for the low/out-of-stock status.
    const reorder = itemReorderLevel(item);
    // The rates the books hold, and the one of them the platform's price follows.
    const seen = item.prices;
    const rate = itemRate(item, linked?.tallyPriceLevel ?? '');
    if (await this.shouldSkipStockItem(tx, companyId, item, linked, sortNo, width, reorder)) return;
    const [named] = linked
      ? [linked]
      : await tx
          .select()
          .from(products)
          .where(
            and(
              eq(products.companyId, companyId),
              isNull(products.tallyGuid),
              isNull(products.deletedAt),
              inArray(sql`lower(${products.shortNo})`, names.map(lower)),
            ),
          )
          .limit(1);
    const [group] = item.group
      ? await tx
          .select({ id: categories.id, gstRate: categories.gstRate })
          .from(categories)
          .where(
            and(
              eq(categories.companyId, companyId),
              isNull(categories.deletedAt),
              sql`lower(${categories.name}) = ${lower(item.group)}`,
            ),
          )
          .limit(1)
      : [];
    const [category] = item.category
      ? await tx
          .select({ id: stockCategories.id })
          .from(stockCategories)
          .where(
            and(
              eq(stockCategories.companyId, companyId),
              isNull(stockCategories.deletedAt),
              sql`lower(${stockCategories.name}) = ${lower(item.category)}`,
            ),
          )
          .limit(1)
      : [];
    const unit = unitOf(item.unit);
    const groupGst = group?.gstRate ? Number(group.gstRate) : 0;
    const fallbackGst = groupGst > 0 ? groupGst : 5;
    if (named) {
      await this.updateMatchedStockItem(
        tx,
        { runId, companyId },
        item,
        named,
        linked,
        {
          sortNo,
          width,
          reorder,
          rate,
          unit,
          groupId: group?.id,
          groupGst,
          categoryId: category?.id,
          identity,
        },
        actor,
      );
      return;
    }
    const taken = await tx
      .select({ shortNo: products.shortNo })
      .from(products)
      .where(
        and(
          eq(products.companyId, companyId),
          isNull(products.deletedAt),
          inArray(sql`lower(${products.shortNo})`, names.map(lower)),
        ),
      );
    const shortNo = names.find((name) => !taken.some((row) => lower(row.shortNo) === lower(name)));
    if (!shortNo)
      throw new Rejected(
        `${item.name} goes by ${names.join(', ')}, which other products already use; give it a distinct alias in Tally`,
      );
    await tx.insert(products).values({
      companyId,
      shortNo,
      name: item.name,
      categoryId: group?.id ?? null,
      sortNo,
      tallyCategory: item.category || '',
      tallyCategoryId: category?.id ?? null,
      wth: width ?? 0,
      unit: unit ?? 'Meters',
      price: rate?.rate ?? 0,
      tallyPrices: seen,
      tallyPriceLevel: rate?.level ?? '',
      gstRate: item.gstRate > 0 ? item.gstRate : fallbackGst,
      batchEnabled: item.batchEnabled ?? false,
      batch: '',
      benchmark: reorder ?? 0,
      stockStatus: 'in',
      active: false,
      colors: [],
      sizes: [],
      gsm: [],
      description: item.description,
      ...identity,
    });
    await this.audit.recordAs(
      tx,
      actor,
      created(
        'Products',
        shortNo,
        seen.length
          ? 'Tally sync — stock item, priced as the books hold it'
          : 'Tally sync — stock item, inactive until priced',
      ),
    );
  }

  // Tally wins when a master changed on both sides since the last sync: the platform's waiting change is dropped and logged.
  private async superseded(
    tx: Tx,
    runId: string,
    companyId: string,
    kind: TallyOutboxKind,
    refId: string,
    ref: string,
  ) {
    const dropped = await tx
      .update(tallyOutbox)
      .set({ status: 'done', doneAt: new Date(), result: 'Superseded by Tally' })
      .where(
        and(
          eq(tallyOutbox.companyId, companyId),
          eq(tallyOutbox.kind, kind),
          eq(tallyOutbox.refId, refId),
          inArray(tallyOutbox.status, ['pending', 'picked', 'failed']),
        ),
      )
      .returning({ id: tallyOutbox.id });
    if (!dropped.length) return;
    await tx.insert(tallyErrors).values({
      companyId,
      runId,
      direction: 'pull',
      outboxId: dropped[0]!.id,
      kind: 'conflict',
      ref,
      message: `${ref} was changed in both Tally and the platform; Tally's version was kept, so make the platform's change again if it still applies`,
    });
  }

  // Each record stands alone: one the platform can't take is logged, and the rest carry on.
  private async each<T extends { name: string }>(
    runId: string,
    companyId: string,
    kind: TallyErrorKind,
    rows: readonly T[],
    apply: (tx: Tx, row: T, actor: SyncActor) => Promise<void>,
  ): Promise<ConnectorBatch> {
    const actor = await this.ingest.actor(companyId);
    let accepted = 0;
    let failed = 0;
    await rows.reduce(
      (chain, row) =>
        chain.then(async () => {
          try {
            await this.db.transaction(async (tx) => {
              await apply(tx, row, actor);
              await tx
                .update(tallyErrors)
                .set({ resolvedAt: new Date(), resolution: 'Synced' })
                .where(
                  and(
                    eq(tallyErrors.companyId, companyId),
                    eq(tallyErrors.kind, kind),
                    eq(tallyErrors.ref, row.name),
                    isNull(tallyErrors.resolvedAt),
                  ),
                );
            });
            accepted += 1;
          } catch (error_) {
            if (!(error_ instanceof Rejected)) throw error_;
            failed += 1;
            await this.ingest.log(runId, companyId, kind, row.name, error_.message);
          }
        }),
      Promise.resolve(),
    );
    await this.ingest.count(runId, accepted, 0);
    return { accepted, failed };
  }

  // Upsert masters (ledgers, items, units, tax) into app.master_cache for fast offline/local lookup
  async postMasterCache(
    companyId: string,
    items: Array<{
      kind: 'ledger' | 'item' | 'unit' | 'tax';
      tallyGuid: string;
      name: string;
      details?: Record<string, unknown>;
      tallyAlterid?: number;
    }>,
  ) {
    if (!items.length) return { syncedCount: 0 };
    const syncedAt = new Date();
    await this.db
      .insert(masterCache)
      .values(
        items.map((item) => ({
          companyId,
          kind: item.kind,
          tallyGuid: item.tallyGuid,
          name: item.name,
          details: item.details ?? {},
          tallyAlterid: item.tallyAlterid ?? 0,
          syncedAt,
        })),
      )
      .onConflictDoUpdate({
        target: [masterCache.companyId, masterCache.kind, masterCache.tallyGuid],
        set: {
          name: sql`excluded.name`,
          details: sql`excluded.details`,
          tallyAlterid: sql`excluded.tally_alterid`,
          syncedAt,
        },
      });
    return { syncedCount: items.length };
  }
}
