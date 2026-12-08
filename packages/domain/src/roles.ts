export const NAV_KEYS = [
  'dashboard',
  'products',
  'categories',
  'agents',
  'customers',
  'requests',
  'orders',
  'packing',
  'invoices',
  'payments',
  'samples',
  'pricelists',
  'offers',
  'notifications',
  'reports',
  'audit',
  'tally',
  'staff',
  'companies',
] as const;
export type NavKey = (typeof NAV_KEYS)[number];

export const CAPABILITIES = ['edit', 'approve', 'verifyPayment', 'dispatch', 'manageMasters', 'placeOrder'] as const;
export type Capability = (typeof CAPABILITIES)[number];

export const STAFF_ROLES = ['admin', 'finance', 'sales', 'packing'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export interface RoleDefinition {
  key: StaffRole;
  label: string;
  desc: string;
  nav: readonly NavKey[];
  can: Readonly<Record<Capability, boolean>>;
}

export const ROLES: Readonly<Record<StaffRole, RoleDefinition>> = {
  admin: {
    key: 'admin',
    label: 'Admin',
    desc: 'Full access to every module',
    nav: NAV_KEYS,
    can: { edit: true, approve: true, verifyPayment: true, dispatch: true, manageMasters: true, placeOrder: true },
  },
  finance: {
    key: 'finance',
    label: 'Finance Admin',
    desc: 'Payments, invoices and finance reports',
    nav: ['dashboard', 'customers', 'invoices', 'payments', 'offers', 'tally', 'reports'],
    can: { edit: false, approve: false, verifyPayment: true, dispatch: false, manageMasters: false, placeOrder: false },
  },
  sales: {
    key: 'sales',
    label: 'Salesperson',
    desc: 'Field sales — places orders for agents and parties; no sales or revenue figures',
    nav: ['dashboard', 'requests', 'orders', 'packing', 'payments', 'samples', 'pricelists', 'products', 'customers'],
    can: { edit: false, approve: false, verifyPayment: false, dispatch: false, manageMasters: false, placeOrder: true },
  },
  packing: {
    key: 'packing',
    label: 'Package Management',
    desc: 'Order processing, packing and dispatch',
    nav: ['dashboard', 'requests', 'orders', 'packing', 'invoices', 'products', 'customers'],
    can: { edit: false, approve: false, verifyPayment: false, dispatch: true, manageMasters: false, placeOrder: false },
  },
};

export const APP_ROLE_LABELS = { agent: 'Agent', customer: 'Customer' } as const;
export type AppRole = keyof typeof APP_ROLE_LABELS;
