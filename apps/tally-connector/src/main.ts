import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { isSea } from 'node:sea';
import pkg from '../package.json' with { type: 'json' };
import { ApiClient, ApiError } from './api-client.js';
import { type ConnectorConfig, home, loadConfig, resolveDataDir, saveConfig } from './config.js';
import type { ConnectorCompany, ConnectorHeartbeat } from '@cz/contracts';
import { labelsFor } from './item-labels.js';
import { backfillDeliveryNotesAndSalesIfNeeded, pullOnce, pushOnce, type Watch, watchItems, watchLedgers, watchVouchers } from './sync.js';
import { masterIdentity, TallyClient, toInvoice, toLedger, toReceipt, toStock, toStockMaster, vouchersIn } from './tally-client.js';
import { ledgerXml, salesOrderXml, stockItemXml } from './tally-xml.js';
import type { XmlNode } from './xml.js';
import { runV2SyncCycle } from './sync-v2.js';
import { ShutdownController } from './shutdown.js';
import { acquireInstanceLock } from './lock.js';
import { RollingLogger } from './logger.js';
import { checkTokenExpiry, logCycleHeartbeat } from './lifecycle.js';
import { runVerifyTally } from './verify-tally.js';
import { discoverTallyCompanies, type TallyDiscovery, tallyUrlForCompany } from './multi-tally.js';

const TASK = 'Centuary Tally Connector';
const CHECK_IN_MS = 30_000;
// While changes are moving either way, the connector checks in this often, until things have been quiet for BUSY_MS.
const BUSY_CHECK_IN_MS = 5000;
const BUSY_MS = 3 * 60_000;
const LOCAL_TALLY = 'http://localhost:9000';
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const xml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const agent = `centuary-tally-connector/${pkg.version}`;

function stripTrailingSlash(url: string): string {
  let end = url.length;
  while (end > 0 && url.codePointAt(end - 1) === 47 /* '/' */) {
    end--;
  }
  return url.slice(0, end);
}

function runSchtasks(args: string[], stdio: 'inherit' | 'ignore' = 'inherit') {
  const systemRoot = process.env.SystemRoot ?? process.env.windir ?? String.raw`C:\Windows`;
  const schtasksPath = join(systemRoot, 'System32', 'schtasks.exe');
  const safeEnv = {
    ...process.env,
    PATH: `${join(systemRoot, 'System32')};${systemRoot}`,
  };
  return execFileSync(schtasksPath, args, { stdio, env: safeEnv });
}

// Each day's activity goes to its own file beside the connector; a fortnight is kept.
function log(message: string) {
  const line = `${new Date().toISOString()} ${message}`;
  console.log(line);
  try {
    const dir = join(home, 'logs');
    mkdirSync(dir, { recursive: true });
    appendFileSync(join(dir, `connector-${line.slice(0, 10)}.log`), `${line}\n`);
  } catch {
    // A read-only folder still leaves the console output.
  }
}

function pruneLogs() {
  const dir = join(home, 'logs');
  const cutoff = Date.now() - 14 * 86_400_000;
  try {
    for (const name of readdirSync(dir)) if (statSync(join(dir, name)).mtimeMs < cutoff) rmSync(join(dir, name));
  } catch {
    // No logs yet.
  }
}

const tallyFor = (config: ConnectorConfig, fromPlatform?: string, company = '') => new TallyClient(config.tallyUrl || fromPlatform || LOCAL_TALLY, company);
const apiFor = (config: ConnectorConfig) =>
  new ApiClient(config.apiUrl, config.key, agent, config.apiRetryBudgetMs, join(resolveDataDir(config), 'pending-results.json'));
const MISSING = 'The platform address or connector key is missing; run "centuary-tally-connector setup".';

function configured() {
  const config = loadConfig();
  if (!config.apiUrl || !config.key) throw new Error(MISSING);
  return config;
}

// Reports in with whether Tally answers and every company loaded across all open TallyPrime windows, and learns which of them the platform syncs.
async function checkIn(api: ApiClient, config: ConnectorConfig, platformUrl?: string) {
  const discovery = await discoverTallyCompanies(config, platformUrl);
  const beat = await api.heartbeat({ version: pkg.version, tallyReachable: discovery.reachable, companies: discovery.companies });
  return { beat, discovery };
}

