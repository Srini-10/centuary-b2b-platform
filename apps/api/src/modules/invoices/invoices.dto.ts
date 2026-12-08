import {
  agentOutstandingSchema,
  invoiceDetailSchema,
  invoiceEditInputSchema,
  invoiceHeadInputSchema,
  invoicePageSchema,
  invoiceQuerySchema,
  invoiceVersionSchema,
  myInvoiceDetailSchema,
  myInvoicesSchema,
  paymentInputSchema,
  paymentsOverviewSchema,
  paymentsQuerySchema,
  proformaDetailQuerySchema,
  proformaDetailSchema,
  proformaPageSchema,
  proformaQuerySchema,
} from '@cz/contracts';
import { createZodDto } from 'nestjs-zod';

export class InvoicePageDto extends createZodDto(invoicePageSchema) {}
export class InvoiceQueryDto extends createZodDto(invoiceQuerySchema) {}
export class InvoiceDetailDto extends createZodDto(invoiceDetailSchema) {}
export class InvoiceHeadInputDto extends createZodDto(invoiceHeadInputSchema) {}
export class InvoiceEditInputDto extends createZodDto(invoiceEditInputSchema) {}
export class InvoiceVersionDto extends createZodDto(invoiceVersionSchema) {}
export class PaymentInputDto extends createZodDto(paymentInputSchema) {}
export class PaymentsOverviewDto extends createZodDto(paymentsOverviewSchema) {}
export class PaymentsQueryDto extends createZodDto(paymentsQuerySchema) {}
export class ProformaPageDto extends createZodDto(proformaPageSchema) {}
export class ProformaQueryDto extends createZodDto(proformaQuerySchema) {}
export class ProformaDetailQueryDto extends createZodDto(proformaDetailQuerySchema) {}
export class ProformaDetailDto extends createZodDto(proformaDetailSchema) {}
export class MyInvoicesDto extends createZodDto(myInvoicesSchema) {}
export class MyInvoiceDetailDto extends createZodDto(myInvoiceDetailSchema) {}
export class AgentOutstandingDto extends createZodDto(agentOutstandingSchema) {}
