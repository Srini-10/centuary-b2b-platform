import type { ApiClient } from './api-client.ts';
import type { TallyClient } from './tally-client.ts';
import { ApiError } from './api-client.ts';
import { MasterLookupCache, validateVoucherMasters } from './preflight.ts';
import type { ShutdownController } from './shutdown.ts';
import { buildAppSalesOrderCancelXml, buildAppSalesOrderXml, setEduMode } from './v2-xml.ts';
import { DEFAULT_TALLY_MAPPING, loadMapping, type TallyV2Mapping } from '../config/tally-mapping.ts';

export interface MasterCache {
  fetchedAt: Date;
  ledgers: Set<string>;
  items: Set<string>;
  units: Set<string>;
  taxLedgers: Set<string>;
}

export interface SyncV2Options {
  batchSize?: number;
  expectedCompany?: string;
  mapping?: Partial<TallyV2Mapping>;
  mappingPath?: string;
  masterCache?: MasterCache;
  maxCacheAgeMs?: number;
  shutdown?: ShutdownController;
  logger?: {
    info: (msg: string) => void;
    warn: (msg: string) => void;
    error: (msg: string, err?: unknown) => void;
  };
}

export interface SyncCycleResult {
  readinessOk: boolean;
  notReadyReason?: string;
  claimedCount: number;
  processedCount: number;
  syncedCount: number;
  needsReviewCount: number;
  transientFailureCount: number;
  failedCount: number;
  aborted409: boolean;
}

export function classifyTallyError(
  errorMessages: string[],
  mapping: TallyV2Mapping = DEFAULT_TALLY_MAPPING,
): 'LOCKED_PERIOD' | 'LEDGER_MISSING' | 'ITEM_MISSING' | 'DUPLICATE_NUMBER' | 'UNKNOWN' {
  const combined = errorMessages.join('; ');
  for (const { code, pattern } of mapping.errorPatterns) {
    if (pattern.test(combined)) {
      return code;
    }
  }
  return 'UNKNOWN';
}

function validateLedgersAgainstCache(
  payload: any,
  cache: MasterCache,
): { valid: true } | { valid: false; errorCode: 'LEDGER_MISSING'; message: string } {
  const checks: Array<[string | undefined, string, boolean]> = [
    [payload.party, 'Party', true],
    [payload.salesLedger, 'Sales', true],
    [payload.cgstLedger, 'CGST', (payload.cgst ?? 0) > 0],
    [payload.sgstLedger, 'SGST', (payload.sgst ?? 0) > 0],
    [payload.igstLedger, 'IGST', (payload.igst ?? 0) > 0],
  ];
  for (const [name, label, required] of checks) {
    if (name && required && !cache.ledgers.has(name.toLowerCase())) {
      return {
        valid: false,
        errorCode: 'LEDGER_MISSING',
        message: `${label} ledger "${name}" does not exist in master cache`,
      };
    }
  }
  return { valid: true };
}

export function validateOrderAgainstCache(
  payload: any,
  cache: MasterCache,
  logger?: { warn: (msg: string) => void },
  maxAgeMs = 24 * 60 * 60 * 1000,
): { valid: true } | { valid: false; errorCode: 'ITEM_MISSING' | 'LEDGER_MISSING'; message: string } {
  const age = Date.now() - cache.fetchedAt.getTime();
  if (age > maxAgeMs) {
    logger?.warn(`[MasterCache] Warning: cache is older than ${Math.round(age / 3600000)}h`);
  }

  const ledgerCheck = validateLedgersAgainstCache(payload, cache);
  if (!ledgerCheck.valid) return ledgerCheck;

  // 4. Line Items & Units
  if (Array.isArray(payload.lines)) {
    for (let i = 0; i < payload.lines.length; i++) {
      const line = payload.lines[i];
      if (line.item && !cache.items.has(line.item.toLowerCase())) {
        return {
          valid: false,
          errorCode: 'ITEM_MISSING',
          message: `Stock item "${line.item}" at line ${i + 1} does not exist in master cache`,
        };
      }
      if (line.unit && !cache.units.has(line.unit.toLowerCase())) {
        return {
          valid: false,
          errorCode: 'ITEM_MISSING',
          message: `Unit "${line.unit}" at line ${i + 1} does not exist in master cache`,
        };
      }
    }
  }

  return { valid: true };
}

const resolvedVoucherTypeCache = new Map<string, string>();
const warnedNumberingCache = new Set<string>();

function matchesEventGuid(
  existing: { guid?: string; remoteId?: string },
  eventGuid: string,
): boolean {
  return existing.guid === eventGuid || (!!existing.remoteId && existing.remoteId === eventGuid);
}

