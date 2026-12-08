import { z } from 'zod';
import { unitSchema } from './catalog.js';
import { idListSchema, nullableDateText, nullableText, orderStatusSchema, pageQuerySchema } from './common.js';

// The report book the prototype offered, kept in its order. Every tab reads the same books the rest of the office
// reads: sales, revenue and outstanding from numbered invoices, product/customer/agent/status from the order book.
export const REPORT_TABS = [
  'sales',
  'product',
  'customer',
  'agent',
  'outstanding',
  'revenue',
  'order-status',
  'customer-purchase',
] as const;
export const reportTabSchema = z.enum(REPORT_TABS).meta({ id: 'ReportTab' });
export type ReportTab = z.infer<typeof reportTabSchema>;

export const REPORT_FORMATS = ['money', 'count'] as const;
export const reportFormatSchema = z.enum(REPORT_FORMATS).meta({ id: 'ReportFormat' });
export type ReportFormat = z.infer<typeof reportFormatSchema>;

// A range wider than this is not an office report; it keeps a stray year in a date box from scanning the whole book.
const MAX_REPORT_DAYS = 366 * 5;

export const reportQuerySchema = pageQuerySchema
  .extend({
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    agentIds: idListSchema.optional(),
    customerId: z.uuid().optional(),
    q: z.string().trim().max(100).optional(),
    sort: z.string().trim().max(40).optional(),
    dir: z.enum(['asc', 'desc']).optional(),
  })
  .superRefine((query, ctx) => {
    if (query.from && query.to && query.from > query.to) {
      ctx.addIssue({ code: 'custom', path: ['from'], message: 'The From date must be on or before the To date' });
    }
    if (query.from && query.to) {
      const days = (Date.parse(`${query.to}T00:00:00Z`) - Date.parse(`${query.from}T00:00:00Z`)) / 86_400_000;
      if (days > MAX_REPORT_DAYS) ctx.addIssue({ code: 'custom', path: ['from'], message: 'Choose a date range of five years or less' });
    }
  });
export type ReportQuery = z.infer<typeof reportQuerySchema>;

// A summary tile. `key` picks the icon on the screen; the API owns the wording so every reader sees the same definition.
export const reportMetricSchema = z
  .object({
    key: z.string(),
    label: z.string(),
    value: z.number(),
    format: reportFormatSchema,
    hint: z.string(),
  })
  .meta({ id: 'ReportMetric' });
export type ReportMetric = z.infer<typeof reportMetricSchema>;

export const reportChartPointSchema = z.object({ label: z.string(), value: z.number() }).meta({ id: 'ReportChartPoint' });
export type ReportChartPoint = z.infer<typeof reportChartPointSchema>;

// trend = line/area over months, bar = columns, donut = status split. `format` tells the chart whether to print money.
export const reportChartSchema = z
  .object({
    kind: z.enum(['trend', 'bar', 'donut']),
    format: reportFormatSchema,
    horizontal: z.boolean(),
    points: z.array(reportChartPointSchema),
  })
  .meta({ id: 'ReportChart' });
export type ReportChart = z.infer<typeof reportChartSchema>;

// One row shape for every table, with only the fields its tab uses filled in. This keeps a single, stable contract for
// the screen and the CSV export while the tabs stay free to show different columns.
export const reportRowSchema = z
  .object({
    id: z.uuid().nullable().optional(),
    label: z.string(),
    sub: nullableText().optional(),
    orders: z.number().int().optional(),
    invoices: z.number().int().optional(),
    receipts: z.number().int().optional(),
    items: z.number().int().optional(),
    quantity: z.number().optional(),
    unit: unitSchema.optional(),
    value: z.number().optional(),
    collected: z.number().optional(),
    outstanding: z.number().optional(),
    status: orderStatusSchema.optional(),
    date: nullableDateText().optional(),
  })
  .meta({ id: 'ReportRow' });
export type ReportRow = z.infer<typeof reportRowSchema>;

export const reportTableSchema = z
  .object({
    total: z.number().int(),
    rows: z.array(reportRowSchema),
  })
  .meta({ id: 'ReportTable' });
export type ReportTable = z.infer<typeof reportTableSchema>;

export const reportPeriodSchema = z
  .object({
    from: z.iso.date(),
    to: z.iso.date(),
    label: z.string(),
    // Whether the tab counted invoice dates or the day the order was placed.
    basis: z.enum(['invoice', 'order']),
  })
  .meta({ id: 'ReportPeriod' });
export type ReportPeriod = z.infer<typeof reportPeriodSchema>;

export const reportSchema = z.object({
  tab: reportTabSchema,
  title: z.string(),
  period: reportPeriodSchema,
  generatedAt: z.iso.datetime(),
  metrics: z.array(reportMetricSchema),
  chart: reportChartSchema.nullable(),
  table: reportTableSchema.nullable(),
  // Customer Purchase needs a party; when none is chosen the API reports the party with the most purchases in the period.
  selection: z.object({ customerId: z.uuid(), business: z.string() }).nullable(),
  sort: z.string(),
  dir: z.enum(['asc', 'desc']),
});
export type Report = z.infer<typeof reportSchema>;
