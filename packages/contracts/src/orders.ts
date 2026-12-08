import { z } from 'zod';
import { unitSchema } from './catalog.js';
import {
  deliveryModeSchema,
  idListSchema,
  lineStatusSchema,
  nullableDate,
  nullableDateTime,
  nullableId,
  nullableNumber,
  nullableText,
  orderStatusSchema,
  pageOf,
  pageQuerySchema,
  payModeSchema,
  requiredText,
} from './common.js';
import { invoiceSourceSchema, payMethodSchema } from './invoices.js';
import { appliedOfferSchema, proformaOfferSchema } from './offers.js';
import { slipStatusSchema } from './packing.js';
import { agentOptionSchema } from './parties.js';

export const totalsSchema = z
  .object({
    subtotal: z.number(),
    discountPct: z.number(),
    discount: z.number(),
    taxable: z.number(),
    cgst: z.number(),
    sgst: z.number(),
    igst: z.number(),
    gst: z.number(),
    total: z.number(),
    proformaPct: z.number(),
    proformaDiscount: z.number(),
    offers: z.array(appliedOfferSchema).optional(),
  })
  .meta({ id: 'Totals' });
export type OrderTotals = z.infer<typeof totalsSchema>;

export const orderLineSchema = z
  .object({
    id: z.uuid(),
    productId: z.uuid(),
    name: z.string(),
    shortNo: z.string(),
    unit: unitSchema,
    color: nullableText(),
    size: nullableText(),
    gsm: z.number().int().nullable(),
    qty: z.number(),
    price: z.number(),
    tan: nullableNumber(),
    cutPiece: nullableNumber(),
    cutLen: nullableNumber(),
    lineStatus: lineStatusSchema,
    rejectReason: z.string(),
  })
  .meta({ id: 'OrderLine' });
export type OrderLine = z.infer<typeof orderLineSchema>;

export const timelineNoteSchema = z.object({
  text: z.string(),
  at: nullableDateTime(),
});
export type TimelineNoteView = z.infer<typeof timelineNoteSchema>;

export const timelineStepSchema = z
  .object({
    state: orderStatusSchema,
    done: z.boolean(),
    current: z.boolean(),
    at: nullableDateTime(),
    notes: z.array(z.string()),
    noteEntries: z.array(timelineNoteSchema).optional(),
  })
  .meta({ id: 'TimelineStep' });
export type TimelineStepView = z.infer<typeof timelineStepSchema>;

export const orderPartySchema = z
  .object({
    id: z.uuid(),
    business: z.string(),
    contact: z.string(),
    mobile: z.string(),
    gstNo: nullableText(),
    address: z.string(),
  })
  .meta({ id: 'OrderParty' });
export const orderAgentSchema = z
  .object({ id: z.uuid(), name: z.string(), territory: z.string() })
  .meta({ id: 'OrderAgent' });
export const orderProformaSchema = z.object({ label: z.string(), pct: z.number() }).meta({ id: 'OrderProforma' });
export const orderSlipSchema = z
  .object({
    id: z.uuid(),
    ref: z.string(),
    packingType: z.string(),
    date: z.iso.date(),
    pieces: z.number().int(),
    metres: z.number(),
    status: slipStatusSchema,
    cancelReason: z.string().optional(),
    source: z.enum(['app', 'tally']).optional(),
    tallyDnNumber: nullableText().optional(),
  })
  .meta({ id: 'OrderSlip' });
export const orderDocumentSchema = z
  .object({ id: z.uuid(), source: invoiceSourceSchema, ref: z.string(), slipId: nullableId(), slipRef: nullableText() })
  .meta({ id: 'OrderDocument' });
export const orderAdvanceSchema = z
  .object({ method: payMethodSchema, ref: z.string(), amount: z.number(), at: z.iso.datetime(), notes: z.string() })
  .meta({ id: 'OrderAdvance' });

// The Sales Order Tally holds for an approved order, and the fields it was (or will be) written with.
export const orderTallySchema = z
  .object({
    state: z.enum(['queued', 'in_tally', 'failed']),
    voucherNo: z.string(),
    orderNo: z.string(),
    invoiceNo: z.string().optional(),
    transporterName: z.string(),
    deliveryPlace: z.string(),
    lineAgentName: z.string().optional(),
    narration: z.string(),
    sentAt: nullableDateTime().optional(),
    message: z.string().optional(),
  })
  .meta({ id: 'OrderTally' });
