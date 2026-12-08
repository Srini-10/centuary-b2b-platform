import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { resolveDataDir } from './config.ts';
import type {
  ConnectorBatch,
  ConnectorPick,
  ConnectorFinishInput,
  ConnectorHeartbeat,
  ConnectorHeartbeatInput,
  ConnectorListsInput,
  ConnectorPresentInput,
  ConnectorProgressInput,
  ConnectorRun,
  ConnectorRunInput,
  TallyDeliveryNoteVoucher,
  TallyInvoiceVoucher,
  TallyLedger,
  TallyOutboxResult,
  TallyReceiptVoucher,
  TallySalesOrderVoucher,
  TallyStockCategory,
  TallyStockGroup,
  TallyStockItem,
  TallyStockMaster,
} from '@cz/contracts';

// Node reports any failed connection as "fetch failed"; the reason the Tally team can act on sits in its cause.
function unreachable(failure: unknown) {
  const cause = (failure as { cause?: { code?: string; message?: string } }).cause;
  const code = cause?.code ?? (failure as Error).name;
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return 'the address was not found; check the platform address and the internet connection';
  if (code === 'ECONNREFUSED') return 'the connection was refused';
  if (code === 'TimeoutError' || code === 'ETIMEDOUT' || code === 'UND_ERR_CONNECT_TIMEOUT') return 'no answer in time; a firewall or proxy may be blocking outgoing HTTPS';
  if (/CERT|SSL|TLS|SELF_SIGNED/i.test(code)) return `the platform's security certificate was not accepted (${code}); an antivirus or proxy that inspects HTTPS may be in the way`;
  return cause?.message ?? (failure as Error).message;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(
    status: number,
    message: string,
  ) {
    super(message);
    this.status = status;
  }
}

export interface OutboxResultPayload {
  outboxId: string;
  status: 'synced' | 'needs_review' | 'failed' | 'not_ready';
  tallyAlterid?: number;
  tallyGuid?: string;
  tallyVoucherNo?: string;
  numberingWarning?: string;
  errorCode?: string;
  errorMessage?: string;
}

interface PendingResultEntry {
  result: OutboxResultPayload;
  createdAt: number;
}

// The platform's connector routes, signed with the key issued on its Tally screen.
export class ApiClient {
  private readonly base: string;
  private readonly key: string;
  private readonly agent: string;
  private retryBudgetMs: number;
  private readonly storagePath?: string;
  private pendingResults: PendingResultEntry[] = [];

  constructor(
    base: string,
    key: string,
    agent: string,
    retryBudgetMs = 60_000,
    storagePath?: string,
  ) {
    this.base = base;
    this.key = key;
    this.agent = agent;
    this.retryBudgetMs = retryBudgetMs;
    this.storagePath = storagePath ?? join(resolveDataDir(), 'pending-results.json');
    this.loadPendingResults();
  }

  private renameCorruptPendingFile(reason: string) {
    console.warn(`[ApiClient] Pending results file at ${this.storagePath} ${reason}. Renaming to .corrupt and starting clean.`);
    try {
      renameSync(this.storagePath, `${this.storagePath}.corrupt`);
    } catch {
      // ignore rename failure
    }
  }

