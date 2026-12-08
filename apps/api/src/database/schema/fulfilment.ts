import type { BALE_TYPES, SHIFTS } from '@cz/domain';
import { date, index, integer, jsonb, numeric, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { apiAccess, app, timestamps } from './access.js';
import { slipStatus } from './enums.js';
import { orders } from './ordering.js';

// The mill's slip book continues from the prototype's last serial (505).
export const slipSeq = app.sequence('slip_seq', { startWith: 506 });

export interface SlipPiece {
  sortNo: string;
  metres: number | null;
}

export interface SlipQuality {
  sortNos: string[];
  quality: string;
  rate: number | null;
  pieces: SlipPiece[];
}

export const packingSlips = app.table(
  'packing_slips',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    number: integer('number').notNull().unique(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    // Printed on every page; it starts as the slip number and the office can correct it to match the pad.
    serialNo: text('serial_no').notNull(),
    date: date('date').notNull(),
    shift: text('shift').$type<(typeof SHIFTS)[number]>().notNull(),
    category: text('category').notNull().default(''),
    baleType: text('bale_type').$type<(typeof BALE_TYPES)[number]>().notNull(),
    packingType: text('packing_type').notNull(),
    frGroup: text('fr_group').notNull().default(''),
    collectorNo: text('collector_no').notNull().default(''),
    exciseNo: text('excise_no').notNull().default(''),
    contractNo: text('contract_no').notNull().default(''),
    sampleLength: text('sample_length').notNull().default(''),
    flags: text('flags').notNull().default(''),
    fentsRags: text('fents_rags').notNull().default(''),
    description: text('description').notNull().default(''),
    nettWt: numeric('nett_wt', { precision: 10, scale: 2, mode: 'number' }),
    grossWt: numeric('gross_wt', { precision: 10, scale: 2, mode: 'number' }),
    // Piece slots keep their positions on the pad, so a blank slot is stored as metres null.
    qualities: jsonb('qualities').$type<SlipQuality[]>().notNull(),
    status: slipStatus('status').notNull().default('Draft'),
    cancelReason: text('cancel_reason').notNull().default(''),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    source: text('source').$type<'app' | 'tally'>().notNull().default('app'),
    tallyDnGuid: text('tally_dn_guid').unique(),
    tallyDnNumber: text('tally_dn_number'),
    tallyDnMasterId: integer('tally_dn_master_id'),
    tallyDnAlterId: integer('tally_dn_alter_id'),
    tallyDnSyncedAt: timestamp('tally_dn_synced_at', { withTimezone: true }),
    version: integer('version').notNull().default(1),
    ...timestamps,
  },
  (t) => [index('packing_slips_order_idx').on(t.orderId), index('packing_slips_date_idx').on(t.date), apiAccess()],
);
