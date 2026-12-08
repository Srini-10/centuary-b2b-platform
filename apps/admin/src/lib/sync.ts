'use client';

import { type QueryKey, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

// Every view a saved change shows up in, by the query keys those views read. One map, so a screen that shows another
// screen's data is listed once here rather than remembered in each mutation.
const TOUCHES = {
  // An order moves its books, the sidebar counts, the dashboard, reports, party figures and the notifications it raises.
  order: [['orders'], ['dashboard'], ['reports'], ['customers'], ['agents'], ['invoices'], ['packing'], ['payments'], ['notifications']],
  // Money on an invoice moves the book, payments, its order, reports and every party figure.
  invoice: [['invoices'], ['payments'], ['orders'], ['dashboard'], ['reports'], ['customers'], ['agents']],
  // A slip moves the packing book, its order, the order's invoice copies and the dashboard.
  slip: [['packing'], ['orders'], ['invoices'], ['dashboard']],
  // Customers and agents show on each other (names, counts, pickers), on the dashboard, reports and in the order form and rows.
  party: [['customers'], ['agents'], ['dashboard'], ['reports'], ['orders']],
  // Products and categories show on each other, in the order form and among the dashboard's best sellers and reports.
  catalog: [['products'], ['categories'], ['stock-categories'], ['orders'], ['dashboard'], ['reports']],
  // Active offers are offered in the order form.
  offer: [['offers'], ['orders', 'new']],
  // Salespersons are picked in the order form.
  staff: [['staff'], ['orders', 'new']],
  // A company switched on, off or renamed changes the switcher's list and the Tally screen.
  company: [['companies'], ['me'], ['tally']],
  // The credit period moves every reminder and late-payer figure.
  reminders: [['invoices'], ['payments'], ['customers'], ['agents'], ['dashboard']],
  sample: [['samples'], ['orders', 'badges']],
  pricelist: [['pricelists'], ['orders', 'badges']],
  notifications: [['notifications']],
  tallySettings: [['tally']],
  // A sync or a fixed voucher moves orders, invoices, payments, stock and masters.
  tally: [['tally'], ['orders'], ['invoices'], ['payments'], ['packing'], ['dashboard'], ['reports'], ['customers'], ['agents'], ['products'], ['categories'], ['stock-categories'], ['companies']],
} satisfies Record<string, QueryKey[]>;

export type Change = keyof typeof TOUCHES;

// Marks every view of a change out of date: those on screen refetch now, the rest when next opened (staleTime is 0).
// The promise settles once the screen shows the new data, so a dialog can close onto it.
export function useSync() {
  const client = useQueryClient();
  return useCallback(
    (...changes: Change[]) => {
      const keys = new Map<string, QueryKey>(changes.flatMap((change) => TOUCHES[change]).map((key) => [JSON.stringify(key), key]));
      return Promise.all([...keys.values()].map((queryKey) => client.invalidateQueries({ queryKey }))).then(() => undefined);
    },
    [client],
  );
}