  private loadPendingResults() {
    if (!this.storagePath) return;
    try {
      if (!existsSync(this.storagePath)) return;
      const trimmed = readFileSync(this.storagePath, 'utf8').trim();
      if (!trimmed) {
        this.renameCorruptPendingFile('is empty');
        return;
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(trimmed);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.renameCorruptPendingFile(`is invalid/truncated (${msg})`);
        return;
      }
      if (!Array.isArray(parsed)) {
        this.renameCorruptPendingFile('does not contain a JSON array');
        return;
      }

        const now = Date.now();
        const FIVE_MINUTES_MS = 5 * 60 * 1000;
        this.pendingResults = parsed.filter(
          (p: unknown): p is PendingResultEntry =>
            Boolean(p && typeof p === 'object' && 'result' in p && 'createdAt' in p && typeof (p as PendingResultEntry).createdAt === 'number' && now - (p as PendingResultEntry).createdAt <= FIVE_MINUTES_MS),
        );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[ApiClient] Unexpected error reading pending results from ${this.storagePath} (${msg}). Renaming to .corrupt and starting clean.`);
      try {
        renameSync(this.storagePath, `${this.storagePath}.corrupt`);
      } catch {
        // ignore
      }
    }
  }

  private savePendingResults() {
    if (!this.storagePath) return;
    try {
      if (this.pendingResults.length === 0) {
        if (existsSync(this.storagePath)) {
          unlinkSync(this.storagePath);
        }
      } else {
        const dir = dirname(this.storagePath);
        if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
        // Write atomically via temporary file and rename
        const tempPath = `${this.storagePath}.tmp.${process.pid}.${Date.now()}`;
        writeFileSync(tempPath, `${JSON.stringify(this.pendingResults, null, 2)}\n`, 'utf8');
        renameSync(tempPath, this.storagePath);
      }
    } catch {
      // Ignore write failure
    }
  }

  setRetryBudgetMs(budgetMs: number) {
    this.retryBudgetMs = budgetMs;
  }

  getPendingResultsCount(): number {
    return this.pendingResults.length;
  }

  heartbeat(input: ConnectorHeartbeatInput) {
    return this.call<ConnectorHeartbeat>('POST', '/v1/connector/tally/heartbeat', input);
  }

  startRun(input: ConnectorRunInput) {
    return this.call<ConnectorRun>('POST', '/v1/connector/tally/runs', input);
  }

  progress(runId: string, input: ConnectorProgressInput) {
    return this.call<void>('PUT', `/v1/connector/tally/runs/${runId}`, input);
  }

  finish(runId: string, input: ConnectorFinishInput) {
    return this.call<void>('POST', `/v1/connector/tally/runs/${runId}/finish`, input);
  }

  // The names of the sales and bank ledgers, for the platform's dropdowns.
  lists(input: ConnectorListsInput) {
    return this.call<void>('POST', '/v1/connector/tally/lists', input);
  }

  invoices(runId: string, vouchers: TallyInvoiceVoucher[]) {
    return this.call<ConnectorBatch>('POST', '/v1/connector/tally/invoices', { runId, vouchers });
  }

  salesOrders(runId: string, vouchers: TallySalesOrderVoucher[]) {
    return this.call<ConnectorBatch>('POST', '/v1/connector/tally/sales-orders', { runId, vouchers });
  }

  deliveryNotes(runId: string, vouchers: TallyDeliveryNoteVoucher[]) {
    return this.call<ConnectorBatch>('POST', '/v1/connector/tally/delivery-notes', { runId, vouchers });
  }

  receipts(runId: string, vouchers: TallyReceiptVoucher[]) {
    return this.call<ConnectorBatch>('POST', '/v1/connector/tally/receipts', { runId, vouchers });
  }

  present(input: ConnectorPresentInput) {
    return this.call<ConnectorBatch>('POST', '/v1/connector/tally/present', input);
  }

  stock(runId: string, items: TallyStockItem[]) {
    return this.call<ConnectorBatch>('POST', '/v1/connector/tally/stock', { runId, items });
  }

  ledgers(runId: string, ledgers: TallyLedger[]) {
    return this.call<ConnectorBatch>('POST', '/v1/connector/tally/ledgers', { runId, ledgers });
  }

  stockGroups(runId: string, groups: TallyStockGroup[]) {
    return this.call<ConnectorBatch>('POST', '/v1/connector/tally/stock-groups', { runId, groups });
  }

  stockCategories(runId: string, categories: TallyStockCategory[]) {
    return this.call<ConnectorBatch>('POST', '/v1/connector/tally/stock-categories', { runId, categories });
  }

  stockItems(runId: string, items: TallyStockMaster[]) {
    return this.call<ConnectorBatch>('POST', '/v1/connector/tally/stock-items', { runId, items });
  }

  // The platform's waiting changes for the run's company, and what became of each one.
  pick(runId: string, limit: number) {
    return this.call<ConnectorPick>('POST', '/v1/connector/tally/outbox/pick', { runId, limit });
  }

  ack(runId: string, results: TallyOutboxResult[]) {
    return this.call<ConnectorBatch>('POST', '/v1/connector/tally/outbox/ack', { runId, results });
  }

  error(runId: string | null, ref: string, message: string) {
    return this.call<void>('POST', '/v1/connector/tally/errors', { runId, ref: ref.slice(0, 80), message: message.slice(0, 500) });
  }

  issueV2Token(companyId: string) {
    return this.call<{ token: string; expiresAt: string }>('POST', '/v1/connector/tally/v2-token', { companyId });
  }

  private removePendingResult(outboxId: string) {
    const idx = this.pendingResults.findIndex((p) => p.result.outboxId === outboxId);
    if (idx >= 0) {
      this.pendingResults.splice(idx, 1);
      this.savePendingResults();
    }
  }

  claimOutbox(batchSize = 20) {
    return this.call<{
      items: {
        outboxId: string;
        orderId: string;
        eventSeq: number;
        eventType: string;
        tallyGuid: string;
        voucherNo: string;
        payload: unknown;
        retryCount: number;
        attempts: number;
      }[];
    }>('POST', '/v1/connector/tally/outbox/claim', { batchSize });
  }

  private queuePendingResult(result: OutboxResultPayload) {
    const existingIdx = this.pendingResults.findIndex((p) => p.result.outboxId === result.outboxId);
    const existingEntry = this.pendingResults[existingIdx];
    if (existingEntry) {
      this.pendingResults[existingIdx] = {
        result,
        createdAt: existingEntry.createdAt,
      };
    } else {
      this.pendingResults.push({ result, createdAt: Date.now() });
    }
    this.savePendingResults();
  }

  private computeRetryDelay(currentBaseDelay: number): { delay: number; nextBaseDelay: number } {
    const jitter = 0.8 + randomInt(0, 400) / 1000;
    return {
      delay: Math.round(currentBaseDelay * jitter),
      nextBaseDelay: Math.min(currentBaseDelay * 2, 8000),
    };
  }

  private async sendOutboxResultAttempt(
    result: OutboxResultPayload,
    attempt: number,
    currentBaseDelay: number,
    startTime: number,
    logger?: { info?: (msg: string) => void; warn?: (msg: string) => void; error?: (msg: string, err?: unknown) => void },
  ): Promise<{ status: string; retryCount: number; alreadySettled?: boolean }> {
    try {
      const response = await this.call<{ status: string; retryCount: number; alreadySettled?: boolean }>(
        'POST',
        '/v1/connector/tally/outbox/result',
        result,
      );
      this.removePendingResult(result.outboxId);
      return response;
    } catch (err: unknown) {
      const isTransient = !(err instanceof ApiError) || err.status === 429 || (err.status >= 500 && err.status <= 599);
      if ((err instanceof ApiError && err.status === 409) || !isTransient) {
        this.removePendingResult(result.outboxId);
        throw err;
      }

      const nextAttempt = attempt + 1;
      const { delay, nextBaseDelay } = this.computeRetryDelay(currentBaseDelay);
      const elapsed = Date.now() - startTime;
      const errMsg = err instanceof Error ? err.message : String(err);

      if (elapsed + delay > this.retryBudgetMs) {
        this.queuePendingResult(result);
        const warnMsg = `[ApiClient] Result report failed for outbox ${result.outboxId} (attempt ${nextAttempt}: ${errMsg}). Retry budget (${this.retryBudgetMs}ms) exhausted (elapsed ${elapsed}ms). Queued for next cycle.`;
        logger?.warn ? logger.warn(warnMsg) : console.warn(warnMsg);
        throw err;
      }

      const logMsg = `[ApiClient] Transient error reporting result for outbox ${result.outboxId} (attempt ${nextAttempt}: ${errMsg}). Retrying in ${delay}ms...`;
      logger?.warn ? logger.warn(logMsg) : console.warn(logMsg);

      await new Promise((resolve) => setTimeout(resolve, delay));
      return this.sendOutboxResultAttempt(result, nextAttempt, nextBaseDelay, startTime, logger);
    }
  }

  async reportOutboxResult(
    result: OutboxResultPayload,
    logger?: { info?: (msg: string) => void; warn?: (msg: string) => void; error?: (msg: string, err?: unknown) => void },
  ): Promise<{ status: string; retryCount: number; alreadySettled?: boolean }> {
    return this.sendOutboxResultAttempt(result, 0, 500, Date.now(), logger);
  }

  async flushPendingResults(logger?: {
    info?: (msg: string) => void;
    warn?: (msg: string) => void;
    error?: (msg: string, err?: unknown) => void;
  }): Promise<void> {
    if (this.pendingResults.length === 0) return;

    const now = Date.now();
    const FIVE_MINUTES_MS = 5 * 60 * 1000;

    // Remove entries older than 5 minutes
    const initialCount = this.pendingResults.length;
    this.pendingResults = this.pendingResults.filter((entry) => {
      if (now - entry.createdAt > FIVE_MINUTES_MS) {
        logger?.warn?.(`[ApiClient] Pruning stale unreported result for outbox ${entry.result.outboxId} (>5m old)`);
        return false;
      }
      return true;
    });
    if (this.pendingResults.length !== initialCount) {
      this.savePendingResults();
    }

    if (this.pendingResults.length === 0) return;

    logger?.info?.(`[ApiClient] Flushing ${this.pendingResults.length} pending unreported outbox result(s)...`);

    const entriesToFlush = [...this.pendingResults];
    await entriesToFlush.reduce(
      (chain, entry) =>
        chain.then(async () => {
          try {
            await this.reportOutboxResult(entry.result, logger);
            logger?.info?.(`[ApiClient] Successfully flushed pending result for outbox ${entry.result.outboxId} (status=${entry.result.status})`);
          } catch (err: unknown) {
            if (err instanceof ApiError && err.status === 409) {
              logger?.warn?.(`[ApiClient] Outbox lease lost (409) for pending result ${entry.result.outboxId}. Dropped.`);
            } else {
              const msg = err instanceof Error ? err.message : String(err);
              logger?.warn?.(`[ApiClient] Could not flush pending result for ${entry.result.outboxId}: ${msg}`);
            }
          }
        }),
      Promise.resolve(),
    );
  }

  postMasterCache(input: {
    items: {
      kind: 'ledger' | 'item' | 'unit' | 'tax';
      tallyGuid: string;
      name: string;
      details?: Record<string, unknown>;
      tallyAlterid?: number;
    }[];
  }) {
    return this.call<{ processed: number; lastAlterid?: number }>(
      'POST',
      '/v1/connector/tally/master-cache',
      input,
    );
  }

  postReconciliation(input: {
    voucherType?: string;
    appCount: number;
    tallyCount: number;
    appTotalAmount: number;
    tallyTotalAmount: number;
    maxTallyAlterid: number;
    discrepancies?: unknown[];
    status: 'matched' | 'discrepancy_detected';
  }) {
    return this.call<{ id: string; status: string }>(
      'POST',
      '/v1/connector/tally/reconciliation',
      input,
    );
  }

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await fetch(`${this.base}${path}`, {
      method,
      headers: { authorization: `Bearer ${this.key}`, 'content-type': 'application/json', 'user-agent': this.agent },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(60_000),
    }).catch((error_: unknown) => {
      throw new Error(unreachable(error_));
    });
    if (!response.ok) {
      const problem = (await response.json().catch(() => null)) as { detail?: string; title?: string } | null;
      if (response.status === 401) {
        throw new ApiError(
          401,
          `Authentication failed (401 Unauthorized): The connector token is invalid or expired. Please request a new connector token from CPM Admin. (${problem?.detail ?? problem?.title ?? ''})`.trim(),
        );
      }
      throw new ApiError(response.status, problem?.detail ?? problem?.title ?? `The platform answered ${response.status}`);
    }
    return (response.status === 204 ? undefined : await response.json()) as T;
  }
}
