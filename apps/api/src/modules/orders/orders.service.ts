import type {
  AdvanceInput,
  Cart,
  DirectOrderInput,
  DispatchInput,
  InvoiceCopyInput,
  OrderDetail,
  OrderLinesInput,
  OrderPlaced,
  OrderTagsInput,
  PartialApprovalInput,
  PlaceOptions,
  ProformaInput,
} from '@cz/contracts';
import {
  type AppliedOffer,
  type EvaluatedOffers,
  FINISHED_STATUSES,
  INR,
  agencyPairingIssue,
  approvalIssues,
  evaluateOffers,
  isInterStateSupply,
  isPlaceholderVoucher,
  istDate,
  LOCKED_LINE_STATUSES,
  metresFor,
  type OrderStatus,
  type OrderTax,
  type PayMode,
  orderValue,
  ROLES,
  sharedCut,
  type StaffRole,
  UNTAGGABLE_STATUSES,
} from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import type { OfflineOrderInput } from './orders.dto.js';
import { and, asc, desc, eq, ilike, inArray, isNull, sql } from 'drizzle-orm';
import { AuditService, changed, created } from '../../common/audit/audit.service.js';
import { CredentialsService } from '../../common/auth/credentials.service.js';
import { type AuthUser, companyOf, partyOf } from '../../common/auth/tokens.service.js';
import { AppError, isUniqueViolation, notFound } from '../../common/errors/app-error.js';
import { enqueue } from '../../common/tally-outbox/tally-outbox.js';
import type { Db, DbOrTx, Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import {
  agentCompanies,
  agents,
  categories,
  companies,
  customerCompanies,
  customers,
  deviceCounters,
  devices,
  invoices,
  orderEvents,
  orderIdempotency,
  orderItems,
  orders,
  packingSlips,
  payments,
  products,
  proformaOffers,
  salespersons,
  tallyErrors,
  tallyOutbox,
  users,
} from '../../database/schema/index.js';
import { CartsService, orderRef, requestRef } from '../carts/carts.service.js';
import { letterheadFor, partyLedgerState } from '../companies/companies.service.js';
import { figuresOf, invoiceContext, payStatusFor, restateCopies } from '../invoices/invoice-pricing.js';
import { copyRef, OrdersRepository, slipRef, visibleTo } from './orders.repository.js';
import { orderLabel, orderNoOf } from './order-ref.js';
import { nextOrderNumber } from './order-numbers.js';
import { assessManualOrderClosure, assessOrderClosure, closeOrderInvoices } from './order-packing.js';
import { TALLY_PUSH_ERR_UNAPPROVED_ORDER } from '../tally/tally-push.service.js';

const MODULE = 'Orders';

const NON_AGENT_LEDGER_GROUPS = new Set([
  'sundry debtors',
  'sundry creditors',
  'direct debtors',
  'd.d',
  'h.k.jain companies',
  'agents/parties',
  'agents/creditors',
  'transport',
  'employees',
  'grey supplliers',
  'grey suppliers',
  'meterials suppliers',
  'materials suppliers',
  'fixed assets',
  'indirect expenses',
  'sales accounts',
]);

type OrderRow = typeof orders.$inferSelect;
type Line = {
  productId: string;
  color: string | null;
  size: string | null;
  gsm: number | null;
  qty: number;
  price: number;
  gstRate: number;
  tan: number | null;
  cutPiece: number | null;
  cutLen: number | null;
};
type Offer = EvaluatedOffers | null;

const stale = () =>
  new AppError('version_conflict', 409, 'This order changed since you opened it. Reload to see the latest.');

// Scheduled dispatch needs a date, today or later (IST).
function checkDelivery(order: { deliveryMode: string; deliveryDate: string | null }) {
  if (order.deliveryMode !== 'Scheduled Delivery') return;
  const fail = (message: string) =>
    new AppError('validation_failed', 400, `${message}.`, [{ path: 'deliveryDate', message }]);
  if (!order.deliveryDate) throw fail('Choose a scheduled dispatch date to continue');
  if (order.deliveryDate < istDate(Date.now())) throw fail('Choose today or a later date');
}

// The order's own figures: its value of goods, with only the tax the office typed riding on it.
const storedTotals = (
  lines: readonly Line[] | readonly { qty: number; price: number; lineStatus: 'approved' | 'rejected' }[],
  offerState: Offer | number,
  tax: OrderTax = {},
) => {
  if (typeof offerState === 'number') return orderValue(lines, offerState, tax);
  return orderValue(lines, offerState?.proformaPct ?? 0, tax, {
    discountPct: offerState?.discountPct ?? 0,
    applied: offerState?.applied ?? [],
  });
};

const offerFieldsOf = (offer: Offer) => ({
  proformaOfferId: offer?.proforma?.id ?? null,
  proformaLabel: offer?.proformaLabel ?? null,
  proformaPct: offer?.proformaPct ?? 0,
  discountOfferId: offer?.discountOffer?.id ?? null,
  discountLabel: offer?.discountLabel ?? null,
  appliedOffers: (offer?.applied ?? []) as AppliedOffer[],
});

import { NotificationsService } from '../notifications/notifications.service.js';

@Injectable()
export class OrdersService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly repository: OrdersRepository,
    private readonly carts: CartsService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly credentials?: CredentialsService,
  ) {}

  private async placeOrderGroups(
    tx: Tx,
    user: AuthUser,
    groups: Map<string, Line[]>,
    cart: { payMode: PayMode; editingOrderId: string | null },
    editing: { companyId: string } | undefined,
    customerId: string,
    fields: {
      payMode: PayMode;
      deliveryMode: OrderRow['deliveryMode'];
      deliveryDate: string | null;
      transport: string;
      deliveryPlace: string;
      remarks: string;
    },
  ): Promise<OrderPlaced[]> {
    const placed: OrderPlaced[] = [];
    const placedByVal = await this.placedBy(tx, user);
    await [...groups.entries()].reduce<Promise<void>>(
      (chain, [companyId, group]) =>
        chain.then(async () => {
          const offer = await this.offerFor(tx, companyId, group, cart.payMode);
          if (editing?.companyId === companyId) {
            placed.push(await this.resubmit(tx, user, cart.editingOrderId!, group, fields, offer));
          } else {
            placed.push(
              await this.insert(tx, user, {
                companyId,
                customerId,
                lines: group,
                offer,
                ...fields,
                placedBy: placedByVal,
                salespersonId: null,
              }),
            );
          }
        }),
      Promise.resolve(),
    );
    return placed;
  }

  // A cart is placed as one order per company, each priced on its own; a withdrawn order goes back in under the same number.
  async placeFromCart(user: AuthUser, key?: string): Promise<OrderPlaced> {
    return this.idempotent(user, key, async (tx) => {
      const { cart, lines } = await this.carts.forPlacement(tx, user);
      if (key) {
        const replay = await this.replay(tx, user.id, key);
        if (replay) return replay;
      }
      if (!lines.length) throw new AppError('conflict', 409, 'Your cart is empty.');
      if (lines.some((line) => !line.available))
        throw new AppError('conflict', 409, 'Some fabrics in your cart are no longer available.');
      if (user.role === 'agent' && !cart.customerId)
        throw fieldError('customerId', 'Choose which customer this order is for');
      const customerId =
        user.role === 'agent' ? await this.carts.ownCustomer(tx, user, cart.customerId!) : partyOf(user);
      checkDelivery(cart);
      const fields = {
        payMode: cart.payMode,
        deliveryMode: cart.deliveryMode,
        deliveryDate: cart.deliveryMode === 'Scheduled Delivery' ? cart.deliveryDate : null,
        transport: cart.transport?.trim() || "Customer's own transporter",
        deliveryPlace: cart.deliveryPlace,
        remarks: cart.remarks,
      };
      const groups = new Map<string, Line[]>();
      for (const { companyId, available: _, ...line } of lines)
        groups.set(companyId, [...(groups.get(companyId) ?? []), line]);
      const [editing] =
        user.role === 'customer' && cart.editingOrderId
          ? await tx.select({ companyId: orders.companyId }).from(orders).where(eq(orders.id, cart.editingOrderId))
          : [];
      const placed = await this.placeOrderGroups(tx, user, groups, cart, editing, customerId, fields);
      await this.carts.reset(tx, user, [...groups.keys()]);
      const [first, ...rest] = placed;
      return { ...first!, also: rest.map(({ id, ref, requestNo, total }) => ({ id, ref, requestNo, total })) };
    });
  }

  // A salesperson (or admin) raises an order for a party: cut × cut piece per quality, the best proforma offer when asked.
  async placeDirect(actor: AuthUser, input: DirectOrderInput, key?: string): Promise<OrderPlaced> {
    return this.idempotent(actor, key, async (tx) => {
      // A retry after a lost response answers with the first placement instead of inserting again and burning an order number.
      if (key) {
        const replay = await this.replay(tx, actor.id, key);
        if (replay) return replay;
      }
      const companyId = companyOf(actor);
      const [salesperson] = await tx
        .select()
        .from(salespersons)
        .where(and(eq(salespersons.id, input.salespersonId), eq(salespersons.active, true)));
      if (!salesperson) throw fieldError('salespersonId', 'Choose the salesperson');
      const [customer] = await tx
        .select({
          id: customers.id,
          business: customers.business,
          assignedTo: customerCompanies.agentId,
          assignedName: agents.name,
        })
        .from(customers)
        .innerJoin(users, eq(users.id, customers.userId))
        .innerJoin(
          customerCompanies,
          and(
            eq(customerCompanies.customerId, customers.id),
            eq(customerCompanies.companyId, companyId),
            isNull(customerCompanies.removedAt),
          ),
        )
        .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
        .where(and(eq(customers.id, input.customerId), eq(users.status, 'active')));
      if (!customer) throw fieldError('customerId', 'Choose the party');
      if (input.agentId) {
        const [agent] = await tx
          .select({ id: agents.id })
          .from(agents)
          .innerJoin(users, eq(users.id, agents.userId))
          .innerJoin(
            agentCompanies,
            and(eq(agentCompanies.agentId, agents.id), eq(agentCompanies.companyId, companyId)),
          )
          .where(and(eq(agents.id, input.agentId), eq(users.status, 'active')));
        if (!agent) throw fieldError('agentId', 'Choose an active agent');
        // The agent the party is filed under is the agency that owns it; a payload naming another one is refused.
        const mismatch = agencyPairingIssue(customer, agent.id);
        if (mismatch) throw fieldError('agentId', mismatch);
      }
      checkDelivery(input);
      const ids = [...new Set(input.lines.map((line) => line.productId))];
      const catalogue = await tx
        .select()
        .from(products)
        .where(
          and(
            inArray(products.id, ids),
            eq(products.companyId, companyId),
            eq(products.active, true),
            isNull(products.deletedAt),
          ),
        );
      const lines: Line[] = this.resolveOrderLines(input.lines, catalogue, false);
      const offer = await this.offerFor(tx, companyId, lines, input.payMode);
      return this.insert(tx, actor, {
        companyId,
        customerId: customer.id,
        lines,
        offer,
        payMode: input.payMode,
        deliveryMode: input.deliveryMode,
        deliveryDate: input.deliveryMode === 'Scheduled Delivery' ? input.deliveryDate : null,
        transport: input.transport?.trim() || "Customer's own transporter",
        deliveryPlace: input.deliveryPlace,
        remarks: input.remarks,
        placedBy: `${salesperson.name} (${ROLES[actor.role as StaffRole].label})`,
        salespersonId: salesperson.id,
      });
    });
  }

  async uploadOffline(actor: AuthUser, input: OfflineOrderInput): Promise<OrderPlaced> {
    const companyId = companyOf(actor);

    return this.db.transaction(async (tx) => {
      // 0. Verify company has offline_sync_v2 enabled
      const [company] = await tx
        .select({ offlineSyncV2: companies.offlineSyncV2, gstin: companies.gstin })
        .from(companies)
        .where(eq(companies.id, companyId));

      if (!company?.offlineSyncV2) {
        throw new AppError('validation_failed', 400, 'Offline sync v2 is not enabled for this company.');
      }

      // 1. Verify device exists and belongs to the caller's company
      const [device] = await tx
        .select()
        .from(devices)
        .where(eq(devices.id, input.deviceId));

      if (!device) {
        throw new AppError('validation_failed', 400, 'Device not found.');
      }

      if (device.companyId !== companyId) {
        throw new AppError('forbidden', 403, 'Device does not belong to the caller company.');
      }

      if (device.status === 'revoked') {
        throw new AppError('forbidden', 403, 'Device is revoked and cannot upload orders.');
      }

      // 2. Validate voucherNo format and consistency with device code
      const match = /^APP\/(\d{2}-\d{2})\/([A-Za-z0-9]+)-(\d+)$/.exec(input.voucherNo);
      if (!match) {
        throw new AppError('validation_failed', 400, 'voucherNo does not match format APP/<fy>/<device_code>-<counter>');
      }
      const fy = match[1]!;
      const code = match[2]!;
      const counter = Number.parseInt(match[3]!, 10);

      if (code.toUpperCase() !== device.deviceCode.toUpperCase()) {
        throw new AppError('validation_failed', 400, `voucherNo device code ${code} does not match device ${device.deviceCode}`);
      }

      // 3. Idempotency vs Conflict Check within the same transaction handle
      const existingOrders = await tx
        .select({
          id: orders.id,
          number: orders.number,
          total: orders.total,
          business: customers.business,
          companyId: orders.companyId,
          deviceId: orders.deviceId,
          voucherNo: orders.voucherNo,
        })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .where(sql`${orders.id} = ${input.id} OR (${orders.companyId} = ${companyId} AND ${orders.voucherNo} = ${input.voucherNo})`);

      if (existingOrders.length > 0) {
        const exactMatch = existingOrders.find(
          (o) =>
            o.id === input.id &&
            o.voucherNo === input.voucherNo &&
            o.deviceId === input.deviceId &&
            o.companyId === companyId,
        );
        if (exactMatch && existingOrders.length === 1) {
          // Idempotent replay: return existing order
          return {
            id: exactMatch.id,
            ref: requestRef(exactMatch.number),
            requestNo: requestRef(exactMatch.number),
            business: exactMatch.business,
            total: exactMatch.total,
            also: [],
          };
        }
        // If voucherNo exists with different id, device, or company: 409 Conflict, never the other order
        throw new AppError('conflict', 409, 'voucherNo already exists with different order, device, or company');
      }

      // 4. Process new offline placement
      const [salesperson] = await tx
        .select()
        .from(salespersons)
        .where(and(eq(salespersons.id, input.salespersonId), eq(salespersons.active, true)));
      if (!salesperson) throw fieldError('salespersonId', 'Choose the salesperson');

      const [customer] = await tx
        .select({
          id: customers.id,
          business: customers.business,
          address: customers.address,
          gstNo: customers.gstNo,
          assignedTo: customerCompanies.agentId,
        })
        .from(customers)
        .innerJoin(users, eq(users.id, customers.userId))
        .innerJoin(
          customerCompanies,
          and(
            eq(customerCompanies.customerId, customers.id),
            eq(customerCompanies.companyId, companyId),
            isNull(customerCompanies.removedAt),
          ),
        )
        .where(and(eq(customers.id, input.customerId), eq(users.status, 'active')));
      if (!customer) throw fieldError('customerId', 'Choose the party');

      // Update / record per-FY device counter
      await tx
        .insert(deviceCounters)
        .values({
          deviceId: input.deviceId,
          fy,
          lastCounter: counter,
        })
        .onConflictDoUpdate({
          target: [deviceCounters.deviceId, deviceCounters.fy],
          set: {
            lastCounter: sql`GREATEST(${deviceCounters.lastCounter}, ${counter})`,
            updatedAt: new Date(),
          },
        });

      // Update device lastSeenAt
      await tx
        .update(devices)
        .set({ updatedAt: new Date() })
        .where(eq(devices.id, input.deviceId));

      const ids = [...new Set(input.lines.map((line) => line.productId))];
      const catalogue = await tx
        .select()
        .from(products)
        .where(
          and(
            inArray(products.id, ids),
            eq(products.companyId, companyId),
            eq(products.active, true),
            isNull(products.deletedAt),
          ),
        );

      const lines: Line[] = this.resolveOrderLines(input.lines, catalogue, true);

      const offer = await this.offerFor(tx, companyId, lines, input.payMode);
      const totals = storedTotals(lines, offer);
      const { rows } = await tx.execute<{ n: number }>(
        sql`select coalesce(max(number), 0) + 1 as n from app.orders where company_id = ${companyId}`,
      );
      const number = Number(rows[0]!.n);

      const [order] = await tx
        .insert(orders)
        .values({
          id: input.id,
          number,
          companyId,
          customerId: customer.id,
          agentId: customer.assignedTo,
          placedBy: `${salesperson.name} (${ROLES[actor.role as StaffRole].label})`,
          placedByUserId: actor.id,
          salespersonId: salesperson.id,
          payMode: input.payMode,
          ...offerFieldsOf(offer),
          deliveryMode: input.deliveryMode,
          deliveryDate: input.deliveryMode === 'Scheduled Delivery' ? input.deliveryDate : null,
          transport: input.transport?.trim() || "Customer's own transporter",
          deliveryPlace: input.deliveryPlace,
          remarks: input.remarks,
          cutLength: sharedCut(lines),
          // Offline specific fields
          voucherNo: input.voucherNo,
          deviceId: input.deviceId,
          deviceCode: device.deviceCode,
          fy,
          counter,
          deviceCreatedAt: new Date(input.deviceCreatedAt),
          deviceSentAt: new Date(input.deviceSentAt),
          syncStatus: 'pending',
          ...totals,
        })
        .returning();

      await tx
        .insert(orderItems)
        .values(lines.map((line, position) => ({ ...line, orderId: order!.id, position })));

      await tx.insert(orderEvents).values({
        orderId: order!.id,
        state: 'Pending Approval',
        note: `Placed offline on device ${device.deviceCode} (${input.voucherNo})`,
        actorId: actor.id,
      });

      // Enqueue outbox event for Tally push with event_seq = 1
      await enqueue(tx, companyId, 'sales_order', order!.id, 'create');

      return {
        id: order!.id,
        ref: requestRef(number),
        requestNo: requestRef(number),
        business: customer.business,
        total: totals.total,
        also: [],
      };
    });
  }

  async placeOptions(viewer: AuthUser): Promise<PlaceOptions> {
    const companyId = companyOf(viewer);
    const DEFAULT_TRANSPORTS = [
      "Customer's own transporter",
      'Customer pickup at mill',
      'Kataria Transport Company',
      'Shree Krishna Trans Solutions Private Limited',
      'KPN Travels',
      'VRL Transport',
      'Deepak Cargo',
      'DRTC',
      'V-Trans Express',
    ];
    const [people, parties, agentRows, catalogue, categoryRows, recentTransports, lastOrderRows, lastAgentRows, offers] =
      await Promise.all([
        this.db
          .select({ id: salespersons.id, name: salespersons.name })
          .from(salespersons)
          .where(eq(salespersons.active, true))
          .orderBy(asc(salespersons.createdAt)),
        this.db
          .select({
            id: customers.id,
            business: customers.business,
            city: customers.city,
            address: customers.address,
            agentId: customerCompanies.agentId,
            tallyLedgerGroup: customerCompanies.tallyLedgerGroup,
            deliveryPlace: customerCompanies.tallyDeliveryPlace,
            transportName: customerCompanies.tallyTransportName,
          })
          .from(customers)
          .innerJoin(users, eq(users.id, customers.userId))
          .innerJoin(
            customerCompanies,
            and(
              eq(customerCompanies.customerId, customers.id),
              eq(customerCompanies.companyId, companyId),
              isNull(customerCompanies.removedAt),
            ),
          )
          .where(eq(users.status, 'active'))
          .orderBy(asc(sql`length(${users.loginId})`), asc(users.loginId)),
        this.db
          .select({ id: agents.id, name: agents.name, territory: agents.territory, status: users.status })
          .from(agents)
          .innerJoin(users, eq(users.id, agents.userId))
          .innerJoin(
            agentCompanies,
            and(eq(agentCompanies.agentId, agents.id), eq(agentCompanies.companyId, companyId)),
          )
          .where(eq(users.status, 'active'))
          .orderBy(asc(sql`length(${users.loginId})`), asc(users.loginId)),
        this.db
          .select({
            id: products.id,
            name: products.name,
            shortNo: products.shortNo,
            categoryId: products.categoryId,
            unit: products.unit,
            price: products.price,
            gstRate: products.gstRate,
          })
          .from(products)
          .where(and(eq(products.companyId, companyId), eq(products.active, true), isNull(products.deletedAt)))
          .orderBy(desc(products.createdAt), asc(products.shortNo)),
        this.db
          .select({ id: categories.id, name: categories.name })
          .from(categories)
          .where(and(eq(categories.companyId, companyId), isNull(categories.deletedAt)))
          .orderBy(asc(categories.name)),
        this.db
          .selectDistinct({ transport: orders.transport })
          .from(orders)
          .where(
            and(eq(orders.companyId, companyId), sql`${orders.transport} is not null and ${orders.transport} != ''`),
          )
          .limit(20),
        // The party's latest order, which is where the office's own Delivery Place and transporter for it last stood. A rejected
        // or cancelled order teaches nothing, so it is skipped.
        this.db.execute<{ customerId: string; deliveryPlace: string; transport: string }>(sql`
        select distinct on (o.customer_id) o.customer_id as "customerId", o.delivery_place as "deliveryPlace", o.transport
        from app.orders o
        where o.company_id = ${companyId} and o.status not in ('Rejected', 'Cancelled')
        order by o.customer_id, o.placed_at desc`),
        this.db.execute<{ customerId: string; agentId: string }>(sql`
        select distinct on (o.customer_id) o.customer_id as "customerId", o.agent_id as "agentId"
        from app.orders o
        where o.company_id = ${companyId} and o.agent_id is not null and o.status not in ('Rejected', 'Cancelled')
        order by o.customer_id, o.placed_at desc`),
        this.carts.activeOffers(this.db, [companyId]),
      ]);
    const transports = [
      ...new Set([
        ...DEFAULT_TRANSPORTS,
        // Add every Tally-synced transport name from party master data so they appear in the dropdown
        // even if no past order has used them (e.g. Shree Krishna Trans Solutions Private Limited).
        ...parties.map((p) => p.transportName).filter(Boolean) as string[],
        ...recentTransports.map((r) => r.transport).filter(Boolean),
      ]),
    ];
    const lastOrderOf = new Map(lastOrderRows.rows.map((row) => [row.customerId, row]));
    const lastAgentOf = new Map(lastAgentRows.rows.map((row) => [row.customerId, row.agentId]));
    const agentByName = new Map(agentRows.map((a) => [a.name.trim().toLowerCase(), a.id]));
    const missingGroups = [
      ...new Set(
        parties
          .filter((p) => !p.agentId && p.tallyLedgerGroup?.trim())
          .map((p) => p.tallyLedgerGroup.trim())
          .filter((g) => !NON_AGENT_LEDGER_GROUPS.has(g.toLowerCase()) && !agentByName.has(g.toLowerCase())),
      ),
    ];
    if (missingGroups.length && this.credentials) {
      const ensured = await this.ensureAgentsFromGroups(companyId, missingGroups, this.credentials);
      for (const a of ensured) {
        agentByName.set(a.name.trim().toLowerCase(), a.id);
        agentRows.push(a);
      }
    }
    return {
      salespersons: people,
      customers: parties.map(({ tallyLedgerGroup, ...party }) => ({
        ...party,
        agentId:
          party.agentId ??
          (tallyLedgerGroup ? agentByName.get(tallyLedgerGroup.trim().toLowerCase()) : undefined) ??
          lastAgentOf.get(party.id) ??
          null,
        lastDeliveryPlace: lastOrderOf.get(party.id)?.deliveryPlace ?? '',
        lastTransport: lastOrderOf.get(party.id)?.transport ?? '',
      })),
      agents: agentRows,
      products: catalogue,
      categories: categoryRows,
      transports,
      offers,
    };
  }

  // Ensure Tally agent-group names present on customer_companies exist in agents and are linked even before the next connector sync.
  private async ensureAgentsFromGroups(
    companyId: string,
    groupNames: readonly string[],
    credentials: CredentialsService,
  ): Promise<Array<{ id: string; name: string; territory: string; status: 'active' | 'inactive' }>> {
    return this.db.transaction(async (tx) => {
      const ensured: Array<{ id: string; name: string; territory: string; status: 'active' | 'inactive' }> = [];
      for (const groupName of groupNames) {
        const clean = groupName.trim();
        if (!clean) continue;
        const [existing] = await tx
          .select({ id: agents.id, name: agents.name, territory: agents.territory, status: users.status })
          .from(agents)
          .innerJoin(users, eq(users.id, agents.userId))
          .innerJoin(agentCompanies, and(eq(agentCompanies.agentId, agents.id), eq(agentCompanies.companyId, companyId)))
          .where(eq(sql`lower(trim(${agents.name}))`, clean.toLowerCase()))
          .limit(1);
        let agentId = existing?.id;
        if (existing) {
          ensured.push(existing);
        } else {
          const loginId = await credentials.nextLoginId(tx, 'agent');
          const { passwordHash } = await credentials.temporaryPassword('agent');
          const [user] = await tx
            .insert(users)
            .values({ kind: 'agent', loginId, passwordHash })
            .returning({ id: users.id });
          const [createdAgent] = await tx
            .insert(agents)
            .values({
              userId: user!.id,
              name: clean,
              agency: '',
              gstPan: '',
              mobile: '—',
              territory: '',
              address: '',
              commissionPct: 0,
              joinedOn: istDate(Date.now()),
            })
            .returning({ id: agents.id });
          agentId = createdAgent!.id;
          await tx
            .insert(agentCompanies)
            .values({ agentId, companyId, tallyLedgerGroup: clean })
            .onConflictDoNothing();
          ensured.push({ id: agentId, name: clean, territory: '', status: 'active' });
        }
        await tx
          .update(customerCompanies)
          .set({ agentId })
          .where(
            and(
              eq(customerCompanies.companyId, companyId),
              isNull(customerCompanies.agentId),
              eq(sql`lower(trim(${customerCompanies.tallyLedgerGroup}))`, clean.toLowerCase()),
            ),
          );
      }
      return ensured;
    });
  }

  detail(viewer: AuthUser, id: string) {
    return this.repository.detail(this.db, id, viewer);
  }

  myDetail(user: AuthUser, id: string) {
    return this.repository.detail(this.db, id, user, visibleTo(user));
  }

  approve(actor: AuthUser, id: string, version: number): Promise<OrderDetail> {
    return this.command(actor, id, version, ['Pending Approval'], 'approved', async (tx, order) => {
      const party = await this.bookedParty(tx, order);
      await tx.update(orderItems).set({ lineStatus: 'approved', rejectReason: '' }).where(eq(orderItems.orderId, id));
      await this.restate(tx, order);
      await this.move(
        tx,
        actor,
        order,
        { status: 'Approved', partial: false, ...(await this.approvalStamp(tx, order, party)) },
        '',
        'Approve',
      );
      await this.queueSalesOrder(tx, order);
    });
  }

  // Rejected lines need a reason the customer sees; rejecting every line rejects the order.
  partialApprove(actor: AuthUser, id: string, input: PartialApprovalInput): Promise<OrderDetail> {
    return this.command(actor, id, input.version, ['Pending Approval'], 'approved', async (tx, order) => {
      const items = await tx
        .select({ id: orderItems.id })
        .from(orderItems)
        .where(eq(orderItems.orderId, id))
        .orderBy(asc(orderItems.position));
      if (items.length !== input.lines.length) throw stale();
      const rejected = input.lines.filter((line) => !line.ok);
      // Releasing nothing makes no order, so nothing is asked of the party's master data. Releasing anything does.
      const party = rejected.length === input.lines.length ? null : await this.bookedParty(tx, order);
      await items.reduce<Promise<void>>(
        (chain, item, i) =>
          chain.then(async () => {
            const line = input.lines[i]!;
            await tx
              .update(orderItems)
              .set({ lineStatus: line.ok ? 'approved' : 'rejected', rejectReason: line.ok ? '' : line.reason })
              .where(eq(orderItems.id, item.id));
          }),
        Promise.resolve(),
      );
      await this.restate(tx, order);
      if (rejected.length === input.lines.length) {
        const reason = `All lines rejected: ${rejected.map((line) => line.reason).join('; ')}`;
        await this.move(tx, actor, order, { status: 'Rejected', rejectReason: reason }, reason, 'Partial approve');
        await this.withdrawFromTally(tx, order);
        await closeOrderInvoices(tx, order.id);
      } else {
        const note = rejected.length
          ? `Partially fulfilled — ${rejected.length} line(s) held back`
          : 'Partially fulfilled — ready items released';
        await this.move(
          tx,
          actor,
          order,
          { status: 'Approved', partial: true, ...(await this.approvalStamp(tx, order, party!)) },
          note,
          'Partial approve',
        );
        await this.queueSalesOrder(tx, order);
      }
    });
  }

  reject(actor: AuthUser, id: string, version: number, reason: string): Promise<OrderDetail> {
    return this.command(
      actor,
      id,
      version,
      ['Pending Approval', 'On Hold', 'Approved'],
      'rejected',
      async (tx, order) => {
        await this.move(tx, actor, order, { status: 'Rejected', rejectReason: reason }, reason, 'Reject');
        await this.withdrawFromTally(tx, order);
        await closeOrderInvoices(tx, order.id);
      },
    );
  }

  hold(actor: AuthUser, id: string, version: number, reason: string): Promise<OrderDetail> {
    return this.command(actor, id, version, ['Pending Approval', 'Approved', 'Rejected'], 'put on hold', (tx, order) =>
      this.move(tx, actor, order, { status: 'On Hold', holdReason: reason, rejectReason: '' }, reason, 'Hold'),
    );
  }

  resume(actor: AuthUser, id: string, version: number): Promise<OrderDetail> {
    return this.command(actor, id, version, ['On Hold'], 'resumed', (tx, order) =>
      this.move(tx, actor, order, { status: 'Pending Approval' }, 'Resumed from hold', 'Status change'),
    );
  }

  // A rejected request comes back whole: every line is ordered again and the office decides on it as on a new request.
  rerequest(actor: AuthUser, id: string, version: number): Promise<OrderDetail> {
    return this.command(actor, id, version, ['Rejected'], 're-requested', async (tx, order) => {
      await tx.update(orderItems).set({ lineStatus: 'approved', rejectReason: '' }).where(eq(orderItems.orderId, id));
      await this.restate(tx, order);
      await this.move(
        tx,
        actor,
        order,
        { status: 'Pending Approval', rejectReason: '', holdReason: '', partial: false },
        'Re-requested for approval',
        'Re-request',
      );
    });
  }

  close(actor: AuthUser, id: string, version: number): Promise<OrderDetail> {
    return this.command(
      actor,
      id,
      version,
      ['Dispatched'],
      'closed',
      async (tx, order) => {
        const check = await assessManualOrderClosure(tx, order.id, order.status);
        if (!check.eligible) {
          throw new AppError(
            'conflict',
            409,
            `${orderLabel(order)} needs at least 80% of ordered metres packed before it can be closed.`,
          );
        }
        await this.move(tx, actor, order, { status: 'Closed' }, '', 'Status change');
        await closeOrderInvoices(tx, order.id, new Date());
      },
    );
  }

  // Internal labels for the office once an order is under way; never shown to the party or agent.
  setTags(actor: AuthUser, id: string, input: OrderTagsInput): Promise<OrderDetail> {
    return this.write(actor, id, async (tx) => {
      const order = await this.lock(tx, id, input.version, companyOf(actor));
      if (UNTAGGABLE_STATUSES.includes(order.status)) throw this.cannot(order, 'tagged');
      await tx
        .update(orders)
        .set({ tags: input.tags, version: order.version + 1 })
        .where(eq(orders.id, id));
      await this.audit.record(
        tx,
        actor,
        changed(MODULE, orderLabel(order), { tags: order.tags }, { tags: input.tags }, 'Tag order'),
      );
    });
  }

  // Quantities, rates, and items can be edited (including adding/removing qualities) while the order is live; blank cut length clears the instruction, and tax travels
  // only as the office types it.
  editLines(actor: AuthUser, id: string, input: OrderLinesInput): Promise<OrderDetail> {
    return this.write(actor, id, async (tx) => {
      const companyId = companyOf(actor);
      const order = await this.lock(tx, id, input.version, companyId);
      if (LOCKED_LINE_STATUSES.includes(order.status) || order.withdrawnAt) throw this.cannot(order, 'edited');
      const nextPayMode = input.payMode ?? order.payMode;
      const payModeChanged = nextPayMode !== order.payMode;
      if (payModeChanged) {
        if (order.status === 'Proforma Invoice' || order.status === 'Payment Confirmed') {
          throw this.cannot(order, 'change payment mode after Proforma Invoice is raised');
        }
        const [existingInvoice] = await tx
          .select({ id: invoices.id })
          .from(invoices)
          .where(eq(invoices.orderId, id))
          .limit(1);
        if (existingInvoice || (order.advanceAmount ?? 0) > 0 || order.advanceAt !== null) {
          throw new AppError('conflict', 409, 'Orders with existing invoices or payments cannot change payment mode.');
        }
      }
      const items = await tx
        .select({ id: orderItems.id, position: orderItems.position })
        .from(orderItems)
        .where(eq(orderItems.orderId, id))
        .orderBy(asc(orderItems.position));

      const structured = input.lines.some((line) => line.id !== undefined || line.productId !== undefined);
      if (!structured) {
        if (items.length !== input.lines.length) throw stale();
        await items.reduce<Promise<void>>(
          (chain, item, i) =>
            chain.then(async () => {
              const line = input.lines[i]!;
              await tx.update(orderItems).set({ qty: line.qty, price: line.price }).where(eq(orderItems.id, item.id));
            }),
          Promise.resolve(),
        );
      } else {
        await this.applyStructuredLineEdits(tx, companyId, id, items, input.lines);
      }
      if (input.tax) Object.assign(order, { cgst: input.tax.cgst, sgst: input.tax.sgst, igst: input.tax.igst ?? 0 });
      const prevPayMode = order.payMode;
      const totals = await this.restate(tx, { ...order, payMode: nextPayMode }, { cutLength: input.cutLength, ...(payModeChanged ? { payMode: nextPayMode } : {}) });
      await restateCopies(tx, id);
      await tx
        .insert(orderEvents)
        .values({
          orderId: id,
          state: order.status,
          note: payModeChanged ? `Order edited (${prevPayMode} → ${nextPayMode})` : 'Order edited',
          actorId: actor.id,
        });
      // A Sales Order already raised for this order is altered in Tally to match; before that the queued create reads the latest
      // lines. In the sequential outbox design, any prior event in outbox means this edit becomes an alter (event_seq 2+).
      const [existingEvent] = await tx
        .select({ id: tallyOutbox.id })
        .from(tallyOutbox)
        .where(
          and(
            eq(tallyOutbox.companyId, order.companyId),
            eq(tallyOutbox.kind, 'sales_order'),
            eq(tallyOutbox.refId, order.id),
          ),
        )
        .limit(1);
      if (order.tallySoGuid || existingEvent) await enqueue(tx, order.companyId, 'sales_order', order.id, 'upsert');
      await this.audit.record(
        tx,
        actor,
        changed(
          MODULE,
          orderLabel(order),
          { total: order.total, cutLength: order.cutLength, payMode: prevPayMode },
          { total: totals.total, cutLength: input.cutLength, payMode: nextPayMode },
          'Edit order lines',
        ),
      );
    });
  }

  private async applyStructuredLineEdits(
    tx: Tx,
    companyId: string,
    orderId: string,
    existingItems: readonly { id: string; position: number }[],
    lines: OrderLinesInput['lines'],
  ) {
    const existingMap = new Map(existingItems.map((it) => [it.id, it]));
    const seenIds = new Set<string>();
    const newProductIds: string[] = [];

    lines.forEach((line, i) => {
      if (line.id) {
        if (!existingMap.has(line.id) || seenIds.has(line.id)) throw stale();
        seenIds.add(line.id);
      } else if (!line.productId) {
        throw fieldError(`lines.${i}.productId`, 'Choose a fabric');
      } else {
        newProductIds.push(line.productId);
      }
    });

    const catalogue = newProductIds.length
      ? await tx
          .select()
          .from(products)
          .where(
            and(
              inArray(products.id, [...new Set(newProductIds)]),
              eq(products.companyId, companyId),
              eq(products.active, true),
              isNull(products.deletedAt),
            ),
          )
      : [];
    const productById = new Map(catalogue.map((p) => [p.id, p]));
    lines.forEach((line, i) => {
      if (!line.id && !productById.has(line.productId!)) {
        throw fieldError(`lines.${i}.productId`, 'This fabric is no longer available');
      }
    });

    const removedIds = existingItems.filter((it) => !seenIds.has(it.id)).map((it) => it.id);
    if (removedIds.length) {
      await tx.delete(orderItems).where(and(eq(orderItems.orderId, orderId), inArray(orderItems.id, removedIds)));
    }

    // Shift kept rows to unique negative slots first so position compaction never collides on (order_id, position).
    await lines.reduce<Promise<void>>(
      (chain, line, i) =>
        chain.then(async () => {
          if (!line.id) return;
          await tx.update(orderItems).set({ position: -(i + 1) }).where(eq(orderItems.id, line.id));
        }),
      Promise.resolve(),
    );

    await lines.reduce<Promise<void>>(
      (chain, line, i) =>
        chain.then(async () => {
          if (line.id) {
            await tx
              .update(orderItems)
              .set({
                position: i,
                qty: line.qty,
                price: line.price,
                ...(line.tan !== undefined ? { tan: line.tan } : {}),
                ...(line.cutPiece !== undefined ? { cutPiece: line.cutPiece } : {}),
                ...(line.cutLen !== undefined ? { cutLen: line.cutLen } : {}),
              })
              .where(eq(orderItems.id, line.id));
            return;
          }
          const product = productById.get(line.productId!)!;
          await tx.insert(orderItems).values({
            orderId,
            position: i,
            productId: product.id,
            qty: line.qty,
            price: line.price,
            gstRate: product.gstRate,
            tan: line.tan ?? null,
            cutPiece: line.cutPiece ?? null,
            cutLen: line.cutLen ?? null,
            lineStatus: 'approved',
            rejectReason: '',
          });
        }),
      Promise.resolve(),
    );
  }

  // A proforma order is invoiced for its advance against one completed packing slip; raising it again moves it to another slip.
  raiseProforma(actor: AuthUser, id: string, input: ProformaInput): Promise<OrderDetail> {
    return this.command(
      actor,
      id,
      input.version,
      ['Packed', 'Proforma Invoice'],
      'given a proforma',
      async (tx, order) => {
        if (order.payMode !== 'Proforma')
          throw new AppError('conflict', 409, `${orderLabel(order)} is paid normally, so it takes no proforma.`);
        const slip = await this.completedSlip(tx, order, input.slipId);
        await this.move(
          tx,
          actor,
          order,
          { status: 'Proforma Invoice', proformaSlipId: slip.id },
          `Proforma invoice raised for ${slipRef(slip.number)} — awaiting advance`,
          'Raise proforma',
        );
      },
    );
  }

  confirmAdvance(actor: AuthUser, id: string, input: AdvanceInput): Promise<OrderDetail> {
    return this.command(actor, id, input.version, ['Proforma Invoice'], 'confirmed as paid', (tx, order) =>
      this.move(
        tx,
        actor,
        order,
        {
          status: 'Payment Confirmed',
          advanceMethod: input.method,
          advanceRef: input.ref,
          advanceAmount: input.amount,
          advanceAt: new Date(),
          advanceNotes: input.notes,
        },
        `${input.method} ${input.ref} — ${INR(input.amount)} received`,
        'Confirm payment',
      ),
    );
  }

  // An office copy for drafting, priced from one completed slip; the numbered GST invoice is raised in Tally.
  generateCopy(actor: AuthUser, id: string, input: InvoiceCopyInput): Promise<OrderDetail> {
    return this.command(
      actor,
      id,
      input.version,
      ['Packed', 'Payment Confirmed', 'Invoice Generated', 'Dispatched'],
      'invoiced',
      async (tx, order) => {
        if (order.payMode === 'Proforma' && order.status === 'Packed')
          throw this.cannot(order, 'invoiced before its advance');
        const slip = await this.completedSlip(tx, order, input.slipId);
        const [existing] = await tx
          .select({ id: invoices.id })
          .from(invoices)
          .where(and(eq(invoices.slipId, slip.id), eq(invoices.source, 'app')));
        if (existing) throw new AppError('conflict', 409, `${slipRef(slip.number)} already has an invoice copy.`);
        const [customer] = await tx
          .select({ city: customers.city, address: customers.address, gstNo: customers.gstNo })
          .from(customers)
          .where(eq(customers.id, order.customerId));
        const seller = await letterheadFor(tx, order.companyId);
        const partyState = await partyLedgerState(tx, order.companyId, order.customerId);
        const interState =
          (order.igst ?? 0) > 0 ||
          isInterStateSupply(
            seller.gstin,
            customer?.gstNo,
            `${customer?.city ?? ''} ${customer?.address ?? ''}`,
            order.deliveryPlace,
            partyState,
          );
        const fig = figuresOf(
          {
            slipId: slip.id,
            subtotal: 0,
            discountPct: 0,
            discount: 0,
            taxable: 0,
            cgst: 0,
            sgst: 0,
            igst: interState ? 1 : 0,
            isInterState: interState,
            total: 0,
            proformaPct: order.proformaPct,
            proformaDiscount: 0,
          },
          await invoiceContext(tx, order.id),
        );
        // The proforma advance counts towards the copy, as it will on the Tally invoice.
        const paid = Math.min(order.advanceAmount ?? 0, fig.total);
        const { rows } = await tx.execute<{ n: number }>(sql`select nextval('app.invoice_copy_seq')::int as n`);
        const copyNumber = rows[0]!.n;
        const [copy] = await tx
          .insert(invoices)
          .values({
            source: 'app',
            companyId: order.companyId,
            copyNumber,
            orderId: order.id,
            customerId: order.customerId,
            slipId: slip.id,
            date: new Date(),
            subtotal: fig.subtotal,
            discountPct: fig.discountPct,
            discount: fig.discount,
            proformaPct: fig.proformaPct,
            proformaDiscount: fig.proformaDiscount,
            taxable: fig.taxable,
            cgst: fig.cgst,
            sgst: fig.sgst,
            igst: fig.igst ?? 0,
            total: fig.total,
            paid,
            payStatus: payStatusFor(paid, fig.total),
            payMode: order.payMode,
            transport: order.transport,
            bookedTo: customer!.city,
            lr: order.lr,
          })
          .returning({ id: invoices.id });
        if (paid > 0 && order.advanceMethod)
          await tx.insert(payments).values({
            invoiceId: copy!.id,
            method: order.advanceMethod,
            ref: order.advanceRef,
            amount: paid,
            receivedAt: order.advanceAt ?? new Date(),
            notes: 'Proforma advance',
            recordedById: actor.id,
          });
        await tx
          .update(orders)
          .set({ version: order.version + 1 })
          .where(eq(orders.id, order.id));
        await tx.insert(orderEvents).values({
          orderId: order.id,
          state: order.status,
          note: `Invoice copy raised from ${slipRef(slip.number)} (office use)`,
          actorId: actor.id,
        });
        await this.audit.record(tx, actor, created('Invoices', copyRef(copyNumber), 'Generate invoice copy'));
      },
    );
  }

  // The LR number entered in Tally is what marks an invoiced order dispatched, and auto-closes it when 100% complete.
  dispatch(actor: AuthUser, id: string, input: DispatchInput): Promise<OrderDetail> {
    return this.command(actor, id, input.version, ['Invoice Generated'], 'dispatched', async (tx, order) => {
      await this.move(
        tx,
        actor,
        order,
        { status: 'Dispatched', lr: input.lr },
        `LR ${input.lr} entered in Tally`,
        'LR entered — dispatched',
      );
      const check = await assessOrderClosure(tx, order.id);
      if (check.eligible) {
        const dispatched = { ...order, status: 'Dispatched' as const, lr: input.lr, version: order.version + 1 };
        await closeOrderInvoices(tx, order.id, new Date());
        await this.move(tx, actor, dispatched, { status: 'Closed' }, check.reason, 'Auto-close');
      }
    });
  }

  cancel(user: AuthUser, id: string, version: number): Promise<OrderDetail> {
    return this.mine(user, id, version, 'cancelled', async (tx, order) => {
      await this.move(tx, user, order, { status: 'Cancelled' }, 'Cancelled by customer', 'Cancel');
      await this.withdrawFromTally(tx, order);
      await closeOrderInvoices(tx, order.id);
    });
  }

  // "Edit order": the order leaves the approval queue and its lines fill the cart; placing it again keeps the number.
  async withdraw(user: AuthUser, id: string, version: number): Promise<Cart> {
    await this.mine(user, id, version, 'edited', async (tx, order) => {
      const lines = await tx
        .select({
          productId: orderItems.productId,
          color: orderItems.color,
          size: orderItems.size,
          gsm: orderItems.gsm,
          qty: orderItems.qty,
          tan: orderItems.tan,
          cutPiece: orderItems.cutPiece,
          cutLen: orderItems.cutLen,
        })
        .from(orderItems)
        .innerJoin(products, eq(products.id, orderItems.productId))
        .where(and(eq(orderItems.orderId, id), eq(products.active, true), isNull(products.deletedAt)))
        .orderBy(asc(orderItems.position));
      await this.carts.fill(tx, user.id, order, lines);
      await tx
        .update(orders)
        .set({ withdrawnAt: new Date(), version: order.version + 1 })
        .where(eq(orders.id, id));
      await this.audit.record(tx, user, {
        module: MODULE,
        action: 'Withdraw for edit',
        ref: orderLabel(order),
        before: 'Pending Approval',
        after: 'Moved to cart',
      });
    });
    return this.carts.get(user);
  }

  // An approved order is raised as a Sales Order in its company's Tally; its party, fabrics and the groups they are filed under go first.
  private async queueSalesOrder(tx: Tx, order: OrderRow) {
    const [party] = await tx
      .select({ guid: customerCompanies.tallyGuid })
      .from(customerCompanies)
      .where(and(eq(customerCompanies.customerId, order.customerId), eq(customerCompanies.companyId, order.companyId)));
    if (!party?.guid) await enqueue(tx, order.companyId, 'ledger', order.customerId);
    const groups = await tx
      .selectDistinct({ id: categories.id })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(
        and(
          eq(orderItems.orderId, order.id),
          eq(orderItems.lineStatus, 'approved'),
          isNull(categories.tallyGuid),
          isNull(categories.deletedAt),
        ),
      );
    await groups.reduce(
      (chain, group) => chain.then(() => enqueue(tx, order.companyId, 'stock_group', group.id)),
      Promise.resolve(),
    );
    const fabrics = await tx
      .selectDistinct({ id: products.id })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(and(eq(orderItems.orderId, order.id), eq(orderItems.lineStatus, 'approved'), isNull(products.tallyGuid)));
    await fabrics.reduce(
      (chain, fabric) => chain.then(() => enqueue(tx, order.companyId, 'stock_item', fabric.id)),
      Promise.resolve(),
    );
    await enqueue(tx, order.companyId, 'sales_order', order.id, 'create');

    // If an earlier push attempt was marked failed specifically because the order lacked an approved order number
    // (TALLY_PUSH_ERR_UNAPPROVED_ORDER), re-enqueue it now that it has an approved number, and resolve the error.
    // Any other failure (e.g. Tally network/validation errors) must NEVER be touched automatically.
    await tx
      .update(tallyOutbox)
      .set({ status: 'pending', action: 'create', attempts: 0, result: '', updatedAt: new Date() })
      .where(
        and(
          eq(tallyOutbox.companyId, order.companyId),
          eq(tallyOutbox.kind, 'sales_order'),
          eq(tallyOutbox.refId, order.id),
          eq(tallyOutbox.status, 'failed'),
          ilike(tallyOutbox.result, `%${TALLY_PUSH_ERR_UNAPPROVED_ORDER}%`),
        ),
      );
    await tx
      .update(tallyErrors)
      .set({ resolvedAt: new Date(), resolution: 'Order approved' })
      .where(
        and(
          eq(tallyErrors.companyId, order.companyId),
          eq(tallyErrors.kind, 'sales_order'),
          eq(tallyErrors.ref, order.id),
          ilike(tallyErrors.message, `%${TALLY_PUSH_ERR_UNAPPROVED_ORDER}%`),
          isNull(tallyErrors.resolvedAt),
        ),
      );
  }

  // A rejected order is never raised in Tally: a queued create is dropped, and a Sales Order already raised there is cancelled.
  private async withdrawFromTally(tx: Tx, order: OrderRow) {
    await tx
      .update(tallyOutbox)
      .set({ status: 'done', doneAt: new Date(), result: 'Order rejected — not sent to Tally' })
      .where(
        and(
          eq(tallyOutbox.companyId, order.companyId),
          eq(tallyOutbox.kind, 'sales_order'),
          eq(tallyOutbox.refId, order.id),
          inArray(tallyOutbox.status, ['pending', 'failed', 'needs_review']),
        ),
      );
    await tx
      .update(tallyErrors)
      .set({ resolvedAt: new Date(), resolution: 'Order rejected' })
      .where(
        and(
          eq(tallyErrors.companyId, order.companyId),
          eq(tallyErrors.kind, 'sales_order'),
          // The connector filed any error under the reference Tally was given; an order renumbered before its first push
          // may still have one under its old number.
          inArray(tallyErrors.ref, [
            ...new Set([
              orderRef(orderNoOf(order), order.placedAt),
              orderRef(orderNoOf(order)),
              orderRef(order.number, order.placedAt),
              orderRef(order.number),
            ]),
          ]),
          isNull(tallyErrors.resolvedAt),
        ),
      );
    if (order.tallySoGuid) await enqueue(tx, order.companyId, 'sales_order', order.id, 'cancel');
  }

  private resolveLineQuantity(
    line: DirectOrderInput['lines'][number],
    i: number,
  ): { qty: number; tan: number | null; cutPiece: number | null; cutLen: number | null } {
    if (line.tan !== undefined && line.tan !== null && line.cutPiece !== undefined && line.cutPiece !== null) {
      const qty = metresFor(line.tan, line.cutPiece);
      if (!qty) throw fieldError(`lines.${i}.cutPiece`, 'Enter both tan and cut piece to compute metres');
      return { qty, tan: line.tan, cutPiece: line.cutPiece, cutLen: null };
    }
    if (line.qty !== undefined && line.qty !== null && line.qty > 0) {
      return { qty: line.qty, tan: null, cutPiece: null, cutLen: line.cutLen ?? line.cut ?? null };
    }
    if (line.cut !== undefined && line.cut !== null && line.cutPiece !== undefined && line.cutPiece !== null) {
      throw fieldError(`lines.${i}.cut`, 'Send tan and cutPiece (cut length in metres); the legacy cut field is not supported.');
    }
    throw fieldError(`lines.${i}.qty`, 'Enter the quantity');
  }

  private resolveOrderLines(
    inputLines: DirectOrderInput['lines'],
    catalogue: (typeof products.$inferSelect)[],
    requireGst: boolean,
  ): Line[] {
    return inputLines.map((line, i) => {
      const product = catalogue.find((p) => p.id === line.productId);
      if (!product) throw fieldError(`lines.${i}.productId`, 'This fabric is no longer available');
      if (requireGst && (product.gstRate === null || product.gstRate === undefined)) {
        throw fieldError(`lines.${i}.productId`, `Product "${product.name}" has no GST rate configured`);
      }
      const color = line.color && product.colors.includes(line.color) ? line.color : null;
      const size = line.size && product.sizes.includes(line.size) ? line.size : null;
      const gsm = line.gsm && product.gsm.includes(line.gsm) ? line.gsm : null;
      const { qty, tan, cutPiece, cutLen } = this.resolveLineQuantity(line, i);

      return { productId: product.id, color, size, gsm, qty, price: product.price, gstRate: product.gstRate, tan, cutPiece, cutLen };
    });
  }

  // An approval takes the next ORD number of the company's own series, so a request that was never approved burns none; an
  // order approved once keeps the number it already holds when it is approved again.
  private async orderNumberFor(tx: Tx, order: OrderRow) {
    return order.orderNumber ?? nextOrderNumber(tx, order.companyId);
  }

  // What an approval writes to turn the request into an order: the order number, the date it became one, and the party's details
  // as Tally holds them at that moment. The number and date are taken once — an order re-approved after a hold keeps the number and day it began.
  private async approvalStamp(tx: Tx, order: OrderRow, party: { gstNo: string | null; mobile: string }) {
    const stamp: {
      orderNumber: number;
      orderedAt: Date;
      bookedGstNo: string;
      bookedMobile: string;
      voucherNo?: string;
    } = {
      orderNumber: await this.orderNumberFor(tx, order),
      orderedAt: order.orderedAt ?? new Date(),
      bookedGstNo: party.gstNo ?? '',
      bookedMobile: party.mobile,
    };

    const [co] = await tx
      .select({ offlineSyncV2: companies.offlineSyncV2 })
      .from(companies)
      .where(eq(companies.id, order.companyId));

    if (co?.offlineSyncV2) {
      // Keep the Sales Order voucher number identical to the approved Order No. (e.g. "58/26-27")
      // instead of generating synthetic "APP/<fy>/WEB-<n>" / "LEGACY/<n>" placeholders, and heal them on approval.
      if (!order.voucherNo || isPlaceholderVoucher(order.voucherNo)) {
        stamp.voucherNo = orderRef(stamp.orderNumber, stamp.orderedAt);
        order.voucherNo = stamp.voucherNo;
      } else {
        stamp.voucherNo = order.voucherNo;
      }
    }

    return stamp;
  }

  // The party the order is booked on, read from the platform's own copy of its Tally ledger. What an approval demands is
  // what the books hold, so a request carrying another party's GSTIN or a hand-typed number answers for nothing.
  private async bookedParty(tx: Tx, order: OrderRow) {
    const [party] = await tx
      .select({
        business: customers.business,
        gstNo: customers.gstNo,
        mobile: customers.mobile,
        linkedTo: customerCompanies.companyId,
        removedAt: customerCompanies.removedAt,
      })
      .from(customers)
      .leftJoin(
        customerCompanies,
        and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, order.companyId)),
      )
      .where(eq(customers.id, order.customerId));
    if (!party) throw notFound('Customer');
    if (!party.linkedTo || party.removedAt)
      throw new AppError(
        'conflict',
        409,
        `${party.business} is not a party of this company any more. Restore its ledger in Tally, or place the request on a party that is.`,
      );
    const issues = approvalIssues(party);
    if (issues.length)
      throw new AppError('validation_failed', 400, issues.join(' '), [
        { path: 'customerId', message: issues.join(' ') },
      ]);
    return party;
  }

  private async insert(
    tx: Tx,
    actor: AuthUser,
    input: {
      companyId: string;
      customerId: string;
      lines: readonly Line[];
      offer: Offer;
      payMode: PayMode;
      deliveryMode: OrderRow['deliveryMode'];
      deliveryDate: string | null;
      transport: string;
      deliveryPlace: string;
      remarks: string;
      placedBy: string;
      salespersonId: string | null;
    },
  ): Promise<OrderPlaced> {
    // The order's agent is the agency the party is filed under in the order's company. Nothing the caller sends can put an
    // order under another agency's name, so a party cannot be handed over by editing the payload.
    const [customer] = await tx
      .select({ business: customers.business, agentId: customerCompanies.agentId })
      .from(customers)
      .leftJoin(
        customerCompanies,
        and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, input.companyId)),
      )
      .where(eq(customers.id, input.customerId));
    const { rows } = await tx.execute<{ n: number }>(
      sql`select coalesce(max(number), 0) + 1 as n from app.orders where company_id = ${input.companyId}`,
    );
    const number = Number(rows[0]!.n);
    const { offers: _applied, ...moneyTotals } = storedTotals(input.lines, input.offer);
    const [order] = await tx
      .insert(orders)
      .values({
        number,
        companyId: input.companyId,
        customerId: input.customerId,
        agentId: customer!.agentId,
        placedBy: input.placedBy,
        placedByUserId: actor.id,
        salespersonId: input.salespersonId,
        payMode: input.payMode,
        ...offerFieldsOf(input.offer),
        deliveryMode: input.deliveryMode,
        deliveryDate: input.deliveryDate,
        transport: input.transport,
        deliveryPlace: input.deliveryPlace,
        remarks: input.remarks,
        cutLength: sharedCut(input.lines),
        ...moneyTotals,
      })
      .returning({ id: orders.id });
    await tx
      .insert(orderItems)
      .values(input.lines.map((line, position) => ({ ...line, orderId: order!.id, position })));
    await tx.insert(orderEvents).values({
      orderId: order!.id,
      state: 'Pending Approval',
      note: input.placedBy === 'Customer' ? '' : `Placed by ${input.placedBy}`,
      actorId: actor.id,
    });
    await this.audit.record(tx, actor, created(MODULE, requestRef(number), 'Place order'));
    await this.notifications.notify(
      tx,
      input.companyId,
      null,
      'New Order Placed',
      `Request ${requestRef(number)} placed for ${customer!.business}`,
      'ClipboardList',
      `/orders/${order!.id}`,
    );
    return {
      id: order!.id,
      ref: requestRef(number),
      requestNo: requestRef(number),
      business: customer!.business,
      total: moneyTotals.total,
      also: [],
    };
  }

  private async resubmit(
    tx: Tx,
    user: AuthUser,
    id: string,
    lines: readonly Line[],
    fields: Pick<OrderRow, 'payMode' | 'deliveryMode' | 'deliveryDate' | 'transport' | 'deliveryPlace' | 'remarks'>,
    offer: Offer,
  ): Promise<OrderPlaced> {
    const order = await this.lock(tx, id);
    if (order.customerId !== partyOf(user) || order.status !== 'Pending Approval' || !order.withdrawnAt)
      throw this.cannot(order, 'resubmitted');
    const { offers: _applied, ...moneyTotals } = storedTotals(lines, offer, order);
    await tx.delete(orderItems).where(eq(orderItems.orderId, id));
    await tx.insert(orderItems).values(lines.map((line, position) => ({ ...line, orderId: id, position })));
    await tx
      .update(orders)
      .set({
        ...fields,
        ...offerFieldsOf(offer),
        cutLength: sharedCut(lines),
        partial: false,
        withdrawnAt: null,
        version: order.version + 1,
        ...moneyTotals,
      })
      .where(eq(orders.id, id));
    await tx
      .insert(orderEvents)
      .values({ orderId: id, state: 'Pending Approval', note: 'Order edited', actorId: user.id });
    await this.audit.record(
      tx,
      user,
      changed(MODULE, orderLabel(order), { total: order.total }, { total: moneyTotals.total }, 'Place order'),
    );
    const [customer] = await tx
      .select({ business: customers.business })
      .from(customers)
      .where(eq(customers.id, order.customerId));
    return {
      id,
      ref: requestRef(order.number),
      requestNo: requestRef(order.number),
      business: customer!.business,
      total: moneyTotals.total,
      also: [],
    };
  }

  private async offerFor(
    tx: Tx,
    companyId: string,
    lines: readonly { qty: number; price: number; lineStatus?: 'approved' | 'rejected' }[],
    payMode: PayMode = 'Normal',
  ): Promise<Offer> {
    const offers = await tx
      .select({
        id: proformaOffers.id,
        label: proformaOffers.label,
        type: proformaOffers.type,
        minAmount: proformaOffers.minAmount,
        pct: proformaOffers.pct,
        active: proformaOffers.active,
      })
      .from(proformaOffers)
      .where(and(eq(proformaOffers.companyId, companyId), eq(proformaOffers.active, true), isNull(proformaOffers.deletedAt)));
    return evaluateOffers(offers, orderValue(lines).subtotal, payMode);
  }

  private async placedBy(db: DbOrTx, user: AuthUser) {
    if (user.role !== 'agent') return 'Customer';
    const [agent] = await db
      .select({ name: agents.name })
      .from(agents)
      .where(eq(agents.id, partyOf(user)));
    return agent!.name;
  }

  // Totals are stored with the order and restated whenever its lines change; tax the office typed stays as it was typed.
  private async restate(tx: Tx, order: OrderRow, extra: Partial<OrderRow> = {}) {
    const lines = await tx
      .select({
        qty: orderItems.qty,
        price: orderItems.price,
        gstRate: orderItems.gstRate,
        lineStatus: orderItems.lineStatus,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
      .orderBy(asc(orderItems.position));
    const offer = await this.offerFor(tx, order.companyId, lines, order.payMode);
    const { offers: _applied, ...moneyTotals } = storedTotals(lines, offer, order);
    const discountedTaxable = Math.max(0, Math.round((moneyTotals.subtotal - order.discount) * 100) / 100);
    const patch = {
      ...moneyTotals,
      ...offerFieldsOf(offer),
      ...(order.discount > 0
        ? {
            discount: order.discount,
            discountPct: order.discountPct,
            taxable: discountedTaxable,
            total: Math.round((discountedTaxable + moneyTotals.cgst + moneyTotals.sgst + (moneyTotals.igst ?? 0)) * 100) / 100,
          }
        : {}),
      ...extra,
      version: order.version + 1,
    };
    await tx.update(orders).set(patch).where(eq(orders.id, order.id));
    order.version += 1;
    Object.assign(order, {
      ...offerFieldsOf(offer),
      discountPct: patch.discountPct,
      taxable: patch.taxable,
    });
    return moneyTotals;
  }

  private async move(
    tx: Tx,
    actor: AuthUser,
    order: OrderRow,
    next: Partial<OrderRow> & { status: OrderStatus },
    note: string,
    action: string,
  ) {
    await tx
      .update(orders)
      .set({ ...next, version: order.version + 1 })
      .where(eq(orders.id, order.id));
    await tx.insert(orderEvents).values({ orderId: order.id, state: next.status, note, actorId: actor.id });
    const before = { status: order.status, partial: order.partial };
    await this.audit.record(
      tx,
      actor,
      changed(
        MODULE,
        orderLabel({ ...order, ...next }),
        before,
        { status: next.status, partial: next.partial ?? order.partial },
        action,
      ),
    );
  }

  private command(
    actor: AuthUser,
    id: string,
    version: number,
    from: readonly OrderStatus[],
    what: string,
    run: (tx: Tx, order: OrderRow) => Promise<void>,
  ) {
    return this.write(actor, id, async (tx) => {
      const order = await this.lock(tx, id, version, companyOf(actor));
      if (!from.includes(order.status) || order.withdrawnAt) throw this.cannot(order, what);
      await run(tx, order);
    });
  }

  // A customer changes an order only while it waits for approval.
  private mine(
    user: AuthUser,
    id: string,
    version: number,
    what: string,
    run: (tx: Tx, order: OrderRow) => Promise<void>,
  ) {
    return this.write(user, id, async (tx) => {
      const [visible] = await tx
        .select({ id: orders.id })
        .from(orders)
        .where(and(eq(orders.id, id), visibleTo(user)));
      if (!visible) throw notFound('Order');
      const order = await this.lock(tx, id, version);
      if (FINISHED_STATUSES.includes(order.status) || order.status === 'On Hold') throw this.cannot(order, what);
      if (order.status !== 'Pending Approval')
        throw new AppError(
          'conflict',
          409,
          'Approved orders are locked. For changes, contact your agent or Centuary admin.',
        );
      await run(tx, order);
    });
  }

  private async write(viewer: AuthUser, id: string, run: (tx: Tx) => Promise<void>): Promise<OrderDetail> {
    return this.db.transaction(async (tx) => {
      await run(tx);
      return this.repository.detail(tx, id, viewer);
    });
  }

  // An office command reaches only an order of the company it works in.
  private async lock(tx: Tx, id: string, version?: number, companyId?: string) {
    const [order] = await tx
      .select()
      .from(orders)
      .where(and(eq(orders.id, id), companyId ? eq(orders.companyId, companyId) : undefined))
      .for('update');
    if (!order) throw notFound('Order');
    if (version !== undefined && order.version !== version) throw stale();
    return order;
  }

  private async completedSlip(tx: Tx, order: OrderRow, slipId: string) {
    const [slip] = await tx
      .select({ id: packingSlips.id, number: packingSlips.number, status: packingSlips.status })
      .from(packingSlips)
      .where(and(eq(packingSlips.id, slipId), eq(packingSlips.orderId, order.id)));
    if (!slip) throw notFound('Packing slip');
    if (slip.status !== 'Completed')
      throw new AppError('conflict', 409, `${slipRef(slip.number)} is still a draft. Complete packing first.`);
    return slip;
  }

  private cannot(order: OrderRow, what: string) {
    const state = order.withdrawnAt ? 'being edited by the customer' : order.status.toLowerCase();
    return new AppError('conflict', 409, `${orderLabel(order)} is ${state}, so it can't be ${what} now.`);
  }

  private async idempotent(
    user: AuthUser,
    key: string | undefined,
    run: (tx: Tx) => Promise<OrderPlaced>,
  ): Promise<OrderPlaced> {
    try {
      return await this.db.transaction(async (tx) => {
        const placed = await run(tx);
        if (key)
          await tx
            .insert(orderIdempotency)
            .values({ userId: user.id, key, orderId: placed.id, alsoOrderIds: placed.also.map((o) => o.id) });
        return placed;
      });
    } catch (error) {
      const replay = key && isUniqueViolation(error) ? await this.replay(this.db, user.id, key) : null;
      if (replay) return replay;
      throw error;
    }
  }

  // A retried placement with the same Idempotency-Key answers with the order it already created.
  private async replay(db: DbOrTx, userId: string, key: string): Promise<OrderPlaced | null> {
    const [row] = await db
      .select({
        id: orders.id,
        number: orders.number,
        orderNumber: orders.orderNumber,
        business: customers.business,
        total: orders.total,
        alsoOrderIds: orderIdempotency.alsoOrderIds,
      })
      .from(orderIdempotency)
      .innerJoin(orders, eq(orders.id, orderIdempotency.orderId))
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .where(and(eq(orderIdempotency.userId, userId), eq(orderIdempotency.key, key)));
    if (!row) return null;
    const also = row.alsoOrderIds.length
      ? await db
          .select({ id: orders.id, number: orders.number, orderNumber: orders.orderNumber, total: orders.total })
          .from(orders)
          .where(inArray(orders.id, row.alsoOrderIds))
          .orderBy(asc(orders.number))
      : [];
    return {
      id: row.id,
      ref: orderLabel(row),
      requestNo: requestRef(row.number),
      business: row.business,
      total: row.total,
      also: also.map((o) => ({ id: o.id, ref: orderLabel(o), requestNo: requestRef(o.number), total: o.total })),
    };
  }
}

function fieldError(path: string, message: string) {
  return new AppError('validation_failed', 400, `${message}.`, [{ path, message }]);
}
