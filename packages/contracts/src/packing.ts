import { BALE_TYPES, MAX_QUALITIES, SHIFTS, SLIP_STATUSES } from '@cz/domain';
import { z } from 'zod';
import {
  deliveryModeSchema,
  nullableDate,
  nullableDateTime,
  nullableNumber,
  nullableText,
  orderStatusSchema,
  pageOf,
  pageQuerySchema,
  payModeSchema,
  sellerSchema,
} from './common.js';

export const slipStatusSchema = z.enum(SLIP_STATUSES).meta({ id: 'SlipStatus' });

// A blank slot keeps its place on the pad, so metres may be null.
export const slipPieceSchema = z.object({ sortNo: z.string().trim().max(20), metres: nullableNumber() });
export const slipQualitySchema = z.object({
  sortNos: z.array(z.string()),
  quality: z.string(),
  rate: nullableNumber(),
  pieces: z.array(slipPieceSchema),
});
export type SlipQualityView = z.infer<typeof slipQualitySchema>;

const pieceInput = z.object({
  sortNo: z.string().trim().max(20),
  metres: z.number().min(0, 'Enter metres of 0 or more').max(10_000, 'Enter metres up to 10,000').nullable(),
});
const qualityInput = z.object({
  sortNos: z.array(z.string().trim().min(1).max(20)).max(12, 'Up to 12 sort numbers per quality'),
  quality: z.string().trim().max(120),
  rate: z.number().min(0, 'Enter a rate of ₹0 or more').max(10_000_000).nullable(),
  pieces: z.array(pieceInput).max(20, 'A quality holds 20 pieces'),
});
const text = (max = 80) => z.string().trim().max(max);
const weight = z.number().min(0, 'Enter a weight of 0 or more').max(100_000).nullable();

export const slipFieldsSchema = z.object({
  date: z.iso.date('Enter the slip date'),
  shift: z.enum(SHIFTS),
  category: text(),
  baleType: z.enum(BALE_TYPES),
  packingType: text(80),
  frGroup: text(),
  collectorNo: text(),
  exciseNo: text(),
  contractNo: text(),
  sampleLength: text(),
  flags: text(),
  fentsRags: text(),
  description: text(200),
  nettWt: weight,
  grossWt: weight,
  qualities: z.array(qualityInput).min(1, 'Add at least one quality').max(MAX_QUALITIES, `A slip holds up to ${MAX_QUALITIES} qualities`),
});

// A new slip takes the next serial unless the office typed the pad's own.
export const slipCreateSchema = slipFieldsSchema.extend({ orderId: z.uuid(), serialNo: text(20).optional() });
export type SlipCreate = z.infer<typeof slipCreateSchema>;

export const slipUpdateSchema = slipFieldsSchema.extend({ version: z.number().int(), serialNo: text(20).min(1, 'Enter the serial number') });
export type SlipUpdate = z.infer<typeof slipUpdateSchema>;

export const slipTotalsSchema = z.object({ pieces: z.number().int(), metres: z.number(), sqMtr: z.number() }).meta({ id: 'SlipTotals' });

export const slipOrderSchema = z.object({
  id: z.uuid(),
  ref: z.string(),
  business: z.string(),
  status: orderStatusSchema,
  payMode: payModeSchema,
  orderedMetres: z.number(),
  cutLength: nullableNumber(),
  lineCuts: z.boolean(),
  // Qualities and rates from the order, offered when a quality name is typed.
  qualities: z.array(z.object({ quality: z.string(), rate: z.number() })),
  // Optional Delivery Note metadata hydrated on server reads so Delivery Note previews match Tally without changing draft tests.
  orderedAt: nullableDateTime().optional(),
  placedAt: z.iso.datetime().optional(),
  address: z.string().optional(),
  gstNo: nullableText().optional(),
  transport: z.string().optional(),
  deliveryPlace: z.string().optional(),
  deliveryMode: deliveryModeSchema.optional(),
  deliveryDate: nullableDate().optional(),
  lr: z.string().optional(),
  narration: z.string().optional(),
});

export const slipSchema = slipFieldsSchema.extend({
  id: z.uuid(),
  ref: z.string(),
  serialNo: z.string(),
  status: slipStatusSchema,
  cancelReason: z.string().optional().default(''),
  source: z.enum(['app', 'tally']).optional(),
  tallyDnNumber: nullableText().optional(),
  version: z.number().int(),
  completedAt: nullableDateTime(),
  qualities: z.array(slipQualitySchema),
  seller: sellerSchema,
  nettWt: nullableNumber(),
  grossWt: nullableNumber(),
  totals: slipTotalsSchema,
  order: slipOrderSchema,
});
export type Slip = z.infer<typeof slipSchema>;

// What "Fill packing slip" opens: the order's qualities and the serial the slip will most likely take.
export const slipDraftSchema = slipFieldsSchema.extend({
  ref: z.string(),
  serialNo: z.string(),
  qualities: z.array(slipQualitySchema),
  nettWt: nullableNumber(),
  grossWt: nullableNumber(),
  order: slipOrderSchema,
  seller: sellerSchema,
});
export type SlipDraft = z.infer<typeof slipDraftSchema>;

export const slipRowSchema = z.object({
  id: z.uuid(),
  ref: z.string(),
  serialNo: z.string(),
  date: z.iso.date(),
  orderId: z.uuid(),
  orderRef: z.string(),
  business: z.string(),
  packingType: z.string(),
  qualities: z.number().int(),
  pieces: z.number().int(),
  metres: z.number(),
  status: slipStatusSchema,
  cancelReason: z.string().optional().default(''),
});
export type SlipRow = z.infer<typeof slipRowSchema>;

export const slipPageSchema = pageOf(slipRowSchema);
export type SlipPage = z.infer<typeof slipPageSchema>;

export const slipQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  customerId: z.uuid().optional(),
  status: slipStatusSchema.optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});
export type SlipQuery = z.infer<typeof slipQuerySchema>;

export const packingSummarySchema = z.object({
  awaitingPacking: z.number().int(),
  drafts: z.number().int(),
  metresPacked: z.number(),
  // Orders a new slip can be raised for, the same stages the order detail allows.
  packable: z.array(z.object({ id: z.uuid(), ref: z.string(), business: z.string() })),
});
export type PackingSummary = z.infer<typeof packingSummarySchema>;

export const slipDraftQuerySchema = z.object({ orderId: z.uuid() });
