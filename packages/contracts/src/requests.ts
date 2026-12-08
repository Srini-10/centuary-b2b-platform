import { PRICELIST_STATUSES, SAMPLE_STATUSES } from '@cz/domain';
import { z } from 'zod';
import { nullableDateTime, nullableId, nullableText, pageOf, pageQuerySchema } from './common.js';

export const sampleStatusSchema = z.enum(SAMPLE_STATUSES).meta({ id: 'SampleStatus' });
export const pricelistStatusSchema = z.enum(PRICELIST_STATUSES).meta({ id: 'PricelistStatus' });

const requesterFields = {
  id: z.uuid(),
  ref: z.string(),
  createdAt: z.iso.datetime(),
  forSelf: z.boolean(),
  customerId: nullableId(),
  business: nullableText(),
  agentId: nullableId(),
  agentName: nullableText(),
  contact: nullableText().optional(),
  mobile: nullableText().optional(),
  city: nullableText().optional(),
  address: nullableText().optional(),
  notes: z.string(),
  raisedBy: z.string(),
};

// A requested fabric carries the rate it is sold at, so the requester sees the price with the swatch.
export const sampleProductSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    price: z.number().optional(),
    unit: z.string().optional(),
    shortNo: nullableText().optional(),
  })
  .meta({ id: 'SampleProduct' });
export type SampleProduct = z.infer<typeof sampleProductSchema>;

export const sampleRequestSchema = z
  .object({
    ...requesterFields,
    products: z.array(sampleProductSchema),
    colour: z.string(),
    status: sampleStatusSchema,
    dispatchedAt: nullableDateTime().optional(),
  })
  .meta({ id: 'SampleRequest' });
export type SampleRequest = z.infer<typeof sampleRequestSchema>;

// The rate card frozen when the office marked the request sent.
export const sentPricelistProductSchema = z
  .object({
    shortNo: z.string(),
    name: z.string(),
    price: z.number(),
    unit: z.string(),
    gstRate: z.number().optional(),
    wth: z.number().optional(),
  })
  .meta({ id: 'SentPricelistProduct' });
export type SentPricelistProduct = z.infer<typeof sentPricelistProductSchema>;

export const sentPricelistCategorySchema = z
  .object({
    name: z.string(),
    products: z.array(sentPricelistProductSchema),
  })
  .meta({ id: 'SentPricelistCategory' });
export type SentPricelistCategory = z.infer<typeof sentPricelistCategorySchema>;

export const sentPricelistContractSchema = z
  .object({ categories: z.array(sentPricelistCategorySchema) })
  .meta({ id: 'SentPricelistContract' });
export type SentPricelistContract = z.infer<typeof sentPricelistContractSchema>;

// A requested category names the rate card it asked for; the span is indicative while it is being prepared.
export const pricelistCategoryViewSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    productCount: z.number().optional(),
    priceRange: nullableText().optional(),
  })
  .meta({ id: 'PricelistCategory' });
export type PricelistCategoryView = z.infer<typeof pricelistCategoryViewSchema>;

export const pricelistRequestSchema = z
  .object({
    ...requesterFields,
    // Empty means the full rate card.
    categories: z.array(pricelistCategoryViewSchema),
    status: pricelistStatusSchema,
    // Set once the office has sent the rate card, which the requester can then open.
    sentAt: z.iso.datetime().nullable().meta({ type: 'string', format: 'date-time', nullable: true }),
    sentList: sentPricelistContractSchema.nullable().optional(),
  })
  .meta({ id: 'PricelistRequest' });
export type PricelistRequest = z.infer<typeof pricelistRequestSchema>;

const requestFilters = {
  q: z.string().trim().max(100).optional(),
  agentId: z.uuid().optional(),
};
export const sampleQuerySchema = pageQuerySchema.extend({ ...requestFilters, status: sampleStatusSchema.optional() });
export type SampleQuery = z.infer<typeof sampleQuerySchema>;
export const pricelistQuerySchema = pageQuerySchema.extend({
  ...requestFilters,
  status: pricelistStatusSchema.optional(),
});
export type PricelistQuery = z.infer<typeof pricelistQuerySchema>;

export const samplePageSchema = pageOf(sampleRequestSchema).extend({
  open: z.number().int(),
  sentThisQuarter: z.number().int(),
  qualitiesRequested: z.number().int(),
});
export type SamplePage = z.infer<typeof samplePageSchema>;

export const pricelistPageSchema = pageOf(pricelistRequestSchema).extend({
  open: z.number().int(),
  sentThisQuarter: z.number().int(),
  qualitiesPriced: z.number().int(),
});
export type PricelistPage = z.infer<typeof pricelistPageSchema>;

export const sampleStatusInputSchema = z.object({ status: sampleStatusSchema });
export type SampleStatusInput = z.infer<typeof sampleStatusInputSchema>;
export const pricelistStatusInputSchema = z.object({ status: pricelistStatusSchema });
export type PricelistStatusInput = z.infer<typeof pricelistStatusInputSchema>;

// An agent asks for a party or for themselves; a customer always asks for itself, so it leaves both unset.
const requesterInput = {
  forSelf: z.boolean(),
  customerId: nullableId(),
  notes: z.string().trim().max(500),
};
export const sampleInputSchema = z.object({
  ...requesterInput,
  productIds: z.array(z.uuid()).min(1, 'Choose at least one fabric').max(20, 'Choose up to 20 fabrics'),
  // Sample requests no longer ask for a colour; older clients may still send one.
  colour: z.string().trim().max(40).optional().default(''),
});
export type SampleInput = z.infer<typeof sampleInputSchema>;

export const pricelistInputSchema = z.object({ ...requesterInput, categoryIds: z.array(z.uuid()).max(50) });
export type PricelistInput = z.infer<typeof pricelistInputSchema>;

export const myRequestsSchema = z.object({
  samples: z.array(sampleRequestSchema),
  pricelists: z.array(pricelistRequestSchema),
});
export type MyRequests = z.infer<typeof myRequestsSchema>;
