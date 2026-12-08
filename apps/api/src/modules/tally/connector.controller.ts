import { Body, Controller, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, type ConnectorContext, CurrentConnector } from '../../common/auth/decorators.js';
import { AppError } from '../../common/errors/app-error.js';
import { IdParam } from '../../common/http.js';
import {
  ConnectorAckInputDto,
  ConnectorBatchDto,
  ConnectorClaimInputDto,
  ConnectorDeliveryNotesInputDto,
  ConnectorErrorInputDto,
  ConnectorFinishInputDto,
  ConnectorHeartbeatDto,
  ConnectorHeartbeatInputDto,
  ConnectorInvoicesInputDto,
  ConnectorLedgersInputDto,
  ConnectorListsInputDto,
  ConnectorMasterCacheInputDto,
  ConnectorPickDto,
  ConnectorPickInputDto,
  ConnectorProgressInputDto,
  ConnectorPresentInputDto,
  ConnectorReceiptsInputDto,
  ConnectorReconciliationInputDto,
  ConnectorResultInputDto,
  ConnectorRunDto,
  ConnectorRunInputDto,
  ConnectorSalesOrdersInputDto,
  ConnectorStockCategoriesInputDto,
  ConnectorStockGroupsInputDto,
  ConnectorStockInputDto,
  ConnectorStockMastersInputDto,
} from './tally.dto.js';
import { TallyIngestService } from './tally-ingest.service.js';
import { TallyMastersService } from './tally-masters.service.js';
import { TallyPushService } from './tally-push.service.js';
import { TallyService } from './tally.service.js';

const CONNECTOR = { connector: true } as const;

// The Tally connector's side: it checks in, opens a run per company, writes the platform's waiting changes, posts what it read, and closes the run. Records are keyed by their Tally GUID, so a resend never duplicates.
@ApiTags('connector')
@Controller('connector/tally')
export class ConnectorController {
  constructor(
    private readonly tally: TallyService,
    private readonly ingest: TallyIngestService,
    private readonly masters: TallyMastersService,
    private readonly push: TallyPushService,
  ) {}

  private scopeOf(conn: ConnectorContext | undefined): string | undefined {
    if (!conn?.connectorId) {
      throw new AppError('unauthorized', 401, 'Connector credentials are missing.');
    }
    if (conn.companyId) return conn.companyId;
    if (conn.connectorId === 'legacy_connector') return undefined;
    throw new AppError('unauthorized', 401, 'Connector token must be scoped to a company.');
  }