async function warnIfStrictAutomaticNumbering(
  tally: TallyClient,
  company: string,
  voucherType: string,
  log: { warn?: (msg: string) => void; info: (msg: string) => void },
): Promise<void> {
  const key = `${company}::${voucherType}`;
  if (warnedNumberingCache.has(key) || typeof (tally as any).voucherTypeNumbering !== 'function') return;
  warnedNumberingCache.add(key);
  try {
    const info = await (tally as any).voucherTypeNumbering(voucherType);
    if (info.exists && info.numberingMethod && /automatic/i.test(info.numberingMethod) && !/manual/i.test(info.numberingMethod)) {
      const msg =
        `[SyncV2] WARNING: Tally Voucher Type "${voucherType}" uses "${info.numberingMethod}" numbering, which may ignore App Order Numbers on Create. ` +
        `In TallyPrime, set Gateway -> Alter -> Voucher Type -> ${voucherType} -> Method of Voucher Numbering = "Automatic (Manual Override)" or "Manual".`;
      if (log.warn) log.warn(msg);
      else log.info(msg);
    }
  } catch {
    // Advisory check only; transient lookup failure will be caught by pre-flight validation.
  }
}

async function resolveEffectiveVoucherType(
  tally: TallyClient,
  company: string,
  configured: string,
  log: { info: (msg: string) => void },
): Promise<string> {
  if (configured !== 'App Sales Order' || typeof (tally as any).hasVoucherType !== 'function') {
    return configured;
  }
  const cacheKey = `${company}::${configured}`;
  const cached = resolvedVoucherTypeCache.get(cacheKey);
  if (cached) return cached;
  const exists = await (tally as any).hasVoucherType(configured);
  const resolved = exists ? configured : 'Sales Order';
  if (!exists) {
    log.info(`[SyncV2] Voucher Type "${configured}" not found in Tally; falling back to "Sales Order"`);
  }
  resolvedVoucherTypeCache.set(cacheKey, resolved);
  return resolved;
}

type ReportPayload = Parameters<ApiClient['reportOutboxResult']>[0];
type LoggerLike = { info: (msg: string) => void; warn: (msg: string) => void; error: (msg: string, err?: unknown) => void };
type ClaimedItem = Awaited<ReturnType<ApiClient['claimOutbox']>>['items'][number];

async function reportSafely(api: ApiClient, payload: ReportPayload, log: LoggerLike): Promise<'ok' | '409'> {
  try {
    await api.reportOutboxResult(payload, log);
    return 'ok';
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      log.warn('[SyncV2] Received 409 on result reporting. Dropping batch to re-claim.');
      return '409';
    }
    throw err;
  }
}

async function reportExistingSynced(
  api: ApiClient,
  outboxId: string,
  existing: { voucherNo?: string; guid?: string; alterId?: number },
  log: LoggerLike,
): Promise<'synced' | '409'> {
  const status = await reportSafely(
    api,
    {
      outboxId,
      status: 'synced',
      ...(existing.alterId !== undefined ? { tallyAlterid: existing.alterId } : {}),
      ...(existing.guid ? { tallyGuid: existing.guid } : {}),
      ...(existing.voucherNo ? { tallyVoucherNo: existing.voucherNo } : {}),
    },
    log,
  );
  return status === '409' ? '409' : 'synced';
}

async function handleExistingPreSendVoucher(
  api: ApiClient,
  event: ClaimedItem,
  voucherNo: string,
  existing: { found: boolean; voucherNo?: string; guid?: string; remoteId?: string; alterId?: number; isCancelled?: boolean },
  log: LoggerLike,
): Promise<'proceed' | 'synced' | 'blocked' | '409'> {
  if (!matchesEventGuid(existing, event.tallyGuid)) {
    log.warn(`[SyncV2] Voucher ${voucherNo} already exists in Tally with DIFFERENT GUID (${existing.guid || 'unknown'}). Reporting needs_review immediately without create.`);
    const status = await reportSafely(
      api,
      {
        outboxId: event.outboxId,
        status: 'needs_review',
        errorCode: 'DUPLICATE_NUMBER',
        errorMessage: `Duplicate voucher number "${voucherNo}" exists in Tally with different GUID (${existing.guid || 'unknown'})`,
      },
      log,
    );
    return status === '409' ? '409' : 'blocked';
  }
  const alreadyApplied = event.eventType === 'create' || (event.eventType === 'cancel' && existing.isCancelled);
  if (alreadyApplied) {
    const verb = event.eventType === 'cancel' ? 'cancelled' : 'exists';
    log.info(`[SyncV2] Voucher ${voucherNo} already ${verb} in Tally with matching GUID. Treating as synced.`);
    return reportExistingSynced(api, event.outboxId, existing, log);
  }
  if (event.eventType === 'alter') {
    log.info(`[SyncV2] Voucher ${voucherNo} found for alter with matching GUID.`);
  }
  return 'proceed';
}