export type OrderTally = z.infer<typeof orderTallySchema>;

// One detail for every reader; internal tags reach office roles only.
export const orderDetailSchema = z.object({
  id: z.uuid(),
  voucherNo: z.string().nullable().optional(),
  ref: z.string(),
  requestNo: z.string(),
  version: z.number().int(),
  status: orderStatusSchema,
  // When the request was submitted.
  placedAt: z.iso.datetime(),
  // The official order date: when the request was approved and the order came into being. Null until then.
  orderedAt: nullableDateTime(),
  placedBy: z.string(),
  partial: z.boolean(),
  payMode: payModeSchema,
  proforma: orderProformaSchema.nullable(),
  rejectReason: z.string(),
  holdReason: z.string(),
  lr: z.string(),
  cutLength: nullableNumber(),
  deliveryMode: deliveryModeSchema,
  deliveryDate: nullableDate(),
  expectedDelivery: nullableDate(),
  transport: z.string(),
  deliveryPlace: z.string(),
  remarks: z.string(),
  withdrawn: z.boolean(),
  // What Tally holds for this order: null until it is approved.
  tally: orderTallySchema.nullable(),
  tags: z.array(z.string()).optional(),
  // Fulfilment and money: slips, the documents raised from them, and the proforma advance.
  slips: z.array(orderSlipSchema),
  documents: z.array(orderDocumentSchema),
  fullyPacked: z.boolean().optional(),
  packingPct: z.number().int().min(0).max(100).optional(),
  canClose: z.boolean().optional(),
  proformaSlipId: nullableId(),
  proformaDue: z.number(),
  advance: orderAdvanceSchema.nullable(),
  // The party's GSTIN and phone as Tally held them at the approval that made this order; empty until it is approved.
  bookedGstNo: z.string(),
  bookedMobile: z.string(),
  // Why the request cannot be approved yet, so the office is told before it clicks. Empty once it can go through.
  approvalIssues: z.array(z.string()),
  customer: orderPartySchema,
  agent: orderAgentSchema.nullable(),
  lines: z.array(orderLineSchema),
  totals: totalsSchema,
  timeline: z.array(timelineStepSchema),
});
export type OrderDetail = z.infer<typeof orderDetailSchema>;

export const orderRowSchema = z.object({
  id: z.uuid(),
  ref: z.string(),
  requestNo: z.string(),
  // The row carries its version so a list action can send it: a screen showing an order someone else has since moved is refused.
  version: z.number().int(),
  placedAt: z.iso.datetime(),
  // The official order date, null while the request still waits for approval.
  orderedAt: nullableDateTime(),
  customerId: z.uuid(),
  business: z.string(),
  agentId: nullableId(),
  agentName: nullableText(),
  placedBy: z.string(),
  itemCount: z.number().int(),
  value: z.number(),
  status: orderStatusSchema,
  partial: z.boolean(),
  payMode: payModeSchema,
  scheduled: z.boolean(),
  tags: z.array(z.string()),
  orderedMetres: z.number().optional().default(0),
  packedMetres: z.number(),
  packingPct: z.number().int().min(0).max(100).optional(),
  fullyPacked: z.boolean().optional(),
  // The Sales Order Tally holds for the order, so the office can match its register against this list.
  tallyVoucher: z.string().nullable().optional(),
  rejectReason: z.string().nullish(),
});
export type OrderRow = z.infer<typeof orderRowSchema>;

export const orderPageSchema = pageOf(orderRowSchema);
export type OrderPage = z.infer<typeof orderPageSchema>;

// Order requests hold Pending Approval, and Rejected for the requests the office can put back; Orders hold everything past approval.
export const orderQuerySchema = pageQuerySchema.extend({
  stage: z.enum(['requests', 'orders', 'rejected']).default('orders'),
  q: z.string().trim().max(100).optional(),
  agentIds: idListSchema.optional(),
  customerId: z.uuid().optional(),
  status: orderStatusSchema.optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});
export type OrderQuery = z.infer<typeof orderQuerySchema>;

export const pendingSummarySchema = z.object({ count: z.number().int(), value: z.number() });
export type PendingSummary = z.infer<typeof pendingSummarySchema>;

