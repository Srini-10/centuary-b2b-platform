import { OFFER_TYPES } from '@cz/domain';
import { z } from 'zod';
import { requiredText } from './common.js';
import { reminderSchema } from './invoices.js';

export const offerTypeSchema = z.enum(OFFER_TYPES).meta({ id: 'OfferType' });
export const appliedOfferSchema = z
  .object({ id: z.string().optional(), label: z.string(), pct: z.number(), type: offerTypeSchema })
  .meta({ id: 'AppliedOffer' });

export const proformaOfferSchema = z
  .object({
    id: z.uuid(),
    label: z.string(),
    minAmount: z.number(),
    pct: z.number(),
    type: offerTypeSchema.default('proforma'),
  })
  .meta({ id: 'ProformaOffer' });
export type ProformaOfferView = z.infer<typeof proformaOfferSchema>;

export const offerSchema = proformaOfferSchema.extend({ active: z.boolean(), note: z.string() });
export type Offer = z.infer<typeof offerSchema>;

export const offerInputSchema = z.object({
  label: requiredText('Offer name is required', 80),
  type: offerTypeSchema.default('proforma'),
  minAmount: z.number().min(0, 'Enter a minimum of ₹0 or more').max(1_000_000_000),
  pct: z.number().gt(0, 'Enter a discount above 0%').max(50, 'Enter a discount up to 50%'),
  note: z.string().trim().max(200),
  active: z.boolean(),
});
export type OfferInput = z.infer<typeof offerInputSchema>;

export const reminderSettingsInputSchema = z.object({
  remindersOn: z.boolean(),
  reminderDays: z.number().int('Enter whole days').min(1, 'Enter at least 1 day').max(365, 'Enter up to 365 days'),
});
export type ReminderSettingsInput = z.infer<typeof reminderSettingsInputSchema>;

// The settings plus a live preview of how the countdown reads on a few open invoices.
export const reminderSettingsSchema = reminderSettingsInputSchema.extend({
  preview: z.array(z.object({ id: z.uuid(), number: z.string(), business: z.string(), reminder: reminderSchema.nullable() })),
});
export type ReminderSettings = z.infer<typeof reminderSettingsSchema>;
