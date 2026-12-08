import { activeInputSchema, offerInputSchema, offerSchema, reminderSettingsInputSchema, reminderSettingsSchema } from '@cz/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class OfferDto extends createZodDto(offerSchema) {}
export class OfferListDto extends createZodDto(z.object({ items: z.array(offerSchema) })) {}
export class OfferInputDto extends createZodDto(offerInputSchema) {}
export class OfferActiveDto extends createZodDto(activeInputSchema) {}
export class ReminderSettingsDto extends createZodDto(reminderSettingsSchema) {}
export class ReminderSettingsInputDto extends createZodDto(reminderSettingsInputSchema) {}