export const myOrderSchema = z
  .object({
    id: z.uuid(),
    ref: z.string(),
    placedAt: z.iso.datetime(),
    orderedAt: nullableDateTime(),
    business: z.string(),
    itemCount: z.number().int(),
    value: z.number(),
    status: orderStatusSchema,
    orderedMetres: z.number().optional().default(0),
    packedMetres: z.number().optional().default(0),
    packingPct: z.number().int().min(0).max(100).optional(),
    fullyPacked: z.boolean().optional(),
  })
  .meta({ id: 'MyOrder' });
export type MyOrder = z.infer<typeof myOrderSchema>;

export const myOrderPageSchema = pageOf(myOrderSchema);
export type MyOrderPage = z.infer<typeof myOrderPageSchema>;

export const myOrderQuerySchema = pageQuerySchema.extend({
  status: orderStatusSchema.optional(),
  q: z.string().trim().max(100).optional(),
});
export type MyOrderQuery = z.infer<typeof myOrderQuerySchema>;

// A cart spanning several companies becomes one order per company: the first is the answer, the rest come in `also`.
export const placedOrderRefSchema = z
  .object({ id: z.uuid(), ref: z.string(), requestNo: z.string(), total: z.number() })
  .meta({ id: 'PlacedOrderRef' });

export const orderPlacedSchema = z.object({
  id: z.uuid(),
  ref: z.string(),
  requestNo: z.string(),
  business: z.string(),
  total: z.number(),
  also: z.array(placedOrderRefSchema),
});
export type OrderPlaced = z.infer<typeof orderPlacedSchema>;

export const orderProductSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    shortNo: z.string(),
    categoryId: z.uuid().nullish(),
    unit: unitSchema,
    price: z.number(),
    gstRate: z.number(),
  })
  .meta({ id: 'OrderProduct' });
export type OrderProduct = z.infer<typeof orderProductSchema>;

export const placeOptionsSchema = z.object({
  salespersons: z.array(z.object({ id: z.uuid(), name: z.string() })),
  customers: z.array(
    z.object({
      id: z.uuid(),
      business: z.string(),
      city: z.string(),
      address: z.string().nullish(),
      agentId: nullableId(),
      // The party's own Delivery Place and Transport Name from its Tally ledger, to start the order from.
      deliveryPlace: z.string().default(''),
      transportName: z.string().default(''),
      // What the party's last order used, which is what the office most often wants again. A Tally order edited there comes
      // back to the platform, so these follow the books too.
      lastDeliveryPlace: z.string().default(''),
      lastTransport: z.string().default(''),
    }),
  ),
  agents: z.array(agentOptionSchema),
  products: z.array(orderProductSchema),
  categories: z.array(z.object({ id: z.uuid(), name: z.string() })).default([]),
  transports: z.array(z.string()).default([]),
  offers: z.array(proformaOfferSchema),
});
export type PlaceOptions = z.infer<typeof placeOptionsSchema>;

const scheduledNeedsDate = (order: { deliveryMode: string; deliveryDate: string | null }) =>
  order.deliveryMode !== 'Scheduled Delivery' || Boolean(order.deliveryDate);

export const directLineInputSchema = z
  .object({
    productId: z.uuid(),
    color: z.string().trim().min(1).max(40).nullish(),
    size: z.string().trim().min(1).max(40).nullish(),
    gsm: z.number().int().positive().max(5000).nullish(),
    cut: z.number().gt(0, 'Enter the cut').max(10_000).nullish(),
    cutPiece: z.number().gt(0, 'Enter the cut piece').max(100_000).nullish(),
    qty: z.number().gt(0, 'Enter the quantity').max(1_000_000).nullish(),
    tan: z.number().gt(0).max(10_000).nullish(),
    cutLen: z.number().gt(0).max(10_000).nullish(),
  })
  .refine(
    (line) =>
      !(
        line.cut !== undefined &&
        line.cut !== null &&
        line.cutPiece !== undefined &&
        line.cutPiece !== null &&
        (line.tan === undefined || line.tan === null)
      ),
    {
      path: ['cut'],
      message: 'Send tan and cutPiece (cut length in metres); the legacy cut field is not supported.',
    },
  );