  @Access(CONNECTOR)
  @Post('heartbeat')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorHeartbeatDto })
  connectorHeartbeat(@Body() body: ConnectorHeartbeatInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.tally.heartbeat(body, this.scopeOf(conn));
  }

  @Access(CONNECTOR)
  @Post('runs')
  @ZodResponse({ status: 201, type: ConnectorRunDto })
  startSyncRun(@Body() body: ConnectorRunInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.tally.startRun(body, this.scopeOf(conn));
  }

  @Access(CONNECTOR)
  @Put('runs/:id')
  @HttpCode(204)
  reportSyncProgress(
    @Param() { id }: IdParam,
    @Body() body: ConnectorProgressInputDto,
    @CurrentConnector() conn: ConnectorContext,
  ) {
    return this.tally.progress(id, body, this.scopeOf(conn));
  }

  @Access(CONNECTOR)
  @Post('runs/:id/finish')
  @HttpCode(204)
  finishSyncRun(
    @Param() { id }: IdParam,
    @Body() body: ConnectorFinishInputDto,
    @CurrentConnector() conn: ConnectorContext,
  ) {
    return this.tally.finishRun(id, body, this.scopeOf(conn));
  }

  @Access(CONNECTOR)
  @Post('invoices')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorBatchDto })
  async postTallyInvoices(@Body() body: ConnectorInvoicesInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.ingest.invoices(body.runId, await this.tally.ensureRun(body.runId, this.scopeOf(conn)), body.vouchers);
  }

  @Access(CONNECTOR)
  @Post('sales-orders')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorBatchDto })
  async postTallySalesOrders(@Body() body: ConnectorSalesOrdersInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.ingest.salesOrders(body.runId, await this.tally.ensureRun(body.runId, this.scopeOf(conn)), body.vouchers);
  }

  @Access(CONNECTOR)
  @Post('delivery-notes')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorBatchDto })
  async postTallyDeliveryNotes(@Body() body: ConnectorDeliveryNotesInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.ingest.deliveryNotes(body.runId, await this.tally.ensureRun(body.runId, this.scopeOf(conn)), body.vouchers);
  }

  @Access(CONNECTOR)
  @Post('receipts')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorBatchDto })
  async postTallyReceipts(@Body() body: ConnectorReceiptsInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.ingest.receipts(body.runId, await this.tally.ensureRun(body.runId, this.scopeOf(conn)), body.vouchers);
  }

  // What Tally still holds of a slice of its books, so the platform learns of invoices and receipts deleted there.
  @Access(CONNECTOR)
  @Post('present')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorBatchDto })
  async postTallyPresent(@Body() body: ConnectorPresentInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.ingest.present(body.runId, await this.tally.ensureRun(body.runId, this.scopeOf(conn)), body);
  }

  @Access(CONNECTOR)
  @Post('stock')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorBatchDto })
  async postTallyStock(@Body() body: ConnectorStockInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.ingest.stock(body.runId, await this.tally.ensureRun(body.runId, this.scopeOf(conn)), body.items);
  }

  @Access(CONNECTOR)
  @Post('ledgers')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorBatchDto })
  async postTallyLedgers(@Body() body: ConnectorLedgersInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.masters.ledgers(body.runId, await this.tally.ensureRun(body.runId, this.scopeOf(conn)), body.ledgers);
  }

  @Access(CONNECTOR)
  @Post('lists')
  @HttpCode(204)
  async postTallyLists(@Body() body: ConnectorListsInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.masters.lists(await this.tally.ensureRun(body.runId, this.scopeOf(conn)), body);
  }

  @Access(CONNECTOR)
  @Post('stock-groups')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorBatchDto })
  async postTallyStockGroups(@Body() body: ConnectorStockGroupsInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.masters.stockGroups(body.runId, await this.tally.ensureRun(body.runId, this.scopeOf(conn)), body.groups);
  }

  @Access(CONNECTOR)
  @Post('stock-categories')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorBatchDto })
  async postTallyStockCategories(
    @Body() body: ConnectorStockCategoriesInputDto,
    @CurrentConnector() conn: ConnectorContext,
  ) {
    return this.masters.stockCategories(body.runId, await this.tally.ensureRun(body.runId, this.scopeOf(conn)), body.categories);
  }

  @Access(CONNECTOR)
  @Post('stock-items')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorBatchDto })
  async postTallyStockItems(@Body() body: ConnectorStockMastersInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.masters.stockItems(body.runId, await this.tally.ensureRun(body.runId, this.scopeOf(conn)), body.items);
  }

  @Access(CONNECTOR)
  @Post('outbox/pick')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorPickDto })
  pickTallyChanges(@Body() body: ConnectorPickInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.push.pick(body.runId, body.limit, this.scopeOf(conn));
  }

  @Access(CONNECTOR)
  @Post('outbox/ack')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ConnectorBatchDto })
  ackTallyChanges(@Body() body: ConnectorAckInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.push.ack(body.runId, body.results, this.scopeOf(conn));
  }

  @Access(CONNECTOR)
  @Post('errors')
  @HttpCode(204)
  reportConnectorError(@Body() body: ConnectorErrorInputDto, @CurrentConnector() conn: ConnectorContext) {
    return this.tally.connectorError(body.runId, body.ref, body.message, this.scopeOf(conn));
  }

  @Access(CONNECTOR)
  @Post('v2-token')
  @HttpCode(200)
  issueAutoV2Token(@Body() body: { companyId?: string }, @CurrentConnector() conn: ConnectorContext) {
    if (this.scopeOf(conn)) {
      throw new AppError('forbidden', 403, 'Only the legacy connector key can mint auto V2 tokens.');
    }
    if (!body?.companyId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.companyId)) {
      throw new AppError('validation_failed', 400, 'Valid companyId is required.');
    }
    return this.tally.issueAutoV2Token(body.companyId);
  }

  // Scoped Outbox claim for Windows connector service: companyId and connectorId derived ONLY from token
  @Access(CONNECTOR)
  @Post('outbox/claim')
  @HttpCode(200)
  claimOutbox(@CurrentConnector() conn: ConnectorContext, @Body() body: ConnectorClaimInputDto) {
    if (!conn?.connectorId || !conn?.companyId) {
      throw new AppError('unauthorized', 401, 'Connector token must be scoped to a company.');
    }
    return this.push.claimOutbox(conn.connectorId, conn.companyId, body.batchSize);
  }

  // Scoped Outbox result with lease verification & idempotent updates
  @Access(CONNECTOR)
  @Post('outbox/result')
  @HttpCode(200)
  reportOutboxResult(@CurrentConnector() conn: ConnectorContext, @Body() body: ConnectorResultInputDto) {
    if (!conn?.connectorId || !conn?.companyId) {
      throw new AppError('unauthorized', 401, 'Connector token must be scoped to a company.');
    }
    return this.push.reportResult({ ...body, connectorId: conn.connectorId }, conn.connectorId, conn.companyId);
  }

  // Scoped Master Cache ingestion for offline lookup
  @Access(CONNECTOR)
  @Post('master-cache')
  @HttpCode(200)
  postMasterCache(@CurrentConnector() conn: ConnectorContext, @Body() body: ConnectorMasterCacheInputDto) {
    if (!conn?.connectorId || !conn?.companyId) {
      throw new AppError('unauthorized', 401, 'Connector token must be scoped to a company.');
    }
    return this.masters.postMasterCache(conn.companyId, body.items);
  }

  // Scoped Nightly Reconciliation run results
  @Access(CONNECTOR)
  @Post('reconciliation')
  @HttpCode(200)
  postReconciliation(@CurrentConnector() conn: ConnectorContext, @Body() body: ConnectorReconciliationInputDto) {
    if (!conn?.connectorId || !conn?.companyId) {
      throw new AppError('unauthorized', 401, 'Connector token must be scoped to a company.');
    }
    return this.tally.postReconciliation({ ...body, companyId: conn.companyId });
  }
}
