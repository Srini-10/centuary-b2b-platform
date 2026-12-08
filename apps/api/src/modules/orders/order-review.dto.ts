import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const reviewRetrySchema = z.object({
  reason: z.string().min(1, 'Reason is required for audit trail'),
});

export const reviewRedateSchema = z.object({
  newDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  reason: z.string().min(1, 'Reason is required for audit trail'),
});

export const reviewResolveSchema = z.object({
  action: z.enum(['entered_manually', 'abandon']),
  reason: z.string().min(1, 'Reason is required for audit trail'),
});

export class ReviewRetryDto extends createZodDto(reviewRetrySchema) {}
export class ReviewRedateDto extends createZodDto(reviewRedateSchema) {}
export class ReviewResolveDto extends createZodDto(reviewResolveSchema) {}
