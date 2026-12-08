import { packingSummarySchema, slipCreateSchema, slipDraftQuerySchema, slipDraftSchema, slipPageSchema, slipQuerySchema, slipSchema, slipUpdateSchema } from '@cz/contracts';
import { createZodDto } from 'nestjs-zod';

export class SlipDto extends createZodDto(slipSchema) {}
export class SlipDraftDto extends createZodDto(slipDraftSchema) {}
export class SlipDraftQueryDto extends createZodDto(slipDraftQuerySchema) {}
export class SlipPageDto extends createZodDto(slipPageSchema) {}
export class SlipQueryDto extends createZodDto(slipQuerySchema) {}
export class SlipCreateDto extends createZodDto(slipCreateSchema) {}
export class SlipUpdateDto extends createZodDto(slipUpdateSchema) {}
export class PackingSummaryDto extends createZodDto(packingSummarySchema) {}
