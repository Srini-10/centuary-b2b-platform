import { STOCK_STATUSES, UNITS } from '@cz/domain';
import { sql } from 'drizzle-orm';
import { boolean, index, integer, jsonb, numeric, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { apiAccess, app, timestamps } from './access.js';
import { companies } from './companies.js';

export const unit = app.enum('unit', UNITS);
export const stockStatus = app.enum('stock_status', STOCK_STATUSES);

export const categories = app.table(
  'categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    gstRate: numeric('gst_rate', { precision: 5, scale: 2, mode: 'number' }).notNull().default(0),
    sort: integer('sort').notNull().default(0),
    // The Tally master this row is, once either side has created it.
    tallyName: text('tally_name'),
    tallyGuid: text('tally_guid'),
    tallyMasterId: integer('tally_master_id'),
    tallyAlterId: integer('tally_alter_id'),
    tallySyncedAt: timestamp('tally_synced_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index('categories_company_idx').on(t.companyId, t.sort),
    uniqueIndex('categories_tally_guid_key').on(t.companyId, t.tallyGuid).where(sql`${t.tallyGuid} is not null`),
    apiAccess(),
  ],
);

export const stockCategories = app.table(
  'stock_categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    // The Tally master this row is, once the connector has read or written it.
    tallyName: text('tally_name'),
    tallyGuid: text('tally_guid'),
    tallyMasterId: integer('tally_master_id'),
    tallyAlterId: integer('tally_alter_id'),
    tallySyncedAt: timestamp('tally_synced_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index('stock_categories_company_idx').on(t.companyId, t.name),
    uniqueIndex('stock_categories_tally_guid_key').on(t.companyId, t.tallyGuid).where(sql`${t.tallyGuid} is not null`),
    apiAccess(),
  ],
);

export const products = app.table(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    shortNo: text('short_no').notNull(),
    name: text('name').notNull(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'restrict' }),
    sortNo: text('sort_no').notNull().default(''),
    tallyCategory: text('tally_category').notNull().default(''),
    // The stock category master that name is, once the connector has read it: a rename in Tally follows this link.
    tallyCategoryId: uuid('tally_category_id').references(() => stockCategories.id, { onDelete: 'set null' }),
    wth: numeric('wth', { precision: 6, scale: 2, mode: 'number' }).notNull(),
    unit: unit('unit').notNull().default('Meters'),
    price: numeric('price', { precision: 14, scale: 2, mode: 'number' }).notNull(),
    gstRate: numeric('gst_rate', { precision: 5, scale: 2, mode: 'number' }).notNull().default(5),
    batchEnabled: boolean('batch_enabled').notNull().default(false),
    batch: text('batch').notNull().default(''),
    benchmark: integer('benchmark').notNull().default(0),
    stockQty: numeric('stock_qty', { precision: 14, scale: 2, mode: 'number' }),
    stockStatus: stockStatus('stock_status').notNull().default('in'),
    stockManual: boolean('stock_manual').notNull().default(true),
    active: boolean('active').notNull().default(true),
    colors: text('colors').array().notNull().default(sql`'{}'::text[]`),
    sizes: text('sizes').array().notNull().default(sql`'{}'::text[]`),
    gsm: integer('gsm').array().notNull().default(sql`'{}'::integer[]`),
    description: text('description').notNull().default(''),
    imagePath: text('image_path'),
    imagePaths: text('image_paths').array().notNull().default(sql`'{}'::text[]`),
    // The Tally master this row is, once either side has created it.
    tallyName: text('tally_name'),
    tallyGuid: text('tally_guid'),
    tallyMasterId: integer('tally_master_id'),
    tallyAlterId: integer('tally_alter_id'),
    // Every rate Tally was last read holding for this item, and the level the platform's own price is written back to
    // ('' is the item's selling price). Rates the books never showed leave both as they were.
    tallyPrices: jsonb('tally_prices').notNull().default(sql`'[]'::jsonb`),
    tallyPriceLevel: text('tally_price_level').notNull().default(''),
    tallySyncedAt: timestamp('tally_synced_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('products_short_no_key').on(t.companyId, t.shortNo).where(sql`${t.deletedAt} is null`),
    uniqueIndex('products_tally_guid_key').on(t.companyId, t.tallyGuid).where(sql`${t.tallyGuid} is not null`),
    index('products_company_idx').on(t.companyId, t.createdAt),
    apiAccess(),
  ],
);
