import { z } from 'zod';
import { unitSchema } from './catalog.js';
import { nullableText, trendPointSchema } from './common.js';

// Sections a role may not see arrive as null: sales for Salesperson and Package Management, agents for Salesperson.
export const dashboardSchema = z.object({
  sales: z
    .object({ ytd: z.number(), mtd: z.number(), revenue: z.number(), trend: z.array(trendPointSchema) })
    .nullable(),
  pendingApproval: z.number().int(),
  awaitingPacking: z.number().int(),
  pipelineCount: z.number().int(),
  pipelineValue: z.number(),
  dispatched: z.number().int(),
  outstanding: z.number(),
  debtorCount: z.number().int(),
  debtors: z.array(
    z.object({
      id: z.uuid(),
      business: z.string(),
      city: z.string(),
      agentName: nullableText(),
      amount: z.number(),
    }),
  ),
  customers: z.object({ active: z.number().int(), total: z.number().int() }),
  agents: z.object({ active: z.number().int(), territories: z.number().int() }).nullable(),
  topProducts: z.array(
    z.object({ id: z.uuid(), name: z.string(), shortNo: z.string(), quantity: z.number(), unit: unitSchema }),
  ),
  topCustomers: z.array(
    z.object({ id: z.uuid(), business: z.string(), city: z.string(), trend: z.array(z.number()).nullable() }),
  ),
  topAgents: z.array(z.object({ id: z.uuid(), name: z.string(), territory: z.string(), sales: z.number() })).nullable(),
});
export type Dashboard = z.infer<typeof dashboardSchema>;

// Sidebar counts: open requests, and (from Phase 4) requested samples and pricelists.
export const navBadgesSchema = z.object({ requests: z.number().int(), samples: z.number().int(), pricelists: z.number().int() });
export type NavBadges = z.infer<typeof navBadgesSchema>;
