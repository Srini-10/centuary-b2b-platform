import { NAV_KEYS, type NavKey } from '@cz/domain';
import type { ShellNavGroup, ShellNavItem } from '@cz/ui';

export const NAV_ITEMS: readonly (ShellNavItem & { key: NavKey })[] = [
  { key: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard', href: '/dashboard' },
  { key: 'products', label: 'Products', icon: 'Package', href: '/products' },
  { key: 'categories', label: 'Categories', icon: 'FolderTree', href: '/categories' },
  { key: 'agents', label: 'Agents', icon: 'UserCog', href: '/agents' },
  { key: 'customers', label: 'Customers', icon: 'Users', href: '/customers' },
  { key: 'requests', label: 'Order requests', icon: 'Inbox', href: '/requests' },
  { key: 'orders', label: 'Orders', icon: 'ClipboardList', href: '/orders' },
  { key: 'packing', label: 'Packing slips', icon: 'PackageOpen', href: '/packing' },
  { key: 'invoices', label: 'Invoices', icon: 'ReceiptIndianRupee', href: '/invoices' },
  { key: 'payments', label: 'Payments', icon: 'Wallet', href: '/payments' },
  { key: 'samples', label: 'Sample requests', icon: 'FlaskConical', href: '/samples' },
  { key: 'pricelists', label: 'Pricelist requests', icon: 'FileSpreadsheet', href: '/pricelists' },
  { key: 'offers', label: 'Offers & reminders', icon: 'BadgePercent', href: '/offers' },
  { key: 'notifications', label: 'Notifications', icon: 'BellRing', href: '/notifications' },
  { key: 'reports', label: 'Reports', icon: 'ChartColumnIncreasing', href: '/reports' },
  { key: 'audit', label: 'Audit logs', icon: 'ScrollText', href: '/audit' },
  { key: 'tally', label: 'Tally Integration', icon: 'RefreshCcwDot', href: '/tally' },
  { key: 'companies', label: 'Companies', icon: 'Landmark', href: '/companies' },
  { key: 'staff', label: 'Staff users', icon: 'ShieldCheck', href: '/staff' },
];

export const NAV_GROUPS: readonly ShellNavGroup[] = [
  { key: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard', items: ['dashboard'] },
  { key: 'catalog', label: 'Catalog', icon: 'Package', items: ['products', 'categories'] },
  { key: 'parties', label: 'Parties', icon: 'Users', items: ['agents', 'customers'] },
  { key: 'sales', label: 'Sales', icon: 'ClipboardList', items: ['requests', 'orders', 'packing', 'samples', 'pricelists'] },
  { key: 'finance', label: 'Finance', icon: 'Wallet', items: ['invoices', 'payments', 'offers'] },
  { key: 'comms', label: 'Communication', icon: 'BellRing', items: ['notifications'] },
  { key: 'system', label: 'Insights & system', icon: 'ChartColumnIncreasing', items: ['reports', 'audit', 'tally', 'companies', 'staff'] },
];

export function navKeyForPath(pathname: string, from?: string | null, allowed?: readonly NavKey[]): NavKey | null {
  const segment = pathname.split('/')[1] ?? '';
  const key = NAV_KEYS.find((navKey) => navKey === segment) ?? null;
  const origin = NAV_KEYS.find((navKey) => navKey === from);
  return origin && (!allowed || allowed.includes(origin)) ? origin : key;
}

// An order's detail page opens from Order requests, Orders or a customer's drawer, so any of those menus admits it.
export function routeAllows(pathname: string, nav: readonly NavKey[]): boolean {
  const key = navKeyForPath(pathname);
  if (key === 'orders' && pathname.split('/').length > 2) return (['requests', 'orders', 'customers'] as const).some((k) => nav.includes(k));
  return !key || nav.includes(key);
}
