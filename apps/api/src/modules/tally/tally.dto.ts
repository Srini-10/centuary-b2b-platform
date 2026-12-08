import {
  connectorAckInputSchema,
  connectorBatchSchema,
  connectorDeliveryNotesInputSchema,
  connectorErrorInputSchema,
  connectorFinishInputSchema,
  connectorHeartbeatInputSchema,
  connectorHeartbeatSchema,
  connectorInvoicesInputSchema,
  connectorLedgersInputSchema,
  connectorListsInputSchema,
  connectorPickInputSchema,
  connectorPickSchema,
  connectorProgressInputSchema,
  connectorPresentInputSchema,
  connectorReceiptsInputSchema,
  connectorRunInputSchema,
  connectorRunSchema,
  connectorSalesOrdersInputSchema,
  connectorStockCategoriesInputSchema,
  connectorStockGroupsInputSchema,
  connectorStockInputSchema,
  connectorStockMastersInputSchema,
  manualInvoiceInputSchema,
  pdfUploadSchema,
  tallyCommandSchema,
  tallyKeySchema,
  tallyPartyListSchema,
  tallyResolveInputSchema,
  confirmBrakeInputSchema,
  tallySettingsInputSchema,
  tallySyncSchema,
  tallyViewSchema,
  updateTallyKeyInputSchema,
} from '@cz/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class TallyViewDto extends createZodDto(tallyViewSchema) {}
export class TallySettingsInputDto extends createZodDto(tallySettingsInputSchema) {}
export class TallyKeyDto extends createZodDto(tallyKeySchema) {}
export class UpdateTallyKeyInputDto extends createZodDto(updateTallyKeyInputSchema) {}
export class TallySyncDto extends createZodDto(tallySyncSchema) {}
export class TallyCommandDto extends createZodDto(tallyCommandSchema) {}
export class TallyResolveInputDto extends createZodDto(tallyResolveInputSchema) {}
export class ConfirmBrakeInputDto extends createZodDto(confirmBrakeInputSchema) {}
export class ManualInvoiceInputDto extends createZodDto(manualInvoiceInputSchema) {}
export class PdfUploadDto extends createZodDto(pdfUploadSchema) {}
export class ConnectorHeartbeatInputDto extends createZodDto(connectorHeartbeatInputSchema) {}
export class ConnectorHeartbeatDto extends createZodDto(connectorHeartbeatSchema) {}
export class ConnectorRunInputDto extends createZodDto(connectorRunInputSchema) {}
export class ConnectorRunDto extends createZodDto(connectorRunSchema) {}
export class ConnectorProgressInputDto extends createZodDto(connectorProgressInputSchema) {}
export class ConnectorFinishInputDto extends createZodDto(connectorFinishInputSchema) {}
export class ConnectorInvoicesInputDto extends createZodDto(connectorInvoicesInputSchema) {}
export class ConnectorReceiptsInputDto extends createZodDto(connectorReceiptsInputSchema) {}
export class ConnectorPresentInputDto extends createZodDto(connectorPresentInputSchema) {}
export class ConnectorSalesOrdersInputDto extends createZodDto(connectorSalesOrdersInputSchema) {}
export class ConnectorStockInputDto extends createZodDto(connectorStockInputSchema) {}
export class ConnectorListsInputDto extends createZodDto(connectorListsInputSchema) {}
export class ConnectorLedgersInputDto extends createZodDto(connectorLedgersInputSchema) {}
export class ConnectorStockGroupsInputDto extends createZodDto(connectorStockGroupsInputSchema) {}
export class ConnectorStockCategoriesInputDto extends createZodDto(connectorStockCategoriesInputSchema) {}
export class ConnectorStockMastersInputDto extends createZodDto(connectorStockMastersInputSchema) {}
export class TallyPartyListDto extends createZodDto(tallyPartyListSchema) {}
export class TallyPartyQueryDto extends createZodDto(z.object({ companyId: z.uuid().optional() })) {}
export class ConnectorErrorInputDto extends createZodDto(connectorErrorInputSchema) {}
export class ConnectorBatchDto extends createZodDto(connectorBatchSchema) {}
export class ConnectorPickInputDto extends createZodDto(connectorPickInputSchema) {}
export class ConnectorPickDto extends createZodDto(connectorPickSchema) {}
export class ConnectorAckInputDto extends createZodDto(connectorAckInputSchema) {}
export class ConnectorDeliveryNotesInputDto extends createZodDto(connectorDeliveryNotesInputSchema) {}

// Scoped offline connector endpoint DTOs
export class ConnectorClaimInputDto extends createZodDto(
  z.object({
    batchSize: z.number().int().positive().optional().default(20),
  }),
) {}

export class ConnectorResultInputDto extends createZodDto(
  z.object({
    outboxId: z.uuid(),
    status: z.enum(['synced', 'needs_review', 'failed', 'not_ready']),
    tallyAlterid: z.number().int().optional(),
    tallyGuid: z.string().trim().min(1).max(120).optional(),
    tallyVoucherNo: z.string().trim().min(1).max(120).optional(),
    numberingWarning: z.string().trim().max(500).optional(),
    errorCode: z.enum(['LOCKED_PERIOD', 'LEDGER_MISSING', 'ITEM_MISSING', 'DUPLICATE_NUMBER', 'UNKNOWN']).optional(),
    errorMessage: z.string().optional(),
  }),
) {}

export class ConnectorMasterCacheInputDto extends createZodDto(
  z.object({
    items: z.array(
      z.object({
        kind: z.enum(['ledger', 'item', 'unit', 'tax']),
        tallyGuid: z.string().min(1),
        name: z.string().min(1),
        details: z.record(z.string(), z.unknown()).optional(),
        tallyAlterid: z.number().int().optional(),
      }),
    ),
  }),
) {}

export class ConnectorReconciliationInputDto extends createZodDto(
  z.object({
    voucherType: z.string().optional().default('App Sales Order'),
    appCount: z.number().int().nonnegative(),
    tallyCount: z.number().int().nonnegative(),
    appTotalAmount: z.number(),
    tallyTotalAmount: z.number(),
    maxTallyAlterid: z.number().int().nonnegative(),
    discrepancies: z.array(z.unknown()).optional(),
    status: z.enum(['matched', 'discrepancy_detected']),
  }),
) {}

export class RegisterConnectorDto extends createZodDto(
  z.object({
    companyId: z.uuid(),
    connectorId: z.string().min(1),
    name: z.string().min(1),
  }),
) {}

export class IssueConnectorTokenDto extends createZodDto(
  z.object({
    companyId: z.uuid(),
  }),
) {}

export class RevokeConnectorDto extends createZodDto(
  z.object({
    companyId: z.uuid(),
  }),
) {}