async function preSendLookup(
  api: ApiClient,
  tally: TallyClient,
  event: ClaimedItem,
  voucherNo: string,
  effectiveVoucherType: string,
  log: LoggerLike,
): Promise<'proceed' | 'synced' | 'blocked' | '409'> {
  log.info(`[SyncV2] Event has retryCount=${event.retryCount}, attempts=${event.attempts}. Running pre-send voucher lookup for ${voucherNo}...`);
  const payloadObj = event.payload as Record<string, any> | null;
  let existing: Awaited<ReturnType<TallyClient['lookupVoucher']>>;
  try {
    existing = await tally.lookupVoucher(effectiveVoucherType, voucherNo, event.tallyGuid || undefined, payloadObj?.orderRef);
  } catch (lookupErr: unknown) {
    const msg = lookupErr instanceof Error ? lookupErr.message : String(lookupErr);
    log.warn(`[SyncV2] Tally lookup failed or timed out for ${voucherNo}: ${msg}. Reporting not_ready.`);
    try {
      const status = await reportSafely(api, { outboxId: event.outboxId, status: 'not_ready', errorMessage: `Tally voucher lookup failed: ${msg}` }, log);
      return status === '409' ? '409' : 'blocked';
    } catch {
      return 'blocked';
    }
  }
  if (!existing.found) return 'proceed';
  return handleExistingPreSendVoucher(api, event, voucherNo, existing, log);
}

function buildXmlForEvent(
  eventType: string,
  payload: any,
  mapping: TallyV2Mapping,
  companyName: string,
): string {
  if (eventType === 'cancel') return buildAppSalesOrderCancelXml(payload, mapping, companyName);
  if (eventType === 'alter') return buildAppSalesOrderXml(payload, 'Alter', mapping, companyName);
  return buildAppSalesOrderXml(payload, 'Create', mapping, companyName);
}

async function prepareEventXml(
  tally: TallyClient,
  event: ClaimedItem,
  voucherNo: string,
  effectiveVoucherType: string,
  effectiveMapping: TallyV2Mapping,
  mapping: TallyV2Mapping,
  companyName: string,
): Promise<string> {
  const payloadObj = event.payload as Record<string, any> | null;
  let payloadForTally =
    effectiveVoucherType !== mapping.voucherType && payloadObj?.voucherType === mapping.voucherType
      ? { ...payloadObj, voucherType: effectiveVoucherType }
      : payloadObj;
  if (
    (event.eventType === 'alter' || event.eventType === 'cancel') &&
    effectiveVoucherType.toLowerCase() === 'sales order' &&
    !payloadForTally?.tallyVoucherNo &&
    event.tallyGuid
  ) {
    try {
      const vLookup = await tally.lookupVoucher(effectiveVoucherType, payloadForTally?.orderRef || voucherNo, event.tallyGuid);
      if (vLookup.found && vLookup.voucherNo) {
        payloadForTally = { ...payloadForTally, tallyVoucherNo: vLookup.voucherNo };
      }
    } catch {
      // Best-effort; v2-xml falls back to orderRef / voucherNo
    }
  }
  return buildXmlForEvent(event.eventType, payloadForTally, effectiveMapping, companyName);
}

interface SendV2Context {
  effectiveVoucherType: string;
  mapping: TallyV2Mapping;
  companyName: string;
  log: LoggerLike;
}

async function recoverDroppedSend(
  tally: TallyClient,
  event: ClaimedItem,
  voucherNo: string,
  effectiveVoucherType: string,
  networkErr: unknown,
  log: LoggerLike,
): Promise<Awaited<ReturnType<TallyClient['importXml']>> | null> {
  const msg = networkErr instanceof Error ? networkErr.message : String(networkErr);
  log.warn(`[SyncV2] Network failure/timeout sending XML for ${voucherNo}: ${msg}. Running targeted lookup...`);
  let lookup: Awaited<ReturnType<TallyClient['lookupVoucher']>> = { found: false };
  try {
    lookup = await tally.lookupVoucher(effectiveVoucherType, voucherNo);
    if (!lookup.found && effectiveVoucherType === 'Sales Order' && event.tallyGuid) {
      lookup = await tally.lookupVoucher(effectiveVoucherType, voucherNo, event.tallyGuid);
    }
  } catch (lookupErr: unknown) {
    const lMsg = lookupErr instanceof Error ? lookupErr.message : String(lookupErr);
    log.warn(`[SyncV2] Targeted lookup failed for ${voucherNo}: ${lMsg}. Treating as transient.`);
  }
  const confirmed =
    lookup.found &&
    matchesEventGuid(lookup, event.tallyGuid) &&
    (event.eventType === 'cancel' ? Boolean(lookup.isCancelled) : event.eventType === 'create');
  if (!confirmed) {
    log.warn(`[SyncV2] Voucher ${voucherNo} (${event.eventType}) not confirmed in Tally after connection drop. Transient failure.`);
    return null;
  }
  log.info(`[SyncV2] Targeted lookup confirmed ${event.eventType} for ${voucherNo} (GUID ${event.tallyGuid}) in Tally!`);
  return {
    created: event.eventType === 'create' ? 1 : 0,
    altered: event.eventType === 'cancel' ? 1 : 0,
    deleted: 0,
    combined: 0,
    ignored: 0,
    cancelled: 0,
    exceptions: 0,
    errorCount: 0,
    errors: [],
    alterId: lookup.alterId || 501,
  };
}