// Waiting platform changes go into Tally first, then Tally is read, so a pull never undoes a write it hasn't seen.
// Between scheduled pulls, items and vouchers changed in Tally are read on every check-in, so an edit there reaches the platform within seconds.
type CompanyAction = 'pull' | 'watch' | 'none';

const v2Clients = new Map<string, { api: ApiClient; expiresAtMs: number }>();

async function getV2ApiClient(
  legacyApi: ApiClient,
  config: ConnectorConfig,
  companyId: string,
): Promise<ApiClient> {
  const existing = v2Clients.get(companyId);
  if (existing && existing.expiresAtMs - Date.now() > 3_600_000) {
    return existing.api;
  }
  const issued = await legacyApi.issueV2Token(companyId);
  const storagePath = join(resolveDataDir(config), `pending-results-${companyId}.json`);
  const client = new ApiClient(config.apiUrl, issued.token, agent, config.apiRetryBudgetMs, storagePath);
  v2Clients.set(companyId, { api: client, expiresAtMs: new Date(issued.expiresAt).getTime() });
  return client;
}

async function syncCompanyV2(
  api: ApiClient,
  config: ConnectorConfig,
  tally: TallyClient,
  company: ConnectorCompany,
  v2Log: { info: (msg: string) => void; warn: (msg: string) => void; error: (msg: string, err?: unknown) => void },
): Promise<{ ok: boolean; busy: boolean }> {
  if (!company.offlineSyncV2) return { ok: true, busy: false };
  try {
    const v2Api = await getV2ApiClient(api, config, company.id);
    const res = await runV2SyncCycle(v2Api, tally, {
      batchSize: config.batchSize || 20,
      expectedCompany: company.tallyName,
      mappingPath: config.mappingPath,
      logger: v2Log,
    });
    return { ok: true, busy: res.claimedCount > 0 || res.syncedCount > 0 };
  } catch (err) {
    log(`Company ${company.tallyName} (V2 push): ${err instanceof Error ? err.message : String(err)}`);
    return { ok: false, busy: false };
  }
}

const backfilledCompanies = new Set<string>();

async function watchCompanyChanges(
  api: ApiClient,
  tally: TallyClient,
  config: ConnectorConfig,
  beat: ConnectorHeartbeat,
  company: ConnectorCompany,
): Promise<{ ok: boolean; busy: boolean }> {
  const backfilled = backfilledCompanies.has(company.id)
    ? 'quiet'
    : await backfillDeliveryNotesAndSalesIfNeeded(api, tally, config, company, log);
  if (backfilled === 'changed') backfilledCompanies.add(company.id);
  const watched: Watch[] = [backfilled, await watchLedgers(api, tally, company, log)];
  await (['sales_order', 'delivery_note', 'sales', 'receipt'] as const).reduce<Promise<void>>(
    (chain, kind) => chain.then(async () => { watched.push(await watchVouchers(api, tally, config, company, log, kind)); }),
    Promise.resolve(),
  );
  watched.push(await watchItems(api, tally, company, log, beat.itemFields ?? [], labelsFor(beat.itemLabels)));
  return { ok: !watched.includes('failed'), busy: watched.includes('changed') };
}

// Whether the round was all right, and whether anything moved either way, which keeps the next check-ins close together.
async function syncOneCompany(
  api: ApiClient,
  config: ConnectorConfig,
  beat: ConnectorHeartbeat,
  discovery: TallyDiscovery,
  company: ConnectorCompany,
  action: (company: ConnectorCompany) => CompanyAction,
  v2Log: { info: (msg: string) => void; warn: (msg: string) => void; error: (msg: string, err?: unknown) => void },
): Promise<{ ok: boolean; busy: boolean }> {
  const tally = new TallyClient(tallyUrlForCompany(discovery, company.tallyName, config.tallyUrl || beat.url || LOCAL_TALLY), company.tallyName);
  const v2Res = await syncCompanyV2(api, config, tally, company, v2Log);
  let ok = v2Res.ok;
  let busy = v2Res.busy;
  if (company.pending > 0) {
    log(`Company ${company.tallyName}: pending = ${company.pending}`);
    busy = true;
    ok = (await pushOnce(api, tally, company, log)) && ok;
  }
  const mode = action(company);
  if (mode === 'pull') {
    busy = true;
    ok = (await pullOnce(api, tally, config, company, company.commandId ? 'manual' : 'auto', log, { itemFields: beat.itemFields ?? [], itemLabels: labelsFor(beat.itemLabels) })) && ok;
  } else if (mode === 'watch') {
    const w = await watchCompanyChanges(api, tally, config, beat, company);
    busy = busy || w.busy;
    ok = ok && w.ok;
  }
  return { ok, busy };
}