export type DirectLineInput = z.infer<typeof directLineInputSchema>;

// A salesperson raises the order for a party on the office portal; the lines travel with it, no cart.
export const directOrderInputSchema = z
  .object({
    salespersonId: z.uuid('Choose the salesperson'),
    customerId: z.uuid('Choose the party'),
    agentId: nullableId(),
    lines: z.array(directLineInputSchema).min(1, 'Add at least one quality').max(50),
    payMode: payModeSchema,
    deliveryMode: deliveryModeSchema,
    deliveryDate: nullableDate(),
    transport: z.string().trim().max(80),
    deliveryPlace: z.string().trim().max(200).optional().default(''),
    remarks: z.string().trim().max(500),
  })
  .refine(scheduledNeedsDate, { message: 'Choose the dispatch date', path: ['deliveryDate'] });
export type DirectOrderInput = z.infer<typeof directOrderInputSchema>;

// Commands carry the version the screen showed, so a stale screen can't act on a changed order.
export const orderVersionSchema = z.object({ version: z.number().int() });
export type OrderVersion = z.infer<typeof orderVersionSchema>;

export const orderReasonInputSchema = orderVersionSchema.extend({ reason: requiredText('A reason is required', 500) });
export type OrderReasonInput = z.infer<typeof orderReasonInputSchema>;

export const partialApprovalInputSchema = orderVersionSchema
  .extend({ lines: z.array(z.object({ ok: z.boolean(), reason: z.string().trim().max(300) })).min(1) })
  .superRefine((input, ctx) =>
    input.lines.forEach((line, i) => {
      if (!line.ok && !line.reason)
        ctx.addIssue({ code: 'custom', path: ['lines', i, 'reason'], message: 'A reason is required' });
    }),
  );
export type PartialApprovalInput = z.infer<typeof partialApprovalInputSchema>;

export const orderTagsInputSchema = orderVersionSchema.extend({
  tags: z
    .array(z.string().trim().min(1).max(40))
    .max(12)
    .refine((tags) => new Set(tags.map((t) => t.toLowerCase())).size === tags.length, 'Each tag can be added once'),
});
export type OrderTagsInput = z.infer<typeof orderTagsInputSchema>;

// Blank cut length means no cut instruction.
export const proformaInputSchema = orderVersionSchema.extend({ slipId: z.uuid() });
export type ProformaInput = z.infer<typeof proformaInputSchema>;

export const advanceInputSchema = orderVersionSchema.extend({
  method: payMethodSchema,
  ref: requiredText('Reference number is required', 80),
  amount: z.number().gt(0, 'Enter an amount above ₹0').max(1_000_000_000),
  notes: z.string().trim().max(300),
});
export type AdvanceInput = z.infer<typeof advanceInputSchema>;

export const dispatchInputSchema = orderVersionSchema.extend({ lr: requiredText('Enter the LR number', 40) });
export type DispatchInput = z.infer<typeof dispatchInputSchema>;

export const invoiceCopyInputSchema = orderVersionSchema.extend({ slipId: z.uuid() });
export type InvoiceCopyInput = z.infer<typeof invoiceCopyInputSchema>;

export const orderLinesInputSchema = orderVersionSchema.extend({
  lines: z
    .array(
      z.object({
        id: z.uuid().optional(),
        productId: z.uuid().optional(),
        qty: z.number().gt(0, 'Enter a quantity above 0').max(1_000_000),
        price: z.number().gt(0, 'Enter a rate above ₹0').max(10_000_000),
        tan: z.number().gt(0).max(10_000).nullish(),
        cutPiece: z.number().gt(0).max(100_000).nullish(),
        cutLen: z.number().gt(0).max(10_000).nullish(),
      }),
    )
    .min(1, 'Keep at least one quality'),
  cutLength: z.number().gt(0).max(100_000).nullable(),
  payMode: payModeSchema.optional(),
  // The order carries no tax unless the office types it; typed amounts are what reaches Tally.
  tax: z
    .object({
      cgst: z.number().min(0).max(10_000_000).default(0),
      sgst: z.number().min(0).max(10_000_000).default(0),
      igst: z.number().min(0).max(10_000_000).default(0),
    })
    .optional(),
});
export type OrderLinesInput = z.infer<typeof orderLinesInputSchema>;
