import { ROLES } from '@cz/domain';
import { describe, expect, it } from 'vitest';
import { NAV_GROUPS, NAV_ITEMS, navKeyForPath, routeAllows } from '../src/lib/navigation';

describe('Admin Navigation & Permissions', () => {
  it('defines valid navigation items and groups', () => {
    expect(NAV_ITEMS.length).toBeGreaterThan(10);
    expect(NAV_GROUPS.length).toBeGreaterThan(3);

    for (const item of NAV_ITEMS) {
      expect(item.key).toBeDefined();
      expect(item.label).toBeDefined();
      expect(item.href).toMatch(/^\/[a-z0-9\-_]+/);
    }
  });

  it('correctly maps route paths to nav keys', () => {
    const adminNav = ROLES.admin.nav;
    expect(navKeyForPath('/dashboard', null, adminNav)).toBe('dashboard');
    expect(navKeyForPath('/orders', null, adminNav)).toBe('orders');
    expect(navKeyForPath('/orders/123-abc', null, adminNav)).toBe('orders');
    expect(navKeyForPath('/orders/123-abc', 'requests', adminNav)).toBe('requests');
    expect(navKeyForPath('/packing', null, adminNav)).toBe('packing');
    expect(navKeyForPath('/invoices', null, adminNav)).toBe('invoices');
    expect(navKeyForPath('/customers', null, adminNav)).toBe('customers');
    expect(navKeyForPath('/agents', null, adminNav)).toBe('agents');
    expect(navKeyForPath('/agents/456-def', null, adminNav)).toBe('agents');
    expect(navKeyForPath('/products', null, adminNav)).toBe('products');
    expect(navKeyForPath('/categories', null, adminNav)).toBe('categories');
    expect(navKeyForPath('/tally', null, adminNav)).toBe('tally');
  });

  it('enforces role-based route permissions correctly', () => {
    // Admin has access to all portal routes
    const adminNav = ROLES.admin.nav;
    expect(routeAllows('/dashboard', adminNav)).toBe(true);
    expect(routeAllows('/orders', adminNav)).toBe(true);
    expect(routeAllows('/tally', adminNav)).toBe(true);
    expect(routeAllows('/companies', adminNav)).toBe(true);
    expect(routeAllows('/staff', adminNav)).toBe(true);

    // Sales role access
    const salesNav = ROLES.sales.nav;
    expect(routeAllows('/orders', salesNav)).toBe(true);
    expect(routeAllows('/requests', salesNav)).toBe(true);
    expect(routeAllows('/customers', salesNav)).toBe(true);
    expect(routeAllows('/companies', salesNav)).toBe(false);
    expect(routeAllows('/tally', salesNav)).toBe(false);

    // Finance role access
    const financeNav = ROLES.finance.nav;
    expect(routeAllows('/invoices', financeNav)).toBe(true);
    expect(routeAllows('/payments', financeNav)).toBe(true);
    expect(routeAllows('/tally', financeNav)).toBe(true);
    expect(routeAllows('/categories', financeNav)).toBe(false);

    // Packing role access
    const packingNav = ROLES.packing.nav;
    expect(routeAllows('/packing', packingNav)).toBe(true);
    expect(routeAllows('/orders', packingNav)).toBe(true);
    expect(routeAllows('/payments', packingNav)).toBe(false);
    expect(routeAllows('/staff', packingNav)).toBe(false);
  });
});