async function syncCompanies(
  api: ApiClient,
  config: ConnectorConfig,
  beat: ConnectorHeartbeat,
  discovery: TallyDiscovery,
  action: (company: ConnectorCompany) => CompanyAction,
) {
  let ok = true;
  let busy = false;
  const v2Log = {
    info: (msg: string) => log(msg),
    warn: (msg: string) => log(msg),
    error: (msg: string, err?: unknown) => {
      let suffix = '';
      if (err instanceof Error) suffix = ` ${err.message}`;
      else if (err !== undefined) suffix = ` ${JSON.stringify(err) ?? ''}`;
      log(`${msg}${suffix}`);
    },
  };
  await beat.companies.reduce<Promise<void>>(
    (chain, company) =>
      chain.then(async () => {
        const res = await syncOneCompany(api, config, beat, discovery, company, action, v2Log);
        ok = res.ok && ok;
        busy = res.busy || busy;
      }),
    Promise.resolve(),
  );
  return { ok, busy };
}

async function setup() {
  const current = loadConfig();
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  // Lines are read in turn, so answers pasted or piped in ahead of their question aren't lost.
  const lines = prompt[Symbol.asyncIterator]();
  const ask = async (question: string, fallback: string) => {
    const hint = fallback ? ` [${fallback}]` : '';
    prompt.setPrompt(`${question}${hint}: `);
    prompt.prompt();
    const { value } = await lines.next();
    return String(value ?? '').trim() || fallback;
  };
  console.log('Centuary Tally Connector setup. Press Enter to keep the value in brackets.\n');
  const rawApiUrl = await ask('Centuary platform address (from Centuary, e.g. https://api.centuary.in)', current.apiUrl);
  const rawKey = await ask('Connector key (from the Tally screen of the Centuary platform)', current.key);
  const rawTallyUrl = await ask('TallyPrime address', current.tallyUrl || LOCAL_TALLY);
  const config: ConnectorConfig = {
    ...current,
    apiUrl: stripTrailingSlash(rawApiUrl),
    key: rawKey,
    tallyUrl: stripTrailingSlash(rawTallyUrl),
  };
  prompt.close();
  console.log(`\nSaved to ${saveConfig(config)}\n`);
  return check();
}

async function checkTally(tally: TallyClient, say: (line: string) => void): Promise<{ ok: boolean; loaded: string[] }> {
  if (!(await tally.reachable())) {
    say(`FAIL  TallyPrime doesn't answer at ${tally.url}. In TallyPrime: F1 Help > Settings > Connectivity, set "TallyPrime acts as" to Server (or Both) on port 9000, then keep TallyPrime open.`);
    return { ok: false, loaded: [] };
  }
  say(`OK    TallyPrime answers at ${tally.url}`);
  const isEdu = await tally.isEducationalMode();
  if (isEdu) say('NOTE  TallyPrime is running in Educational Mode; voucher dates will be set to 1st of month.');
  try {
    const loaded = await tally.companies();
    say(
      loaded.length
        ? `OK    Companies loaded in Tally: ${loaded.join(', ')}`
        : 'NOTE  The TallyPrime answering here has no company open. Open every company the platform works with; if one is already open on screen, a second TallyPrime is holding the port: close every TallyPrime window and start it once.',
    );
    return { ok: true, loaded };
  } catch (error_) {
    say(`FAIL  Tally answered but couldn't list companies: ${(error_ as Error).message}`);
    return { ok: false, loaded: [] };
  }
}