async function sendWithDropRecovery(
  tally: TallyClient,
  event: ClaimedItem,
  voucherNo: string,
  xml: string,
  ctx: SendV2Context,
): Promise<Awaited<ReturnType<TallyClient['importXml']>> | null> {
  const { effectiveVoucherType, mapping, companyName, log } = ctx;
  let tallyResponse: Awaited<ReturnType<TallyClient['importXml']>>;
  try {
    tallyResponse = await tally.importXml(xml);
  } catch (networkErr: unknown) {
    return recoverDroppedSend(tally, event, voucherNo, effectiveVoucherType, networkErr, log);
  }

  if (
    tallyResponse.errors.length > 0 &&
    effectiveVoucherType === 'App Sales Order' &&
    tallyResponse.errors.some((e) => /Voucher Type.*App Sales Order.*does not exist/i.test(e))
  ) {
    log.info('[SyncV2] Tally reported Voucher Type "App Sales Order" missing; retrying with "Sales Order"');
    resolvedVoucherTypeCache.set(`${companyName}::${mapping.voucherType}`, 'Sales Order');
    const fallbackMapping: TallyV2Mapping = { ...mapping, voucherType: 'Sales Order' };
    const fallbackPayload = { ...(event.payload as Record<string, any>), voucherType: 'Sales Order' };
    tallyResponse = await tally.importXml(buildXmlForEvent(event.eventType, fallbackPayload, fallbackMapping, companyName));
  }
  return tallyResponse;
}

async function handleTallyErrorResponse(
  api: ApiClient,
  tally: TallyClient,
  event: ClaimedItem,
  voucherNo: string,
  errors: string[],
  ctx: SendV2Context,
): Promise<'synced' | 'needs_review' | '409'> {
  const { effectiveVoucherType, mapping, log } = ctx;
  const errorCode = classifyTallyError(errors, mapping);
  const errorMessage = errors.join('; ');

  if (errorCode === 'DUPLICATE_NUMBER') {
    log.warn(`[SyncV2] Duplicate voucher number detected for ${voucherNo}. Running targeted single-voucher lookup...`);
    const payloadObj = event.payload as Record<string, any> | null;
    const lookup = await tally.lookupVoucher(effectiveVoucherType, voucherNo, event.tallyGuid || undefined, payloadObj?.orderRef);
    if (lookup.found && matchesEventGuid(lookup, event.tallyGuid)) {
      log.info(`[SyncV2] Voucher ${voucherNo} exists with matching GUID. Treating as synced.`);
      return reportExistingSynced(api, event.outboxId, lookup, log);
    }
    log.warn(`[SyncV2] Voucher ${voucherNo} has different GUID or was not matched. Transitioning to needs_review.`);
    const status = await reportSafely(
      api,
      {
        outboxId: event.outboxId,
        status: 'needs_review',
        errorCode: 'DUPLICATE_NUMBER',
        errorMessage: `Duplicate voucher number "${voucherNo}" exists in Tally with different GUID (${lookup.guid || 'unknown'})`,
      },
      log,
    );
    return status === '409' ? '409' : 'needs_review';
  }

  log.warn(`[SyncV2] Tally error for order ${event.orderId} seq ${event.eventSeq}: [${errorCode}] ${errorMessage}`);
  const status = await reportSafely(
    api,
    { outboxId: event.outboxId, status: 'needs_review', errorCode, errorMessage },
    log,
  );
  return status === '409' ? '409' : 'needs_review';
}

