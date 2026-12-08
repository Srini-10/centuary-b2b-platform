import { dashboardSchema, REPORT_TABS, reportQuerySchema, reportSchema } from '@cz/contracts';
import { ROLES } from '@cz/domain';
import { describe, expect, it } from 'vitest';
import { routeAllows } from '../src/lib/navigation';

describe('Dashboard & Reports Contracts and Permissions', () => {
  it('validates reportQuerySchema date range rules and defaults', () => {
    const valid = reportQuerySchema.safeParse({ from: '2026-04-01', to: '2026-12-01', offset: '0', limit: '25' });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.offset).toBe(0);
      expect(valid.data.limit).toBe(25);
    }

    const reversed = reportQuerySchema.safeParse({ from: '2026-12-01', to: '2026-04-01' });
    expect(reversed.success).toBe(false);

    const tooWide = reportQuerySchema.safeParse({ from: '2018-01-01', to: '2026-12-01' });
    expect(tooWide.success).toBe(false);
  });

  it('includes all 8 report tabs in REPORT_TABS and validates report/dashboard schemas', () => {
    expect(REPORT_TABS).toEqual([
      'sales',
      'product',
      'customer',
      'agent',
      'outstanding',
      'revenue',
      'order-status',
      'customer-purchase',
    ]);

    expect(
      dashboardSchema.safeParse({
        sales: null,
        pendingApproval: 0,
        awaitingPacking: 0,
        pipelineCount: 0,
        pipelineValue: 0,
        dispatched: 0,
        outstanding: 0,
        debtorCount: 0,
        debtors: [],
        customers: { active: 0, total: 0 },
        agents: null,
        topProducts: [],
        topCustomers: [],
        topAgents: null,
      }).success,
    ).toBe(true);

    expect(
      reportSchema.safeParse({
        tab: 'sales',
        title: 'Sales',
        period: { from: '2026-04-01', to: '2026-12-01', label: 'FY 2026–27', basis: 'invoice' },
        generatedAt: '2026-12-01T00:00:00.000Z',
        metrics: [],
        chart: null,
        table: { total: 0, rows: [] },
        selection: null,
        sort: 'month',
        dir: 'asc',
      }).success,
    ).toBe(true);
  });

  it('enforces role-based access to dashboard and reports routes', () => {
    expect(routeAllows('/dashboard', ROLES.admin.nav)).toBe(true);
    expect(routeAllows('/dashboard', ROLES.finance.nav)).toBe(true);
    expect(routeAllows('/dashboard', ROLES.sales.nav)).toBe(true);
    expect(routeAllows('/dashboard', ROLES.packing.nav)).toBe(true);

    expect(routeAllows('/reports', ROLES.admin.nav)).toBe(true);
    expect(routeAllows('/reports', ROLES.finance.nav)).toBe(true);
    expect(routeAllows('/reports', ROLES.sales.nav)).toBe(false);
    expect(routeAllows('/reports', ROLES.packing.nav)).toBe(false);
  });
});