async function checkPlatform(config: ConnectorConfig, tally: TallyClient, loaded: string[], say: (line: string) => void): Promise<boolean> {
  if (!config.apiUrl || !config.key) {
    say(`FAIL  ${MISSING}`);
    return false;
  }
  try {
    const beat = await checkIn(apiFor(config), tally);
    const syncText = beat.autoSync ? `every ${beat.intervalMinutes} minutes` : 'paused';
    say(`OK    Connected to the Centuary platform at ${config.apiUrl} (auto-sync ${syncText})`);
    const synced = new Set(beat.companies.map((c) => c.tallyName));
    for (const name of loaded) {
      say(synced.has(name) ? `OK    ${name}: synced with the platform` : `INFO  ${name}: not switched on in the platform's Companies screen, so it isn't synced`);
    }
    return true;
  } catch (error_) {
    const reason = error_ instanceof ApiError && error_.status === 401 ? 'the connector key was not accepted; ask Centuary for the current key' : (error_ as Error).message;
    say(`FAIL  Couldn't reach the Centuary platform at ${config.apiUrl}: ${reason}`);
    return false;
  }
}

// Tells the Tally team, line by line, whether Tally and the platform can both be reached.
async function check(report: string[] = []) {
  const config = loadConfig();
  const say = (line: string) => {
    report.push(line);
    console.log(line);
  };
  say(`Centuary Tally Connector ${pkg.version} in ${home}`);
  const tally = tallyFor(config);
  const tallyResult = await checkTally(tally, say);
  const platformOk = await checkPlatform(config, tally, tallyResult.loaded, say);
  const ok = tallyResult.ok && platformOk;
  say(ok ? '\nAll good. Start the connector with "centuary-tally-connector install" (as administrator).' : '\nFix the lines marked FAIL, then run "centuary-tally-connector check" again.');
  return ok;
}

// A folder per loaded company of recent vouchers, masters and stock, what the connector makes of them, and what it would write, for Centuary to confirm the mapping.
async function exportSamples(days: number) {
  const config = loadConfig();
  const dir = join(home, `samples-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}`);
  mkdirSync(dir, { recursive: true });
  const report: string[] = [];
  await check(report).catch(() => undefined);
  writeFileSync(join(dir, 'check.txt'), `${report.join('\n')}\n`);
  const probe = tallyFor(config);
  if (!(await probe.reachable())) return log(`Tally isn't answering, so only check.txt was saved in ${dir}`);
  const companyNames = await probe.companies();
  let count = 0;
  await companyNames.reduce<Promise<void>>(
    (chain, name) =>
      chain.then(async () => {
        const folder = join(dir, name.replaceAll(/[^\w .-]+/g, '_'));
        mkdirSync(folder, { recursive: true });
        count += await exportCompany(tallyFor(config, undefined, name), config, folder, days);
      }),
    Promise.resolve(),
  );
  log(`Saved ${count} vouchers from the last ${days} days, with masters and stock, in ${dir}. Zip this folder and send it to Centuary.`);
}

const readAll = (nodes: XmlNode[], map: (node: XmlNode) => unknown) =>
  nodes.map((node) => {
    try {
      return map(node);
    } catch (error_) {
      return { unreadable: (error_ as Error).message };
    }
  });

async function exportCompany(tally: TallyClient, config: ConnectorConfig, dir: string, days: number) {
  // The same reads a sync makes, so the samples show exactly what the platform would receive.
  const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  let count = 0;
  const voucherKinds = [
    ['sales', 'invoices', (v: XmlNode) => toInvoice(v, config)],
    ['receipt', 'receipts', toReceipt],
  ] as const;
  await voucherKinds.reduce<Promise<void>>(
    (chain, [kind, file, map]) =>
      chain.then(async () => {
        // A year ahead keeps post-dated vouchers in, the way a sync read does.
        const raw = await tally.vouchersXml(kind, 0, since, new Date(Date.now() + 400 * 86_400_000));
        writeFileSync(join(dir, `${file}.xml`), raw);
        const vouchers = vouchersIn(raw);
        count += vouchers.length;
        writeFileSync(join(dir, `${file}.json`), JSON.stringify(readAll(vouchers, map), null, 2));
      }),
    Promise.resolve(),
  );
  const items = await tally.stockItems();
  const parties = await tally.ledgers(0);
  writeFileSync(join(dir, 'stock.json'), JSON.stringify({ items: readAll(items, toStockMaster), closing: items.map(toStock) }, null, 2));
  writeFileSync(join(dir, 'parties.json'), JSON.stringify(readAll(parties, toLedger), null, 2));
  writeFileSync(join(dir, 'import-dryrun.txt'), dryRun(parties[0], items[0]));
  return count;
}

