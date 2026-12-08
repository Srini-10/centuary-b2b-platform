import type { Dashboard, NavBadges } from '@cz/contracts';
import type { StaffRole } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, count, countDistinct, eq, inArray, isNull, sql } from 'drizzle-orm';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { agentCompanies, agents, customerCompanies, customers, pricelistRequests, products, sampleRequests, users } from '../../database/schema/index.js';
import { FiguresService } from '../figures/figures.service.js';

const byId = <T extends { id: string }>(rows: T[]) => new Map(rows.map((row) => [row.id, row]));

@Injectable()
export class DashboardService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly figures: FiguresService,
  ) {}

  // The sidebar counts what waits on the office: order requests, and sample and pricelist requests not yet worked.
  async badges(viewer: AuthUser): Promise<NavBadges> {
    const companyId = companyOf(viewer);
    const [{ pendingApproval }, [samples], [pricelists]] = await Promise.all([
      this.figures.orderCounts([companyId]),
      this.db.select({ n: count() }).from(sampleRequests).where(and(eq(sampleRequests.companyId, companyId), eq(sampleRequests.status, 'Requested'))),
      this.db.select({ n: count() }).from(pricelistRequests).where(and(eq(pricelistRequests.companyId, companyId), eq(pricelistRequests.status, 'Requested'))),
    ]);
    return { requests: pendingApproval, samples: samples?.n ?? 0, pricelists: pricelists?.n ?? 0 };
  }

  async get(viewer: AuthUser): Promise<Dashboard> {
    const role = viewer.role as StaffRole;
    const seesSales = role !== 'sales' && role !== 'packing';
    const seesAgents = role !== 'sales';
    const companyId = companyOf(viewer);
    const ids = [companyId];
    // Standing, sales and agent figures all read the same invoice book; it is loaded once.
    const ledger = this.figures.companyLedger(ids);
    const [orders, standing, sales, agentSales, bestSellers, topCustomers, [customerCounts], [agentCounts]] = await Promise.all([
      this.figures.orderCounts(ids),
      this.figures.customerStanding(ids, { ledger }),
      this.figures.salesSummary(ids, undefined, ledger),
      this.figures.agentSales(ids, undefined, ledger),
      this.figures.bestSellers(ids, 4),
      this.figures.topCustomers(ids, 4),
      this.db
        .select({ total: count(), active: count(sql`case when ${users.status} = 'active' then 1 end`) })
        .from(customers)
        .innerJoin(users, eq(users.id, customers.userId))
        .innerJoin(customerCompanies, and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt))),
      this.db
        .select({ active: count(sql`case when ${users.status} = 'active' then 1 end`), territories: countDistinct(sql`nullif(btrim(${agents.territory}), '')`) })
        .from(agents)
        .innerJoin(users, eq(users.id, agents.userId))
        .innerJoin(agentCompanies, and(eq(agentCompanies.agentId, agents.id), eq(agentCompanies.companyId, companyId))),
    ]);

    const owing = [...standing].filter(([, figures]) => figures.outstanding > 0).sort(([, a], [, b]) => b.outstanding - a.outstanding);
    const leaders = [...agentSales].filter(([, figures]) => figures.ytd > 0).sort(([, a], [, b]) => b.ytd - a.ytd).slice(0, 3);
    const customerIds = [...new Set([...owing.slice(0, 5).map(([id]) => id), ...topCustomers.map((c) => c.customerId)])];
    const [customerRows, productRows, agentRows] = await Promise.all([
      customerIds.length
        ? this.db
            .select({ id: customers.id, business: customers.business, city: customers.city, agentName: agents.name })
            .from(customers)
            .leftJoin(customerCompanies, and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)))
            .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
            .where(inArray(customers.id, customerIds))
        : [],
      bestSellers.length
        ? this.db
            .select({ id: products.id, name: products.name, shortNo: products.shortNo, unit: products.unit })
            .from(products)
            .where(inArray(products.id, bestSellers.map((p) => p.productId)))
        : [],
      leaders.length ? this.db.select({ id: agents.id, name: agents.name, territory: agents.territory }).from(agents).where(inArray(agents.id, leaders.map(([id]) => id))) : [],
    ]);
    const customer = byId(customerRows);
    const product = byId(productRows);
    const agent = byId(agentRows);

    return {
      sales: seesSales ? sales : null,
      ...orders,
      outstanding: owing.reduce((sum, [, figures]) => sum + figures.outstanding, 0),
      debtorCount: owing.length,
      debtors: owing.slice(0, 5).flatMap(([id, figures]) => {
        const row = customer.get(id);
        return row ? [{ ...row, amount: figures.outstanding }] : [];
      }),
      customers: { active: customerCounts?.active ?? 0, total: customerCounts?.total ?? 0 },
      agents: seesAgents ? { active: agentCounts?.active ?? 0, territories: agentCounts?.territories ?? 0 } : null,
      topProducts: bestSellers.flatMap((best) => {
        const row = product.get(best.productId);
        return row ? [{ ...row, quantity: best.quantity }] : [];
      }),
      topCustomers: topCustomers.flatMap((top) => {
        const found = customer.get(top.customerId);
        if (!found) return [];
        const { agentName: _, ...row } = found;
        return [{ ...row, trend: seesSales ? top.trend : null }];
      }),
      topAgents: seesAgents
        ? leaders.flatMap(([id, figures]) => {
            const row = agent.get(id);
            return row ? [{ ...row, sales: figures.ytd }] : [];
          })
        : null,
    };
  }
}
