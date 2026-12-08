import {
  advanceInputSchema,
  directOrderInputSchema,
  dispatchInputSchema,
  invoiceCopyInputSchema,
  myOrderPageSchema,
  myOrderQuerySchema,
  orderDetailSchema,
  orderLinesInputSchema,
  orderPageSchema,
  orderPlacedSchema,
  orderQuerySchema,
  orderReasonInputSchema,
  orderTagsInputSchema,
  orderVersionSchema,
  partialApprovalInputSchema,
  pendingSummarySchema,
  placeOptionsSchema,
  proformaInputSchema,
} from '@cz/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { AppError } from '../../common/errors/app-error.js';

export class OrderDetailDto extends createZodDto(orderDetailSchema) {}
export class OrderPageDto extends createZodDto(orderPageSchema) {}
export class OrderQueryDto extends createZodDto(orderQuerySchema) {}
export class PendingSummaryDto extends createZodDto(pendingSummarySchema) {}
export class PlaceOptionsDto extends createZodDto(placeOptionsSchema) {}
export class DirectOrderInputDto extends createZodDto(directOrderInputSchema) {}

export const offlineOrderInputSchema = directOrderInputSchema.extend({
  id: z.uuid(),
  voucherNo: z.string().trim().min(1).max(50),
  deviceId: z.uuid(),
  deviceCreatedAt: z.iso.datetime(),
  deviceSentAt: z.iso.datetime(),
});
export class OfflineOrderInputDto extends createZodDto(offlineOrderInputSchema) {}
export type OfflineOrderInput = z.infer<typeof offlineOrderInputSchema>;
export class OrderPlacedDto extends createZodDto(orderPlacedSchema) {}
export class OrderVersionDto extends createZodDto(orderVersionSchema) {}
export class OrderReasonInputDto extends createZodDto(orderReasonInputSchema) {}
export class PartialApprovalInputDto extends createZodDto(partialApprovalInputSchema) {}
export class OrderTagsInputDto extends createZodDto(orderTagsInputSchema) {}
export class OrderLinesInputDto extends createZodDto(orderLinesInputSchema) {}
export class ProformaInputDto extends createZodDto(proformaInputSchema) {}
export class AdvanceInputDto extends createZodDto(advanceInputSchema) {}
export class InvoiceCopyInputDto extends createZodDto(invoiceCopyInputSchema) {}
export class DispatchInputDto extends createZodDto(dispatchInputSchema) {}
export class MyOrderPageDto extends createZodDto(myOrderPageSchema) {}
export class MyOrderQueryDto extends createZodDto(myOrderQuerySchema) {}

// Retries of a placement send the same key; the API answers with the order it already made.
export function idempotencyKey(header: string | undefined) {
  const parsed = z.string().trim().min(8).max(100).optional().safeParse(header);
  if (!parsed.success) throw new AppError('validation_failed', 400, 'The Idempotency-Key header must be 8 to 100 characters.');
  return parsed.data;
}