// What the connector would write for one party, one stock item and a Sales Order between them; shown for the accountant, never sent.
function dryRun(party: XmlNode | undefined, item: XmlNode | undefined) {
  if (!party || !item) return 'Needs at least one party under Sundry Debtors and one stock item to show an example.\n';
  const ledger = toLedger(party);
  const stock = toStockMaster(item);
  const today = new Date().toISOString().slice(0, 10);
  return [
    '# A party ledger as the platform would alter it',
    ledgerXml('Alter', masterIdentity(party).name, { ...ledger, name: ledger.name, parent: 'Sundry Debtors', registrationType: ledger.gstin ? 'Regular' : 'Unregistered', creditDays: 30 }, '20170701'),
    '# A stock item as the platform would alter it',
    stockItemXml('Alter', stock.name, { name: stock.name, alias: stock.aliases[0] ?? '', partNo: '', sortNo: '', width: '', reorder: '', group: stock.group, category: '', unit: stock.unit, gstRate: stock.gstRate, hsn: '', rate: stock.prices.find((price) => !price.level)?.rate ?? 0, priceLevel: '', batchEnabled: stock.batchEnabled ?? false, description: stock.description }),
    '# A Sales Order as the platform would raise it for an approved order',
    salesOrderXml({
      ref: 'ORD-0000',
      date: today,
      dueDate: '',
      party: ledger.name,
      address: ledger.address ?? [],
      state: ledger.state ?? '',
      pin: ledger.pin ?? '',
      gstin: ledger.gstin ?? '',
      narration: 'Delivery: Ready Delivery | Transport: Sample Transport Co | Volume discount (2%): Rs. 200',
      transporter: 'Sample Transport Co',
      deliveryPlace: 'Sample delivery place',
      agent: 'Sample Agent',
      lines: [{ item: stock.name, qty: 100, unit: stock.unit || 'Mtr', rate: 100, amount: 10000 }],
      salesLedger: 'Sales Order',
      discountLedger: 'Trade Discount',
      cgstLedger: 'Output CGST',
      sgstLedger: 'Output SGST',
      igstLedger: 'Output IGST',
      discount: 0,
      cgst: 250,
      sgst: 250,
      igst: 0,
      total: 10500,
    }),
    '',
  ].join('\n\n');
}

// Which of two versions is newer, part by part, so 1.2.10 comes after 1.2.9.
function newer(candidate: string, current: string) {
  const parts = (value: string) => value.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const [a, b] = [parts(candidate), parts(current)];
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
}

const UPDATE_RETRY_MS = 2 * 60_000;
let lastUpdateTry = 0;

// The platform names the connector it runs with. A newer one is fetched, checked against its checksum, put in place of this
// file and started by Windows within the minute, so nobody has to be at the PC for a fix to arrive. A build that doesn't
// match its checksum is never used, and a failed try waits half an hour before the next.
async function updateTo(update: ConnectorHeartbeat['update'], force = false) {
  if (!update || !newer(update.version, pkg.version) || isSea() || (!force && Date.now() - lastUpdateTry < UPDATE_RETRY_MS)) return;
  const file = process.argv[1];
  if (!file?.endsWith('.cjs') || !update.url.startsWith('https://')) return;
  lastUpdateTry = Date.now();
  try {
    const response = await fetch(update.url, { signal: AbortSignal.timeout(120_000) });
    if (!response.ok) throw new Error(`the download answered ${response.status}`);
    const body = Buffer.from(await response.arrayBuffer());
    const sha256 = createHash('sha256').update(body).digest('hex');
    if (sha256 !== update.sha256.toLowerCase()) throw new Error(`the download's checksum ${sha256} isn't the platform's ${update.sha256}`);
    writeFileSync(`${file}.new`, body);
    renameSync(`${file}.new`, file);
    log(`Updated to ${update.version}; restarting on it`);
    process.exit(0);
  } catch (error_) {
    rmSync(`${file}.new`, { force: true });
    log(`Couldn't update to ${update.version}: ${error_ instanceof Error ? error_.message : String(error_)}; staying on ${pkg.version}`);
  }
}