async function validateEventAgainstMasterCache(
  api: ApiClient,
  event: ClaimedItem,
  orderId: string,
  options: SyncV2Options,
  log: LoggerLike,
  counts: { needsReviewCount: number; aborted409: boolean },
): Promise<boolean> {
  const payloadObj = event.payload as Record<string, any> | null;
  if (!options.masterCache || !payloadObj || event.eventType === 'cancel') return true;
  const validation = validateOrderAgainstCache(payloadObj, options.masterCache, log, options.maxCacheAgeMs);
  if (validation.valid) return true;
  log.warn(`[SyncV2] Pre-flight validation failed for order ${orderId} seq ${event.eventSeq}: ${validation.message}`);
  counts.needsReviewCount++;
  const st = await reportSafely(
    api,
    { outboxId: event.outboxId, status: 'needs_review', errorCode: validation.errorCode, errorMessage: validation.message },
    log,
  ).catch(() => 'ok' as const);
  if (st === '409') counts.aborted409 = true;
  return false;
}

async function runEventPreChecks(
  api: ApiClient,
  tally: TallyClient,
  event: ClaimedItem,
  ctx: { orderId: string; voucherNo: string; effectiveVoucherType: string; options: SyncV2Options; liveMasterCache: MasterLookupCache; log: LoggerLike },
  counts: { syncedCount: number; needsReviewCount: number; transientFailureCount: number; aborted409: boolean },
): Promise<'proceed' | 'done' | 'blocked'> {
  const cacheOk = await validateEventAgainstMasterCache(api, event, ctx.orderId, ctx.options, ctx.log, counts);
  if (!cacheOk) return 'blocked';

  const payloadObj = event.payload as Record<string, any> | null;
  if (payloadObj && event.eventType !== 'cancel') {
    try {
      const liveCheck = await validateVoucherMasters(
        tally,
        {
          voucherType: ctx.effectiveVoucherType,
          ledgers: [
            payloadObj.party,
            payloadObj.salesLedger,
            (Number(payloadObj.cgst) || 0) > 0 ? payloadObj.cgstLedger : '',
            (Number(payloadObj.sgst) || 0) > 0 ? payloadObj.sgstLedger : '',
            (Number(payloadObj.igst) || 0) > 0 ? payloadObj.igstLedger : '',
          ],
          items: Array.isArray(payloadObj.lines) ? payloadObj.lines.map((l: any) => l?.item) : [],
        },
        ctx.liveMasterCache,
      );
      if (!liveCheck.valid) {
        ctx.log.warn(`[SyncV2] Live Tally pre-flight failed for order ${ctx.orderId} seq ${event.eventSeq}: ${liveCheck.message}`);
        counts.needsReviewCount++;
        const st = await reportSafely(
          api,
          { outboxId: event.outboxId, status: 'needs_review', errorCode: liveCheck.errorCode, errorMessage: liveCheck.message },
          ctx.log,
        ).catch(() => 'ok' as const);
        if (st === '409') counts.aborted409 = true;
        return 'blocked';
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      ctx.log.warn(`[SyncV2] Live Tally pre-flight lookup error for order ${ctx.orderId} seq ${event.eventSeq}: ${msg}`);
      counts.transientFailureCount++;
      return 'blocked';
    }
  }

  if (event.retryCount > 0 || event.attempts > 1) {
    const preStatus = await preSendLookup(api, tally, event, ctx.voucherNo, ctx.effectiveVoucherType, ctx.log);
    if (preStatus === '409') { counts.aborted409 = true; return 'done'; }
    if (preStatus === 'synced') { counts.syncedCount++; return 'done'; }
    if (preStatus === 'blocked') {
      if (!event.tallyGuid || !ctx.voucherNo) counts.needsReviewCount++;
      return 'blocked';
    }
  }
  return 'proceed';
}

async function readBackCreatedVoucher(
  tally: TallyClient,
  effectiveVoucherType: string,
  voucherNo: string,
  event: ClaimedItem,
  orderRef: string | undefined,
  log: LoggerLike,
): Promise<{ tallyAlterid?: number; tallyGuid?: string; tallyVoucherNo?: string; numberingWarning?: string }> {
  if (event.eventType === 'cancel' || typeof tally.lookupVoucher !== 'function') return {};
  try {
    let after = await tally.lookupVoucher(effectiveVoucherType, voucherNo);
    if (!after.found && (event.tallyGuid || orderRef)) {
      after = await tally.lookupVoucher(effectiveVoucherType, voucherNo, event.tallyGuid, orderRef);
    }
    if (!after.found) return {};
    let numberingWarning: string | undefined;
    if (after.voucherNo && voucherNo && after.voucherNo !== voucherNo) {
      numberingWarning =
        `Tally assigned voucher number "${after.voucherNo}" instead of "${voucherNo}". ` +
        `Set Tally Voucher Type "${effectiveVoucherType}" -> Method of Voucher Numbering = "Automatic (Manual Override)" or "Manual" so Voucher No. always matches Order No.`;
      log.warn(`[SyncV2] ${numberingWarning}`);
    }
    return {
      ...(after.alterId !== undefined ? { tallyAlterid: after.alterId } : {}),
      ...(after.guid ? { tallyGuid: after.guid } : {}),
      ...(after.voucherNo ? { tallyVoucherNo: after.voucherNo } : {}),
      ...(numberingWarning ? { numberingWarning } : {}),
    };
  } catch {
    return {};
  }
}

async function settleSyncedEvent(
  api: ApiClient,
  tally: TallyClient,
  target: { event: ClaimedItem; orderId: string; voucherNo: string; expectedOrderRef?: string; alterId?: number },
  ctx: SendV2Context,
  counts: { syncedCount: number; aborted409: boolean },
): Promise<'ok'> {
  const { event, orderId, voucherNo, expectedOrderRef, alterId } = target;
  const { effectiveVoucherType, log } = ctx;
  const readBack = await readBackCreatedVoucher(tally, effectiveVoucherType, voucherNo, event, expectedOrderRef, log);
  const st = await reportSafely(
    api,
    {
      outboxId: event.outboxId,
      status: 'synced',
      tallyAlterid: readBack.tallyAlterid ?? alterId,
      ...(readBack.tallyGuid ? { tallyGuid: readBack.tallyGuid } : {}),
      ...(readBack.tallyVoucherNo ? { tallyVoucherNo: readBack.tallyVoucherNo } : {}),
      ...(readBack.numberingWarning ? { numberingWarning: readBack.numberingWarning } : {}),
    },
    log,
  );
  if (st === '409') {
    counts.aborted409 = true;
    return 'ok';
  }
  counts.syncedCount++;
  log.info(`[SyncV2] Successfully pushed order ${orderId} seq ${event.eventSeq} (${readBack.tallyVoucherNo || voucherNo})`);
  return 'ok';
}

async function processSingleV2Event(
  api: ApiClient,
  tally: TallyClient,
  event: ClaimedItem,
  orderId: string,
  options: SyncV2Options,
  ctx: SendV2Context & { effectiveMapping: TallyV2Mapping; liveMasterCache: MasterLookupCache },
  counts: { processedCount: number; syncedCount: number; needsReviewCount: number; transientFailureCount: number; failedCount: number; aborted409: boolean },
): Promise<'ok' | 'blocked'> {
  const { effectiveVoucherType, effectiveMapping, mapping, companyName, liveMasterCache, log } = ctx;
  counts.processedCount++;
  const payloadObj = event.payload as Record<string, any> | null;
  const voucherNo = payloadObj?.orderRef || event.voucherNo || payloadObj?.voucherNo;

  const preCheck = await runEventPreChecks(api, tally, event, { orderId, voucherNo, effectiveVoucherType, options, liveMasterCache, log }, counts);
  if (preCheck === 'done') return 'ok';
  if (preCheck === 'blocked') return 'blocked';

  let xml: string;
  try {
    xml = await prepareEventXml(tally, event, voucherNo, effectiveVoucherType, effectiveMapping, mapping, companyName);
  } catch (buildErr: unknown) {
    log.error(`[SyncV2] Failed to build XML for outbox ${event.outboxId}:`, buildErr);
    counts.needsReviewCount++;
    const msg = buildErr instanceof Error ? buildErr.message : String(buildErr);
    const st = await reportSafely(api, { outboxId: event.outboxId, status: 'needs_review', errorCode: 'UNKNOWN', errorMessage: `XML build error: ${msg}` }, log).catch(() => 'ok' as const);
    if (st === '409') counts.aborted409 = true;
    return 'blocked';
  }

  const tallyResponse = await sendWithDropRecovery(tally, event, voucherNo, xml, ctx);
  if (!tallyResponse) {
    counts.transientFailureCount++;
    return 'blocked';
  }

  const appliedCount =
    (tallyResponse.created || 0) +
    (tallyResponse.altered || 0) +
    (tallyResponse.deleted || 0) +
    (tallyResponse.combined || 0) +
    ((tallyResponse as { cancelled?: number }).cancelled || 0);
  const hasExceptions = ((tallyResponse as { exceptions?: number }).exceptions || 0) > 0;
  const hasErrorCount = ((tallyResponse as { errorCount?: number }).errorCount || 0) > 0;

  if (tallyResponse.errors.length === 0 && !hasExceptions && !hasErrorCount && appliedCount > 0) {
    return settleSyncedEvent(
      api,
      tally,
      { event, orderId, voucherNo, expectedOrderRef: payloadObj?.orderRef, alterId: tallyResponse.alterId },
      ctx,
      counts,
    );
  }

  const effectiveErrors = tallyResponse.errors.length
    ? tallyResponse.errors
    : [`Tally did not import the voucher (created/altered=${appliedCount}, exceptions=${(tallyResponse as { exceptions?: number }).exceptions || 0}, errors=${(tallyResponse as { errorCount?: number }).errorCount || 0})`];
  const errOutcome = await handleTallyErrorResponse(api, tally, event, voucherNo, effectiveErrors, ctx);
  if (errOutcome === '409') { counts.aborted409 = true; return 'ok'; }
  if (errOutcome === 'synced') { counts.syncedCount++; return 'ok'; }
  counts.needsReviewCount++;
  return 'blocked';
}

export async function runV2SyncCycle(
  api: ApiClient,
  tally: TallyClient,
  options: SyncV2Options = {},
): Promise<SyncCycleResult> {
  const log: LoggerLike = options.logger || console;
  const loaded = loadMapping(options.mappingPath);
  const mapping: TallyV2Mapping = { ...loaded, ...options.mapping };

  if (typeof (api as unknown as { flushPendingResults?: (l: LoggerLike) => Promise<void> }).flushPendingResults === 'function') {
    try {
      await (api as unknown as { flushPendingResults: (l: LoggerLike) => Promise<void> }).flushPendingResults(log);
    } catch (flushErr: unknown) {
      const msg = flushErr instanceof Error ? flushErr.message : String(flushErr);
      log.warn(`[SyncV2] Failed to flush pending results: ${msg}. Will retry next cycle.`);
    }
  }

  const readiness = await tally.checkReadiness(options.expectedCompany ?? '', 10_000);
  if (!readiness.ready) {
    log.warn(`[SyncV2] Tally Prime is not ready: ${readiness.reason}. Sleeping until next cycle.`);
    return {
      readinessOk: false,
      notReadyReason: readiness.reason,
      claimedCount: 0,
      processedCount: 0,
      syncedCount: 0,
      needsReviewCount: 0,
      transientFailureCount: 0,
      failedCount: 0,
      aborted409: false,
    };
  }
  setEduMode(await tally.isEducationalMode().catch(() => false));
  if (options.shutdown?.isShuttingDown) {
    return {
      readinessOk: true,
      claimedCount: 0,
      processedCount: 0,
      syncedCount: 0,
      needsReviewCount: 0,
      transientFailureCount: 0,
      failedCount: 0,
      aborted409: false,
    };
  }

  const batchSize = options.batchSize || 20;
  const batch = await api.claimOutbox(batchSize);
  const items = batch.items || [];
  if (items.length === 0) {
    return {
      readinessOk: true,
      claimedCount: 0,
      processedCount: 0,
      syncedCount: 0,
      needsReviewCount: 0,
      transientFailureCount: 0,
      failedCount: 0,
      aborted409: false,
    };
  }

  const effectiveVoucherType = await resolveEffectiveVoucherType(tally, options.expectedCompany ?? '', mapping.voucherType, log);
  await warnIfStrictAutomaticNumbering(tally, options.expectedCompany ?? '', effectiveVoucherType, log);
  const effectiveMapping: TallyV2Mapping = effectiveVoucherType === mapping.voucherType ? mapping : { ...mapping, voucherType: effectiveVoucherType };
  const liveMasterCache = new MasterLookupCache();
  const companyName = options.expectedCompany ?? '';
  log.info(`[SyncV2] Claimed ${items.length} outbox event(s). Processing...`);

  const orderGroups = new Map<string, typeof items>();
  for (const item of items) {
    const list = orderGroups.get(item.orderId) || [];
    list.push(item);
    orderGroups.set(item.orderId, list);
  }

  const counts = { processedCount: 0, syncedCount: 0, needsReviewCount: 0, transientFailureCount: 0, failedCount: 0, aborted409: false };

  await [...orderGroups.entries()].reduce<Promise<void>>(
    (groupChain, [orderId, events]) =>
      groupChain.then(async () => {
        if (counts.aborted409 || options.shutdown?.isShuttingDown) return;
        events.sort((a, b) => a.eventSeq - b.eventSeq);
        let orderBlocked = false;

        const sendCtx = { effectiveVoucherType, effectiveMapping, mapping, companyName, liveMasterCache, log };
        await events.reduce<Promise<void>>(
          (eventChain, event) =>
            eventChain.then(async () => {
              if (counts.aborted409 || options.shutdown?.isShuttingDown) return;
              if (orderBlocked) {
                log.warn(`[SyncV2] Order ${orderId} earlier event failed; skipping subsequent event seq ${event.eventSeq} this cycle.`);
                return;
              }
              const runEvent = () => processSingleV2Event(api, tally, event, orderId, options, sendCtx, counts);
              const outcome = options.shutdown ? await options.shutdown.track(runEvent) : await runEvent();
              if (outcome === 'blocked') orderBlocked = true;
            }),
          Promise.resolve(),
        );
      }),
    Promise.resolve(),
  );

  return {
    readinessOk: true,
    claimedCount: items.length,
    ...counts,
  };
}

// B6 Nightly Reconciliation
export async function runReconciliation(
  api: ApiClient,
  tally: TallyClient,
  options: {
    voucherType?: string;
    appVouchers?: { voucherNo: string; amount: number }[];
    logger?: { info: (msg: string) => void; warn: (msg: string) => void };
  } = {},
): Promise<{ id: string; status: string; discrepanciesCount: number }> {
  const log = options.logger || console;
  const voucherType = options.voucherType || 'App Sales Order';

  // 1. Export vouchers from Tally
  const escXml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const tdl =
    `<COLLECTION NAME="CzReconciliation"><TYPE>Voucher</TYPE>` +
    `<FETCH>VOUCHERNUMBER, VOUCHERTYPENAME, GUID, ALTERID, AMOUNT</FETCH>` +
    `<FILTERS>CzVchTypeFilter</FILTERS></COLLECTION>` +
    `<SYSTEM TYPE="Formulae" NAME="CzVchTypeFilter">` +
    `$$ExactMatch:$VoucherTypeName:"${escXml(voucherType)}"` +
    `</SYSTEM>`;

  const xml = await tally.post(
    `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>CzReconciliation</ID></HEADER><BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT></STATICVARIABLES><TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`,
  );

  // Parse vouchers
  const vRegex = /<VOUCHER>([\s\S]*?)<\/VOUCHER>/g;
  const tallyVouchers: { voucherNo: string; alterId: number; amount: number }[] = [];
  let match: RegExpExecArray | null;

  while ((match = vRegex.exec(xml)) !== null) {
    const block = match[1]!;
    const vNo = /<VOUCHERNUMBER>([^<]+)<\/VOUCHERNUMBER>/.exec(block)?.[1] || '';
    const alt = Number(/<ALTERID>([^<]+)<\/ALTERID>/.exec(block)?.[1]) || 0;
    const amt = Number(/<AMOUNT>([^<]+)<\/AMOUNT>/.exec(block)?.[1]) || 0;
    if (vNo) {
      tallyVouchers.push({ voucherNo: vNo, alterId: alt, amount: amt });
    }
  }

  const tallyCount = tallyVouchers.length;
  const tallyTotalAmount = Math.round(tallyVouchers.reduce((s, v) => s + v.amount, 0) * 100) / 100;
  const maxTallyAlterid = tallyVouchers.reduce((m, v) => Math.max(m, v.alterId), 0);

  const appVouchers = options.appVouchers || [];
  const appCount = appVouchers.length;
  const appTotalAmount = Math.round(appVouchers.reduce((s, v) => s + v.amount, 0) * 100) / 100;

  // Compute differences
  const tallyMap = new Map(tallyVouchers.map((v) => [v.voucherNo, v]));
  const appMap = new Map(appVouchers.map((v) => [v.voucherNo, v]));

  const discrepancies: unknown[] = [];

  // In app: check for missing in Tally or amount mismatch
  for (const [vNo, v] of appMap) {
    const tallyV = tallyMap.get(vNo);
    if (!tallyV) {
      discrepancies.push({ issue: 'missing_in_tally', voucherNo: vNo, appAmount: v.amount });
    } else if (Math.abs(v.amount - tallyV.amount) > 0.01) {
      discrepancies.push({
        issue: 'amount_mismatch',
        voucherNo: vNo,
        appAmount: v.amount,
        tallyAmount: tallyV.amount,
      });
    }
  }

  // In Tally but missing in app
  for (const [vNo, v] of tallyMap) {
    if (!appMap.has(vNo)) {
      discrepancies.push({ issue: 'missing_in_app', voucherNo: vNo, tallyAmount: v.amount });
    }
  }

  const status = discrepancies.length === 0 ? 'matched' : 'discrepancy_detected';
  log.info(`[Reconciliation] Status: ${status}, App Count: ${appCount}, Tally Count: ${tallyCount}, Discrepancies: ${discrepancies.length}`);

  const res = await api.postReconciliation({
    voucherType,
    appCount,
    tallyCount,
    appTotalAmount,
    tallyTotalAmount,
    maxTallyAlterid,
    discrepancies: discrepancies.slice(0, 100), // capped
    status,
  });

  return { id: res.id, status: res.status, discrepanciesCount: discrepancies.length };
}
