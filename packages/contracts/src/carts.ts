import { z } from 'zod';
import { unitSchema } from './catalog.js';
import { deliveryModeSchema, nullableDateText, nullableId, nullableNumber, nullableText, payModeSchema } from './common.js';
import { proformaOfferSchema } from './offers.js';

const amount = (message: string) => z.number().gt(0, message).max(1_000_000);
const optionalAmount = z.number().gt(0).max(1_000_000).nullable().meta({ type: 'number', nullable: true });

export const cartLineSchema = z
  .object({
    id: z.uuid(),
    productId: z.uuid(),
    name: z.string(),
    shortNo: z.string(),
    unit: unitSchema,
    price: z.number(),
    gstRate: z.number(),
    imageUrl: nullableText(),
    color: nullableText(),
    size: nullableText(),
    gsm: z.number().int().nullable(),
    qty: z.number(),
    tan: nullableNumber(),
    cutPiece: nullableNumber(),
    cutLen: nullableNumber(),
  })
  .meta({ id: 'CartLine' });
export type CartLine = z.infer<typeof cartLineSchema>;

// The agent picks the customer here; a customer's own cart leaves it null.
export const checkoutSchema = z
  .object({
    customerId: nullableId(),
    payMode: payModeSchema,
    deliveryMode: deliveryModeSchema,
    deliveryDate: nullableDateText(),
    transport: z.string(),
    // Where Tally delivers; blank means the party's own address.
    deliveryPlace: z.string(),
    remarks: z.string(),
  })
  .meta({ id: 'Checkout' });
export type Checkout = z.infer<typeof checkoutSchema>;

export const checkoutInputSchema = checkoutSchema.extend({
  transport: z.string().trim().max(80),
  deliveryPlace: z.string().trim().max(200).optional().default(''),
  remarks: z.string().trim().max(500),
});
export type CheckoutInput = z.infer<typeof checkoutInputSchema>;

// A customer editing a withdrawn order sees its number kept on the cart.
export const cartEditingSchema = z.object({ id: z.uuid(), ref: z.string() }).meta({ id: 'CartEditing' });

export const cartSchema = z.object({
  lines: z.array(cartLineSchema),
  checkout: checkoutSchema,
  offers: z.array(proformaOfferSchema),
  editing: cartEditingSchema.nullable(),
});
export type Cart = z.infer<typeof cartSchema>;

const quantity = {
  qty: amount('Enter a quantity above 0'),
  tan: optionalAmount,
  cutPiece: optionalAmount,
  cutLen: optionalAmount,
};
const tanWithPiece = (line: { tan: number | null; cutPiece: number | null }) => (line.tan === null) === (line.cutPiece === null);

export const cartLineInputSchema = z
  .object({
    productId: z.uuid(),
    // Orders no longer ask for colour, size or GSM; older clients may still send them.
    color: z.string().trim().min(1).max(40).nullish(),
    size: z.string().trim().min(1).max(40).nullish(),
    gsm: z.number().int().positive().max(5000).nullish(),
    ...quantity,
  })
  .refine(tanWithPiece, { message: 'Enter both tan and cut piece', path: ['cutPiece'] });
export type CartLineInput = z.infer<typeof cartLineInputSchema>;

export const cartLineQuantitySchema = z.object(quantity).refine(tanWithPiece, { message: 'Enter both tan and cut piece', path: ['cutPiece'] });
export type CartLineQuantity = z.infer<typeof cartLineQuantitySchema>;

// The stepper sets a plain quantity; 0 removes the line.
export const cartLineStepSchema = z.object({ qty: z.number().min(0).max(1_000_000) });
export type CartLineStep = z.infer<typeof cartLineStepSchema>;