async function runMonitorLoop(
  api: ApiClient,
  config: ConnectorConfig,
  state: { platformUrl?: string; lastSync: number; busyUntil: number },
  shutdown: ShutdownController,
): Promise<void> {
  if (shutdown.isShuttingDown) return;
  pruneLogs();
  try {
    await shutdown.track(async () => {
      if (shutdown.isShuttingDown) return;
      const { beat, discovery } = await checkIn(api, config, state.platformUrl);
      state.platformUrl = beat.url;
      await updateTo(beat.update);
      if (shutdown.isShuttingDown) return;
      const due = beat.autoSync && Date.now() - state.lastSync >= beat.intervalMinutes * 60_000;
      const round = await syncCompanies(api, config, beat, discovery, (company) => {
        if (company.commandId) log(`${company.tallyName}: sync requested from the platform`);
        if (company.commandId || due) return 'pull';
        return beat.autoSync ? 'watch' : 'none';
      });
      if (due) state.lastSync = Date.now();
      if (round.busy) state.busyUntil = Date.now() + BUSY_MS;
    });
  } catch (error_) {
    log(`Check-in failed: ${error_ instanceof Error ? error_.message : String(error_)}`);
  }
  if (shutdown.isShuttingDown) return;
  await shutdown.interruptibleSleep(Date.now() < state.busyUntil ? BUSY_CHECK_IN_MS : CHECK_IN_MS);
  return runMonitorLoop(api, config, state, shutdown);
}

// Checks in every half minute, or every few seconds while changes are moving: writes the platform's waiting changes at once, picks up what changed in Tally, and reads a company fully when the office presses "Sync now" or the auto-sync interval comes round.
async function run() {
  const config = configured();
  const dataDir = resolveDataDir(config);
  const lock = acquireInstanceLock('connector', dataDir);
  const shutdown = new ShutdownController();
  const handleShutdown = async () => {
    if (shutdown.isShuttingDown) return;
    shutdown.requestShutdown();
    log(`Received shutdown signal (in-flight: ${shutdown.inFlightCount}). Draining before exit...`);
    const drained = await shutdown.waitForIdle();
    lock.release();
    process.exit(drained ? 0 : 1);
  };
  process.once('SIGINT', () => { void handleShutdown(); });
  process.once('SIGTERM', () => { void handleShutdown(); });
  process.once('exit', () => lock.release());
  const api = apiFor(config);
  log(`Connector ${pkg.version} started; checking in with ${config.apiUrl}`);
  try {
    await runMonitorLoop(api, config, { lastSync: 0, busyUntil: 0 }, shutdown);
  } finally {
    lock.release();
  }
}

async function syncNow() {
  const config = configured();
  const dataDir = resolveDataDir(config);
  const lock = acquireInstanceLock('connector', dataDir);
  try {
    const api = apiFor(config);
    const { beat, discovery } = await checkIn(api, config);
    await updateTo(beat.update, true);
    if (!beat.companies.length) log('No company loaded in Tally is switched on in the platform yet.');
    return (await syncCompanies(api, config, beat, discovery, () => 'pull')).ok;
  } finally {
    lock.release();
  }
}

// Windows starts the connector at boot as SYSTEM; a start every minute, ignored while one runs, brings it back if it ever stops.
function install() {
  if (process.platform !== 'win32') throw new Error('install is for the Windows PC that runs TallyPrime.');
  // The task starts Node with the Windows certificate store, as the launcher does.
  const [command, ...rest] = isSea() ? [process.execPath] : [process.execPath, '--use-system-ca', '--max-old-space-size=4096', process.argv[1]!];
  const argumentsXml = xml([...rest.map((a) => `"${a}"`), 'run'].join(' '));
  const now = new Date();
  const since = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 19);
  const task = `<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.4" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo><Description>Syncs TallyPrime with the Centuary platform.</Description></RegistrationInfo>
  <Triggers>
    <BootTrigger><Enabled>true</Enabled><Delay>PT1M</Delay></BootTrigger>
    <TimeTrigger><StartBoundary>${since}</StartBoundary><Repetition><Interval>PT1M</Interval></Repetition><Enabled>true</Enabled></TimeTrigger>
  </Triggers>
  <Principals><Principal id="Author"><UserId>S-1-5-18</UserId><RunLevel>HighestAvailable</RunLevel></Principal></Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <ExecutionTimeLimit>PT0S</ExecutionTimeLimit>
    <StartWhenAvailable>true</StartWhenAvailable>
  </Settings>
  <Actions Context="Author"><Exec><Command>${xml(`"${command}"`)}</Command><Arguments>${argumentsXml}</Arguments><WorkingDirectory>${xml(home)}</WorkingDirectory></Exec></Actions>
</Task>`;
  end();
  const file = join(tmpdir(), 'centuary-tally-connector-task.xml');
  writeFileSync(file, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(task, 'utf16le')]));
  runSchtasks(['/Create', '/TN', TASK, '/XML', file, '/F'], 'inherit');
  runSchtasks(['/Run', '/TN', TASK], 'inherit');
  rmSync(file, { force: true });
  log(`Installed: "${TASK}" starts with Windows and is running now. Logs are in ${join(home, 'logs')}.`);
}

// Stops the running connector, if any, so a reinstall starts on the new version.
function end() {
  try {
    runSchtasks(['/End', '/TN', TASK], 'ignore');
  } catch {
    // Not installed or not running just now.
  }
}

function uninstall() {
  if (process.platform !== 'win32') throw new Error('uninstall is for the Windows PC that runs TallyPrime.');
  end();
  runSchtasks(['/Delete', '/TN', TASK, '/F'], 'inherit');
  log(`Removed "${TASK}". Settings and logs stay in ${home}.`);
}

function resolveV2Targets(config: ConnectorConfig) {
  if (!config.apiUrl) {
    throw new Error('[Startup Error] "apiUrl" is required in connector configuration.');
  }
  const targets =
    config.companies && config.companies.length > 0
      ? config.companies
      : [{ companyId: config.companyId ?? '', key: config.key ?? '', expectedCompany: config.expectedCompany ?? '' }];
  for (const t of targets) {
    if (!t.key) throw new Error('[Startup Error] "key" (connector token) is required in connector configuration.');
    if (!t.companyId) throw new Error('[Startup Error] "companyId" is required in connector configuration for v2 sync.');
    if (!t.expectedCompany) throw new Error('[Startup Error] "expectedCompany" is required in connector configuration for v2 sync.');
  }
  return targets;
}

async function runV2Loop(
  clients: Array<{ companyId: string; expectedCompany: string; api: ApiClient; tally: TallyClient }>,
  config: ConnectorConfig,
  logger: RollingLogger,
  state: { cycleNum: number; shutdown: ShutdownController },
): Promise<void> {
  if (state.shutdown.isShuttingDown) return;
  state.cycleNum++;
  const cycleNum = state.cycleNum;
  let anyClaimed = false;
  await clients.reduce<Promise<void>>(
    (chain, client) =>
      chain.then(async () => {
        if (state.shutdown.isShuttingDown) return;
        try {
          const res = await runV2SyncCycle(client.api, client.tally, {
            batchSize: config.batchSize || 20,
            expectedCompany: client.expectedCompany,
            mappingPath: config.mappingPath,
            shutdown: state.shutdown,
            logger,
          });
          if (res.claimedCount > 0) anyClaimed = true;
          logCycleHeartbeat(
            {
              cycleNum,
              readiness: res.readinessOk,
              reason: res.notReadyReason,
              claimed: res.claimedCount,
              synced: res.syncedCount,
              needsReview: res.needsReviewCount,
              transientFail: res.transientFailureCount,
            },
            logger,
          );
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          logger.error(`[SyncV2] Error in sync cycle #${cycleNum} (${client.expectedCompany}): ${msg}`);
        }
      }),
    Promise.resolve(),
  );

  if (state.shutdown.isShuttingDown) return;
  const busySleepMs = config.pollIntervalMs && config.pollIntervalMs < 2000 ? config.pollIntervalMs : 2000;
  const idleSleepMs = config.pollIntervalMs || 10_000;
  await state.shutdown.interruptibleSleep(anyClaimed ? busySleepMs : idleSleepMs);
  return runV2Loop(clients, config, logger, state);
}

async function runV2(customConfigPath?: string) {
  const config = loadConfig(customConfigPath);
  const targets = resolveV2Targets(config);
  const dataDir = resolveDataDir(config);
  const lockKey = targets.length === 1 ? targets[0]!.companyId : 'multi-company';
  const lock = acquireInstanceLock(lockKey, dataDir);
  const logger = new RollingLogger({ logDir: config.logDir || join(dataDir, 'logs') });
  logger.info(`Starting Centuary Tally Connector v2 (PID ${process.pid}) for ${targets.length} company(s)`);

  const clients = targets.map((t) => {
    checkTokenExpiry(t.key, logger);
    const storagePath = join(dataDir, targets.length === 1 ? 'pending-results.json' : `pending-results-${t.companyId}.json`);
    return {
      companyId: t.companyId,
      expectedCompany: t.expectedCompany,
      api: new ApiClient(config.apiUrl, t.key, agent, config.apiRetryBudgetMs, storagePath),
      tally: new TallyClient(config.tallyUrl || LOCAL_TALLY, t.expectedCompany),
    };
  });

  const state = { cycleNum: 0, shutdown: new ShutdownController() };
  const handleShutdown = async () => {
    if (state.shutdown.isShuttingDown) return;
    state.shutdown.requestShutdown();
    logger.info(`Received shutdown signal (in-flight: ${state.shutdown.inFlightCount}). Draining before exit...`);
    const drained = await state.shutdown.waitForIdle();
    logger.info(drained ? 'Graceful drain complete. Releasing lock and exiting...' : 'Shutdown drain timed out. Releasing lock and exiting...');
    lock.release();
    process.exit(drained ? 0 : 1);
  };

  process.once('SIGINT', () => { void handleShutdown(); });
  process.once('SIGTERM', () => { void handleShutdown(); });

  try {
    await runV2Loop(clients, config, logger, state);
  } finally {
    lock.release();
  }
}

const HELP = `Centuary Tally Connector ${pkg.version}

  setup            Enter the Centuary platform address, connector key and TallyPrime address
  check            Test the connection to TallyPrime and to the Centuary platform, company by company
  export-samples   Save each company's recent vouchers, parties and stock for Centuary to check (add a number of days, default 7)
  sync             Write waiting changes and read every synced company now
  run              Keep syncing (starts legacy mode by default, or v2 if mode="v2" in config)
  run-v2           Explicitly run v2 outbox polling engine with rolling logs and instance lock
  verify-tally     Run pre-flight verification tool against test company (add --write for write tests)
  install          Start the connector with Windows and run it now (run as administrator)
  uninstall        Stop starting it with Windows
  version          Show the version

Options:
  --config <path>  Explicit path to connector.json configuration file
  --write          Enable write verification in verify-tally mode
  --report <path>  Custom output path for verify-tally report`;

async function main() {
  const rawArgs = process.argv.slice(2);
  const command = rawArgs[0] || '';

  // Extract --config <path> if passed
  let configPath: string | undefined;
  const cfgIdx = rawArgs.indexOf('--config');
  if (cfgIdx !== -1 && rawArgs[cfgIdx + 1]) {
    configPath = rawArgs[cfgIdx + 1];
  }

  const done = (ok: boolean) => (ok ? undefined : process.exit(1));
  switch (command) {
    case '': {
      const cfg = loadConfig(configPath);
      if (cfg.mode === 'v2') return runV2(configPath);
      return cfg.key ? run() : done(await setup());
    }
    case 'setup':
      return done(await setup());
    case 'check':
      return done(await check());
    case 'export-samples':
      return exportSamples(Number(rawArgs[1]) || 7);
    case 'sync':
      return done(await syncNow());
    case 'run': {
      const cfg = loadConfig(configPath);
      return cfg.mode === 'v2' ? runV2(configPath) : run();
    }
    case 'run-v2':
      return runV2(configPath);
    case 'verify-tally': {
      const cfg = loadConfig(configPath);
      const isWrite = rawArgs.includes('--write');
      const repIdx = rawArgs.indexOf('--report');
      const reportPath = repIdx !== -1 && rawArgs[repIdx + 1] ? rawArgs[repIdx + 1] : undefined;
      const rep = await runVerifyTally(cfg, { write: isWrite, reportPath });
      return done(rep.passed);
    }
    case 'install':
      return install();
    case 'uninstall':
      return uninstall();
    case 'version':
      return console.log(pkg.version);
    default:
      console.log(HELP);
  }
}

main().catch((error_: unknown) => {
  log(`Stopped: ${error_ instanceof Error ? error_.message : String(error_)}`);
  process.exit(1);
});
