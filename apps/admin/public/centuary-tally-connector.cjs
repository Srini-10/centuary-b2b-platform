"use strict";

// src/main.ts
var import_node_child_process = require("node:child_process");
var import_node_crypto4 = require("node:crypto");
var import_node_fs8 = require("node:fs");
var import_node_os2 = require("node:os");
var import_node_path8 = require("node:path");
var import_promises = require("node:readline/promises");
var import_node_sea2 = require("node:sea");

// package.json
var package_default = {
  name: "@cz/tally-connector",
  version: "1.2.73",
  private: true,
  type: "module",
  scripts: {
    build: "esbuild src/main.ts --bundle --platform=node --target=node24 --format=cjs --outfile=dist/centuary-tally-connector.cjs",
    lint: "eslint .",
    package: "pnpm build && rm -rf release && mkdir -p release && cp dist/centuary-tally-connector.cjs centuary-tally-connector.cmd README.md release/ && curl -fsSL -o release/node.exe https://nodejs.org/dist/latest-v24.x/win-x64/node.exe",
    typecheck: "tsc --noEmit",
    test: "node --test src/*.test.ts"
  },
  devDependencies: {
    "@cz/config": "workspace:*",
    "@cz/contracts": "workspace:*",
    "@types/node": "catalog:",
    esbuild: "catalog:",
    eslint: "catalog:",
    typescript: "catalog:"
  }
};

// src/api-client.ts
var import_node_crypto = require("node:crypto");
var import_node_fs2 = require("node:fs");
var import_node_path2 = require("node:path");

// src/config.ts
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");
var import_node_sea = require("node:sea");
var home = process.env.CZ_CONNECTOR_HOME ?? (0, import_node_path.dirname)((0, import_node_sea.isSea)() ? process.execPath : process.argv[1] ?? process.cwd());
var file = (0, import_node_path.join)(home, "connector.json");
var backupFile = (0, import_node_path.join)(home, "connector.backup.json");
function resolveDataDir(config) {
  if (config?.dataDir) {
    if (!(0, import_node_fs.existsSync)(config.dataDir)) (0, import_node_fs.mkdirSync)(config.dataDir, { recursive: true });
    return config.dataDir;
  }
  const envDir = process.env.CZ_CONNECTOR_DATA_DIR || process.env.CZ_CONNECTOR_HOME;
  if (envDir) {
    if (!(0, import_node_fs.existsSync)(envDir)) (0, import_node_fs.mkdirSync)(envDir, { recursive: true });
    return envDir;
  }
  if (process.platform === "win32") {
    const programData = process.env.ProgramData || process.env.ALLUSERSPROFILE || String.raw`C:\ProgramData`;
    const winDataDir = (0, import_node_path.join)(programData, "Centuary");
    try {
      if (!(0, import_node_fs.existsSync)(winDataDir)) (0, import_node_fs.mkdirSync)(winDataDir, { recursive: true });
      return winDataDir;
    } catch {
    }
  }
  if (!(0, import_node_fs.existsSync)(home)) {
    try {
      (0, import_node_fs.mkdirSync)(home, { recursive: true });
    } catch {
    }
  }
  return home;
}
function fallbackFiles() {
  const paths = [backupFile];
  if (process.platform === "win32") {
    const programData = process.env.ProgramData || process.env.ALLUSERSPROFILE || String.raw`C:\ProgramData`;
    paths.push((0, import_node_path.join)(programData, "Centuary", "connector.json"));
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) paths.push((0, import_node_path.join)(localAppData, "Centuary", "connector.json"));
    const appData = process.env.APPDATA;
    if (appData) paths.push((0, import_node_path.join)(appData, "Centuary", "connector.json"));
  }
  return paths;
}
var DEFAULTS = {
  apiUrl: "",
  key: "",
  tallyUrl: "",
  ledgers: { cgst: "cgst", sgst: "sgst|utgst", igst: "igst", discount: "discount|rebate|scheme|cash\\s*less", roundOff: "round" },
  orderRef: String.raw`(?:\b\d+\/\d{2}-\d{2}\b|ORD-?\d+)`,
  mode: "legacy"
};
function stripTrailingSlash(url) {
  let end2 = url.length;
  while (end2 > 0 && url[end2 - 1] === "/") {
    end2--;
  }
  return url.slice(0, end2);
}
function readJsonFile(path) {
  try {
    if ((0, import_node_fs.existsSync)(path)) {
      const content = (0, import_node_fs.readFileSync)(path, "utf8").trim();
      if (content) return JSON.parse(content);
    }
  } catch {
  }
  return null;
}
function restoreSavedFromFallbacks(saved) {
  for (const fallback of fallbackFiles()) {
    const candidate = readJsonFile(fallback);
    if (candidate && (candidate.apiUrl || candidate.key)) {
      const merged = { ...candidate, ...saved };
      try {
        (0, import_node_fs.mkdirSync)(home, { recursive: true });
        (0, import_node_fs.writeFileSync)(file, `${JSON.stringify(merged, null, 2)}
`);
      } catch {
      }
      return merged;
    }
  }
  return saved;
}
function loadConfig(customPath) {
  const targetFile = customPath || process.env.CONNECTOR_CONFIG || file;
  let saved = readJsonFile(targetFile);
  if (!customPath && !saved?.apiUrl && !saved?.key) {
    saved = restoreSavedFromFallbacks(saved);
  }
  const cleanSaved = saved ? { ...saved } : void 0;
  if (cleanSaved) delete cleanSaved.company;
  const ledgers = cleanSaved?.ledgers ? { ...DEFAULTS.ledgers, ...cleanSaved.ledgers } : { ...DEFAULTS.ledgers };
  const savedRef = typeof cleanSaved?.orderRef === "string" ? cleanSaved.orderRef.trim() : "";
  const orderRef = savedRef?.includes("/") ? savedRef : DEFAULTS.orderRef;
  const config = {
    ...DEFAULTS,
    ...cleanSaved,
    ledgers,
    orderRef
  };
  return {
    ...config,
    apiUrl: stripTrailingSlash(process.env.CZ_API_URL ?? config.apiUrl),
    key: process.env.CZ_CONNECTOR_KEY ?? config.key,
    tallyUrl: stripTrailingSlash(process.env.TALLY_URL ?? config.tallyUrl)
  };
}
function saveConfig(config) {
  (0, import_node_fs.mkdirSync)(home, { recursive: true });
  const payload = `${JSON.stringify(config, null, 2)}
`;
  (0, import_node_fs.writeFileSync)(file, payload);
  try {
    (0, import_node_fs.writeFileSync)(backupFile, payload);
  } catch {
  }
  if (process.platform === "win32") {
    for (const fallback of fallbackFiles().slice(1)) {
      try {
        (0, import_node_fs.mkdirSync)((0, import_node_path.dirname)(fallback), { recursive: true });
        (0, import_node_fs.writeFileSync)(fallback, payload);
      } catch {
      }
    }
  }
  return file;
}

// src/api-client.ts
function unreachable(failure) {
  const cause = failure.cause;
  const code = cause?.code ?? failure.name;
  if (code === "ENOTFOUND" || code === "EAI_AGAIN") return "the address was not found; check the platform address and the internet connection";
  if (code === "ECONNREFUSED") return "the connection was refused";
  if (code === "TimeoutError" || code === "ETIMEDOUT" || code === "UND_ERR_CONNECT_TIMEOUT") return "no answer in time; a firewall or proxy may be blocking outgoing HTTPS";
  if (/CERT|SSL|TLS|SELF_SIGNED/i.test(code)) return `the platform's security certificate was not accepted (${code}); an antivirus or proxy that inspects HTTPS may be in the way`;
  return cause?.message ?? failure.message;
}
var ApiError = class extends Error {
  status;
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
var ApiClient = class {
  base;
  key;
  agent;
  retryBudgetMs;
  storagePath;
  pendingResults = [];
  constructor(base, key, agent2, retryBudgetMs = 6e4, storagePath) {
    this.base = base;
    this.key = key;
    this.agent = agent2;
    this.retryBudgetMs = retryBudgetMs;
    this.storagePath = storagePath ?? (0, import_node_path2.join)(resolveDataDir(), "pending-results.json");
    this.loadPendingResults();
  }
  renameCorruptPendingFile(reason) {
    console.warn(`[ApiClient] Pending results file at ${this.storagePath} ${reason}. Renaming to .corrupt and starting clean.`);
    try {
      (0, import_node_fs2.renameSync)(this.storagePath, `${this.storagePath}.corrupt`);
    } catch {
    }
  }
  loadPendingResults() {
    if (!this.storagePath) return;
    try {
      if (!(0, import_node_fs2.existsSync)(this.storagePath)) return;
      const trimmed = (0, import_node_fs2.readFileSync)(this.storagePath, "utf8").trim();
      if (!trimmed) {
        this.renameCorruptPendingFile("is empty");
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(trimmed);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.renameCorruptPendingFile(`is invalid/truncated (${msg})`);
        return;
      }
      if (!Array.isArray(parsed)) {
        this.renameCorruptPendingFile("does not contain a JSON array");
        return;
      }
      const now = Date.now();
      const FIVE_MINUTES_MS = 5 * 60 * 1e3;
      this.pendingResults = parsed.filter(
        (p) => Boolean(p && typeof p === "object" && "result" in p && "createdAt" in p && typeof p.createdAt === "number" && now - p.createdAt <= FIVE_MINUTES_MS)
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[ApiClient] Unexpected error reading pending results from ${this.storagePath} (${msg}). Renaming to .corrupt and starting clean.`);
      try {
        (0, import_node_fs2.renameSync)(this.storagePath, `${this.storagePath}.corrupt`);
      } catch {
      }
    }
  }
  savePendingResults() {
    if (!this.storagePath) return;
    try {
      if (this.pendingResults.length === 0) {
        if ((0, import_node_fs2.existsSync)(this.storagePath)) {
          (0, import_node_fs2.unlinkSync)(this.storagePath);
        }
      } else {
        const dir = (0, import_node_path2.dirname)(this.storagePath);
        if (!(0, import_node_fs2.existsSync)(dir)) (0, import_node_fs2.mkdirSync)(dir, { recursive: true });
        const tempPath = `${this.storagePath}.tmp.${process.pid}.${Date.now()}`;
        (0, import_node_fs2.writeFileSync)(tempPath, `${JSON.stringify(this.pendingResults, null, 2)}
`, "utf8");
        (0, import_node_fs2.renameSync)(tempPath, this.storagePath);
      }
    } catch {
    }
  }
  setRetryBudgetMs(budgetMs) {
    this.retryBudgetMs = budgetMs;
  }
  getPendingResultsCount() {
    return this.pendingResults.length;
  }
  heartbeat(input) {
    return this.call("POST", "/v1/connector/tally/heartbeat", input);
  }
  startRun(input) {
    return this.call("POST", "/v1/connector/tally/runs", input);
  }
  progress(runId, input) {
    return this.call("PUT", `/v1/connector/tally/runs/${runId}`, input);
  }
  finish(runId, input) {
    return this.call("POST", `/v1/connector/tally/runs/${runId}/finish`, input);
  }
  // The names of the sales and bank ledgers, for the platform's dropdowns.
  lists(input) {
    return this.call("POST", "/v1/connector/tally/lists", input);
  }
  invoices(runId, vouchers) {
    return this.call("POST", "/v1/connector/tally/invoices", { runId, vouchers });
  }
  salesOrders(runId, vouchers) {
    return this.call("POST", "/v1/connector/tally/sales-orders", { runId, vouchers });
  }
  deliveryNotes(runId, vouchers) {
    return this.call("POST", "/v1/connector/tally/delivery-notes", { runId, vouchers });
  }
  receipts(runId, vouchers) {
    return this.call("POST", "/v1/connector/tally/receipts", { runId, vouchers });
  }
  present(input) {
    return this.call("POST", "/v1/connector/tally/present", input);
  }
  stock(runId, items) {
    return this.call("POST", "/v1/connector/tally/stock", { runId, items });
  }
  ledgers(runId, ledgers) {
    return this.call("POST", "/v1/connector/tally/ledgers", { runId, ledgers });
  }
  stockGroups(runId, groups) {
    return this.call("POST", "/v1/connector/tally/stock-groups", { runId, groups });
  }
  stockCategories(runId, categories) {
    return this.call("POST", "/v1/connector/tally/stock-categories", { runId, categories });
  }
  stockItems(runId, items) {
    return this.call("POST", "/v1/connector/tally/stock-items", { runId, items });
  }
  // The platform's waiting changes for the run's company, and what became of each one.
  pick(runId, limit) {
    return this.call("POST", "/v1/connector/tally/outbox/pick", { runId, limit });
  }
  ack(runId, results) {
    return this.call("POST", "/v1/connector/tally/outbox/ack", { runId, results });
  }
  error(runId, ref, message) {
    return this.call("POST", "/v1/connector/tally/errors", { runId, ref: ref.slice(0, 80), message: message.slice(0, 500) });
  }
  issueV2Token(companyId) {
    return this.call("POST", "/v1/connector/tally/v2-token", { companyId });
  }
  removePendingResult(outboxId) {
    const idx = this.pendingResults.findIndex((p) => p.result.outboxId === outboxId);
    if (idx >= 0) {
      this.pendingResults.splice(idx, 1);
      this.savePendingResults();
    }
  }
  claimOutbox(batchSize = 20) {
    return this.call("POST", "/v1/connector/tally/outbox/claim", { batchSize });
  }
  queuePendingResult(result) {
    const existingIdx = this.pendingResults.findIndex((p) => p.result.outboxId === result.outboxId);
    const existingEntry = this.pendingResults[existingIdx];
    if (existingEntry) {
      this.pendingResults[existingIdx] = {
        result,
        createdAt: existingEntry.createdAt
      };
    } else {
      this.pendingResults.push({ result, createdAt: Date.now() });
    }
    this.savePendingResults();
  }
  computeRetryDelay(currentBaseDelay) {
    const jitter = 0.8 + (0, import_node_crypto.randomInt)(0, 400) / 1e3;
    return {
      delay: Math.round(currentBaseDelay * jitter),
      nextBaseDelay: Math.min(currentBaseDelay * 2, 8e3)
    };
  }
  async sendOutboxResultAttempt(result, attempt, currentBaseDelay, startTime, logger) {
    try {
      const response = await this.call(
        "POST",
        "/v1/connector/tally/outbox/result",
        result
      );
      this.removePendingResult(result.outboxId);
      return response;
    } catch (err) {
      const isTransient = !(err instanceof ApiError) || err.status === 429 || err.status >= 500 && err.status <= 599;
      if (err instanceof ApiError && err.status === 409 || !isTransient) {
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
      await new Promise((resolve5) => setTimeout(resolve5, delay));
      return this.sendOutboxResultAttempt(result, nextAttempt, nextBaseDelay, startTime, logger);
    }
  }
  async reportOutboxResult(result, logger) {
    return this.sendOutboxResultAttempt(result, 0, 500, Date.now(), logger);
  }
  async flushPendingResults(logger) {
    if (this.pendingResults.length === 0) return;
    const now = Date.now();
    const FIVE_MINUTES_MS = 5 * 60 * 1e3;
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
      (chain, entry) => chain.then(async () => {
        try {
          await this.reportOutboxResult(entry.result, logger);
          logger?.info?.(`[ApiClient] Successfully flushed pending result for outbox ${entry.result.outboxId} (status=${entry.result.status})`);
        } catch (err) {
          if (err instanceof ApiError && err.status === 409) {
            logger?.warn?.(`[ApiClient] Outbox lease lost (409) for pending result ${entry.result.outboxId}. Dropped.`);
          } else {
            const msg = err instanceof Error ? err.message : String(err);
            logger?.warn?.(`[ApiClient] Could not flush pending result for ${entry.result.outboxId}: ${msg}`);
          }
        }
      }),
      Promise.resolve()
    );
  }
  postMasterCache(input) {
    return this.call(
      "POST",
      "/v1/connector/tally/master-cache",
      input
    );
  }
  postReconciliation(input) {
    return this.call(
      "POST",
      "/v1/connector/tally/reconciliation",
      input
    );
  }
  async call(method, path, body) {
    const response = await fetch(`${this.base}${path}`, {
      method,
      headers: { authorization: `Bearer ${this.key}`, "content-type": "application/json", "user-agent": this.agent },
      body: body === void 0 ? void 0 : JSON.stringify(body),
      signal: AbortSignal.timeout(6e4)
    }).catch((error_) => {
      throw new Error(unreachable(error_));
    });
    if (!response.ok) {
      const problem = await response.json().catch(() => null);
      if (response.status === 401) {
        throw new ApiError(
          401,
          `Authentication failed (401 Unauthorized): The connector token is invalid or expired. Please request a new connector token from CPM Admin. (${problem?.detail ?? problem?.title ?? ""})`.trim()
        );
      }
      throw new ApiError(response.status, problem?.detail ?? problem?.title ?? `The platform answered ${response.status}`);
    }
    return response.status === 204 ? void 0 : await response.json();
  }
};

// src/item-labels.ts
var import_node_fs3 = require("node:fs");
var import_node_path3 = require("node:path");

// src/xml.ts
var TOKEN = /<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([\w.:-]+)(?=[>\s])([^>]*)>|([^<]+)/g;
var ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
var decode = (value) => value.replaceAll(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, code) => {
  if (!code.startsWith("#")) return ENTITIES[code.toLowerCase()] ?? whole;
  const point = code[1]?.toLowerCase() === "x" ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
  return Number.isFinite(point) ? String.fromCodePoint(point) : whole;
});
function skipWs(text2, pos) {
  let i = pos;
  while (i < text2.length && (text2.codePointAt(i) ?? 0) <= 32) i++;
  return i;
}
function readAttrValue(attrText, start) {
  const quote = attrText[start];
  if (quote !== '"' && quote !== "'") return null;
  let i = start + 1;
  while (i < attrText.length && attrText[i] !== quote) i++;
  const value = decode(attrText.slice(start + 1, i));
  return { value, next: i < attrText.length ? i + 1 : i };
}
function parseAttrs(attrText) {
  const attrs2 = {};
  if (!attrText) return attrs2;
  let i = 0;
  const len = attrText.length;
  while (i < len) {
    i = skipWs(attrText, i);
    if (i >= len) break;
    const nameStart = i;
    while (i < len && attrText[i] !== "=" && (attrText.codePointAt(i) ?? 0) > 32) i++;
    const name = attrText.slice(nameStart, i);
    i = skipWs(attrText, i);
    if (i >= len || attrText[i] !== "=") break;
    i = skipWs(attrText, i + 1);
    if (i >= len) break;
    const parsed = readAttrValue(attrText, i);
    if (parsed) {
      attrs2[name] = parsed.value;
      i = parsed.next;
    }
  }
  return attrs2;
}
function stripCommentsAndPI(xml2) {
  return xml2.replaceAll(/<!--[\s\S]*?-->/g, "").replaceAll(/<\?[\s\S]*?\?>/g, "");
}
function clean(xml2) {
  const stripped = stripCommentsAndPI(xml2);
  const refs = stripped.replaceAll(/&#(?:x0*[0-8bcef]|x0*1[0-9a-f]|0*(?:[0-8]|1[124-9]|2\d|3[01]));/gi, "");
  return refs.replaceAll(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
}
function handleNodeMatch(stack, match) {
  const [, cdata, closing, name, rawAttrs, text2] = match;
  const parent = stack.at(-1);
  if (cdata !== void 0) {
    parent.text += cdata;
    return;
  }
  if (text2 !== void 0) {
    parent.text += decode(text2);
    return;
  }
  if (!name) return;
  if (closing) {
    if (stack.length > 1 && parent.name === name) stack.pop();
    return;
  }
  const isSelfClosing = rawAttrs ? rawAttrs.trimEnd().endsWith("/") : false;
  const attrContent = isSelfClosing && rawAttrs ? rawAttrs.trimEnd().slice(0, -1) : rawAttrs ?? "";
  const node = { name, attrs: parseAttrs(attrContent), children: [], text: "" };
  parent.children.push(node);
  if (!isSelfClosing) stack.push(node);
}
function parseXml(xml2) {
  const root = { name: "#root", attrs: {}, children: [], text: "" };
  const stack = [root];
  for (const match of clean(xml2).matchAll(TOKEN)) {
    handleNodeMatch(stack, match);
  }
  return root;
}
var child = (node, name) => node?.children.find((c) => c.name === name);
var all = (node, name) => node?.children.filter((c) => c.name === name) ?? [];
var text = (node, name) => child(node, name)?.text.trim() ?? "";
function find(node, name, found = []) {
  for (const c of node.children) {
    if (c.name === name) found.push(c);
    else find(c, name, found);
  }
  return found;
}

// src/item-prices.ts
var bare = (name) => name.replace(/\.LIST$/i, "");
var isRateList = (name) => /pricelist$/i.test(bare(name));
var isCostList = (name) => /costlist$/i.test(bare(name));
var day = (value) => /^\d{8}$/.test(value) ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}` : value.slice(0, 10);
var num = (value) => Number.parseFloat(value.replaceAll(",", "").replaceAll("(-)", "-")) || 0;
var rateOf = (value) => {
  const [rate, unit = ""] = value.split("/");
  return { rate: num(rate ?? ""), unit: unit.trim() };
};
var first = (node, names) => node?.children.find((c) => names.includes(c.name));
var listsOf = (node, names) => node.children.filter((c) => names.includes(c.name));
var LEVEL_LISTS = ["PRICELEVELLIST.LIST", "PRICELIST.LIST"];
var LEVEL_NAMES = ["PRICELEVEL", "NAME"];
var DATE_NAMES = ["DATE", "FROMDATE"];
function collectRateListPrices(list, found) {
  const date = day(text(list, "DATE") || text(list, "FROMDATE"));
  const level = text(list, "PRICELEVEL");
  const slabs = listsOf(list, LEVEL_LISTS);
  if (!slabs.length) {
    const { rate, unit } = rateOf(text(list, "RATE"));
    if (rate > 0) found.push({ level, rate, unit, from: 0, to: 0, date });
    return;
  }
  for (const entry of slabs) {
    const { rate, unit } = rateOf(text(entry, "RATE"));
    if (rate > 0) {
      found.push({ level, rate, unit, from: num(text(entry, "STARTINGFROM")), to: num(text(entry, "ENDINGAT")), date });
    }
  }
}
function itemPrices(item) {
  const found = [];
  for (const list of item.children.filter((c) => isRateList(c.name) && !isCostList(c.name))) {
    collectRateListPrices(list, found);
  }
  if (!found.length) {
    const rawRate = text(item, "OPENINGRATE") || text(item, "BASICRATEOFSALE") || text(item, "RATE");
    if (rawRate) {
      const { rate, unit } = rateOf(rawRate);
      if (rate > 0) found.push({ level: "", rate, unit, from: 0, to: 0, date: "" });
    }
  }
  return found.slice(0, 50);
}
function collectItemPriceShape(item, shape) {
  for (const list of item.children.filter((c) => isRateList(c.name) && !isCostList(c.name))) {
    const date = first(list, DATE_NAMES)?.name ?? "DATE";
    const name = first(list, LEVEL_NAMES);
    const rate = first(list, ["RATE"]);
    if (!name) {
      if (rate && !shape.standard) shape.standard = { list: list.name, date, rate: rate.name };
      continue;
    }
    const inside = listsOf(list, LEVEL_LISTS)[0];
    const levelRate = first(inside, ["RATE"]) ?? (inside ? void 0 : rate);
    if (levelRate && !shape.level) shape.level = { list: list.name, date, name: name.name, slab: inside?.name ?? list.name, rate: levelRate.name };
  }
}
function priceShape(items) {
  const shape = {};
  for (const item of items) {
    collectItemPriceShape(item, shape);
    if (shape.standard && shape.level) break;
  }
  return shape;
}
function priceXml(shape, rate, unit, level, isoDay) {
  if (rate <= 0) return "";
  const date = isoDay.replaceAll("-", "").slice(0, 8);
  const unitSuffix = unit.trim() ? `/${unit.trim()}` : "";
  const value = `${rate.toFixed(2)}${unitSuffix}`;
  if (level.trim()) {
    const l = shape?.level ?? { list: "FULLPRICELIST.LIST", date: "DATE", name: "PRICELEVEL", slab: "PRICELEVELLIST.LIST", rate: "RATE" };
    return `<${l.list}><${l.date}>${date}</${l.date}><${l.name}>${level.trim()}</${l.name}><${l.slab}><${l.rate}>${value}</${l.rate}></${l.slab}></${l.list}>`;
  }
  const s = shape?.standard ?? { list: "STANDARDPRICELIST.LIST", date: "DATE", rate: "RATE" };
  return `<${s.list}><${s.date}>${date}</${s.date}><${s.rate}>${value}</${s.rate}></${s.list}>`;
}

// src/item-labels.ts
var esc = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
var DEFAULT_ITEM_LABELS = {
  sortNo: ["Sort No", "Sort Number"],
  width: ["Dimension", "Dimensions", "Width"],
  reorder: ["Re-order Level", "Reorder Level", "Re Order Level", "Re-order Qty", "ReorderBase", "REORDERBASE", "REORDERLEVEL", "$$ReorderLevel"]
};
var labelsFor = (sent) => ({
  sortNo: sent?.sortNo?.length ? sent.sortNo : DEFAULT_ITEM_LABELS.sortNo,
  width: sent?.width?.length ? sent.width : DEFAULT_ITEM_LABELS.width,
  reorder: sent?.reorder?.length ? sent.reorder : DEFAULT_ITEM_LABELS.reorder
});
var plain = (label) => label.toLowerCase().replace(/[^a-z0-9]/g, "");
var firstText = (node) => node.text.trim() || node.children.map(firstText).find(Boolean) || "";
function fieldOf(labels, loose, ...candidates) {
  const keys = candidates.map(plain).filter(Boolean);
  return Object.keys(labels).find(
    (field) => labels[field].some((wanted) => {
      const want = plain(wanted);
      return want.length > 0 && keys.some((key) => key === want || loose && key.length > want.length && key.includes(want));
    })
  );
}
var bare2 = (name) => name.replace(/\.LIST$/, "");
function readReorderFromLists(item) {
  for (const listName of ["REORDERBASE.LIST", "REORDERLEVEL.LIST"]) {
    const list = item.children.find((c) => c.name === listName);
    if (!list) continue;
    const rNode = list.children.find((c) => c.name === "REORDERLEVEL" || c.name === "REORDERQTY") ?? list.children[0];
    if (rNode?.text.trim()) {
      return {
        value: rNode.text.trim(),
        shape: { list: list.name, listAttrs: list.attrs, value: rNode.name, valueAttrs: rNode.attrs }
      };
    }
  }
  return null;
}
function labelledValues(item, labels) {
  const out = { values: {}, shapes: {} };
  for (const node of item.children) {
    const isList = node.name.endsWith(".LIST");
    const field = fieldOf(labels, true, node.attrs.DESC ?? "") ?? fieldOf(labels, false, bare2(node.name), bare2(node.name).replace(/^UDF:/, ""));
    if (!field || out.values[field]) continue;
    const inner = isList ? node.children[0] : void 0;
    const value = (inner ? firstText(inner) : node.text).trim();
    if (isList && inner) out.shapes[field] = { list: node.name, listAttrs: node.attrs, value: inner.name, valueAttrs: inner.attrs };
    if (value) out.values[field] = value;
  }
  if (!out.values.reorder) {
    const reorder = readReorderFromLists(item);
    if (reorder) {
      out.values.reorder = reorder.value;
      out.shapes.reorder = reorder.shape;
    }
  }
  return out;
}
var stockMastersEnvelope = (company, type = "Stock Items") => {
  const companyTag = company ? `<SVCURRENTCOMPANY>${esc(company)}</SVCURRENTCOMPANY>` : "";
  return `<ENVELOPE><HEADER><TALLYREQUEST>Export Data</TALLYREQUEST></HEADER><BODY><EXPORTDATA><REQUESTDESC><REPORTNAME>List of Accounts</REPORTNAME><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>${companyTag}<ACCOUNTTYPE>${type}</ACCOUNTTYPE></STATICVARIABLES></REQUESTDESC></EXPORTDATA></BODY></ENVELOPE>`;
};
var MAX_SEEN = 200;
function fieldsSeen(items) {
  const seen = /* @__PURE__ */ new Map();
  const walk = (node, path, depth) => {
    for (const c of node.children) {
      const desc = c.attrs.DESC ? ` [${c.attrs.DESC.replaceAll("`", "")}]` : "";
      const prefix = path ? `${path}/` : "";
      const here = `${prefix}${c.name}${desc}`;
      const value = c.text.trim();
      if (value && !seen.has(here) && seen.size < MAX_SEEN) seen.set(here, value.slice(0, 40));
      if (depth < 4) walk(c, here, depth + 1);
    }
  };
  for (const item of items) walk(item, "", 0);
  return [...seen].map(([path, value]) => `${path} = ${value}`.slice(0, 200));
}
function readLabelled(xml2, labels) {
  const byKey = /* @__PURE__ */ new Map();
  const prices = /* @__PURE__ */ new Map();
  const shapes2 = {};
  const items = find(parseXml(xml2), "STOCKITEM").filter((item) => item.children.length);
  for (const item of items) {
    const found = labelledValues(item, labels);
    for (const field of Object.keys(found.shapes)) shapes2[field] ??= found.shapes[field];
    const guid = item.children.find((c) => c.name === "GUID")?.text.trim();
    const name = (item.attrs.NAME ?? item.children.find((c) => c.name === "NAME")?.text ?? "").trim();
    const held = itemPrices(item);
    if (guid) byKey.set(`guid:${guid}`, found.values);
    if (name) byKey.set(`name:${name.toLowerCase()}`, found.values);
    if (held.length) {
      if (guid) prices.set(`guid:${guid}`, held);
      if (name) prices.set(`name:${name.toLowerCase()}`, held);
    }
  }
  return { byKey, shapes: shapes2, prices, price: priceShape(items), seen: { items: items.length, entries: fieldsSeen(items) } };
}
var attrs = (values) => Object.entries(values).map(([key, value]) => ` ${key}="${esc(value)}"`).join("");
function shapedXml(shape, value) {
  if (!shape || !value.trim()) return "";
  return `<${shape.list}${attrs(shape.listAttrs)}><${shape.value}${attrs(shape.valueAttrs)}>${esc(value)}</${shape.value}></${shape.list}>`;
}
var ShapeStore = class _ShapeStore {
  file;
  constructor(file2) {
    this.file = file2;
  }
  static in(dir) {
    return new _ShapeStore((0, import_node_path3.join)(dir, "item-fields.json"));
  }
  all() {
    try {
      return JSON.parse((0, import_node_fs3.readFileSync)(this.file, "utf8"));
    } catch {
      return {};
    }
  }
  get(company) {
    return this.all()[company] ?? {};
  }
  set(company, shapes2) {
    if (!Object.keys(shapes2).length) return;
    const all2 = this.all();
    all2[company] = { ...all2[company], ...shapes2 };
    try {
      (0, import_node_fs3.writeFileSync)(this.file, JSON.stringify(all2, null, 2));
    } catch {
    }
  }
};

// src/preflight.ts
var MasterLookupCache = class {
  voucherTypes = /* @__PURE__ */ new Map();
  ledgers = /* @__PURE__ */ new Map();
  items = /* @__PURE__ */ new Map();
  godownList = null;
  async hasVoucherType(tally, name) {
    const key = name.trim().toLowerCase();
    if (!key) return false;
    if (this.voucherTypes.has(key)) return this.voucherTypes.get(key);
    const exists = await tally.hasVoucherType(name.trim());
    this.voucherTypes.set(key, exists);
    return exists;
  }
  async hasMaster(tally, type, name) {
    const cache = type === "Ledger" ? this.ledgers : this.items;
    const key = name.trim().toLowerCase();
    if (!key) return false;
    if (cache.has(key)) return cache.get(key);
    const found = Boolean(await tally.master(type, { name: name.trim() }));
    cache.set(key, found);
    return found;
  }
  async getGodowns(tally) {
    if (this.godownList !== null) return this.godownList;
    this.godownList = await tally.godowns();
    return this.godownList;
  }
};
async function validateVoucherMasters(tally, spec, cache = new MasterLookupCache()) {
  if (spec.voucherType.trim() && typeof tally.hasVoucherType === "function") {
    const ok = await cache.hasVoucherType(tally, spec.voucherType);
    if (!ok) {
      return {
        valid: false,
        errorCode: "VOUCHER_TYPE_MISSING",
        message: `Voucher Type "${spec.voucherType.trim()}" does not exist in Tally`
      };
    }
  }
  if (typeof tally.master === "function") {
    const seenLedgers = /* @__PURE__ */ new Set();
    for (const raw of spec.ledgers ?? []) {
      const name = raw?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seenLedgers.has(key)) continue;
      seenLedgers.add(key);
      if (!await cache.hasMaster(tally, "Ledger", name)) {
        return {
          valid: false,
          errorCode: "LEDGER_MISSING",
          message: `Ledger "${name}" does not exist in Tally`
        };
      }
    }
    const seenItems = /* @__PURE__ */ new Set();
    for (const raw of spec.items ?? []) {
      const name = raw?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seenItems.has(key)) continue;
      seenItems.add(key);
      if (!await cache.hasMaster(tally, "StockItem", name)) {
        return {
          valid: false,
          errorCode: "ITEM_MISSING",
          message: `Stock Item "${name}" does not exist in Tally`
        };
      }
    }
  }
  let resolvedGodown;
  if (spec.checkGodown && typeof tally.godowns === "function") {
    const list = await cache.getGodowns(tally);
    const requested = spec.godown?.trim();
    if (requested) {
      const match = list.find((g) => g.trim().toLowerCase() === requested.toLowerCase());
      if (!match) {
        return {
          valid: false,
          errorCode: "GODOWN_MISSING",
          message: `Godown "${requested}" does not exist in Tally`
        };
      }
      resolvedGodown = match;
    } else {
      resolvedGodown = list.find((g) => g.trim().toLowerCase() === "main location");
    }
  }
  return { valid: true, ...resolvedGodown ? { resolvedGodown } : {} };
}

// src/tally-xml.ts
var esc2 = (value) => {
  if (value === null || value === void 0) return "";
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replace(/[^\x00-\x7F]/gu, (c) => `&#${c.codePointAt(0)};`);
};
var isEdu = process.env.TALLY_EDU_MODE === "true";
function setEduMode(value) {
  isEdu = value;
}
var tallyDate = (iso) => isEdu ? `${iso.slice(0, 7).replaceAll("-", "")}01` : iso.replaceAll("-", "");
var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var tallyDay = (iso) => `${isEdu ? 1 : Number(iso.slice(8, 10))}-${MONTHS[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}`;
var storedDay = (iso) => `${iso.slice(8, 10)}-${MONTHS[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}`;
var round2 = (value) => Math.round(value * 100) / 100;
var tag = (name, value) => `<${name}>${esc2(value)}</${name}>`;
var optional = (name, value) => value.trim() ? tag(name, value.trim()) : "";
function importEnvelope(report, company, messages) {
  const current = company ? `<STATICVARIABLES><SVCURRENTCOMPANY>${esc2(company)}</SVCURRENTCOMPANY></STATICVARIABLES>` : "";
  const body = messages.map((message) => `<TALLYMESSAGE xmlns:UDF="TallyUDF">${message}</TALLYMESSAGE>`).join("");
  return `<?xml version="1.0" encoding="utf-8"?><ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>${report}</REPORTNAME>${current}</REQUESTDESC><REQUESTDATA>${body}</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`;
}
var unitXml = (symbol, formal) => `<UNIT NAME="${esc2(symbol)}" ACTION="Create">${tag("NAME", symbol)}<ISSIMPLEUNIT>Yes</ISSIMPLEUNIT>${tag("ORIGINALNAME", formal)}<DECIMALPLACES>2</DECIMALPLACES></UNIT>`;
var simpleLedgerXml = (name, parent) => `<LEDGER NAME="${esc2(name)}" ACTION="Create">${tag("NAME", name)}${tag("PARENT", parent)}</LEDGER>`;
var LEDGER_GROUPS = [
  [/tax|cgst|sgst|igst|cess/i, "Duties & Taxes"],
  [/discount/i, "Indirect Expenses"],
  [/sales|turnover/i, "Sales Accounts"],
  [/bank/i, "Bank Accounts"],
  [/cash/i, "Cash-in-Hand"]
];
var MISSING_LEDGER = /ledger '([^']+)' does not exist/gi;
var unescapeXml = (value) => value.replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
var tagged = (xml2, name) => [...xml2.matchAll(new RegExp(`<${name}>([^<]+)</${name}>`, "g"))].map((match) => unescapeXml(match[1]));
function missingLedgers(lineErrors, voucherXml) {
  const party = new Set(tagged(voucherXml, "PARTYLEDGERNAME"));
  const named = new Set(tagged(voucherXml, "LEDGERNAME"));
  const names = new Set([...lineErrors.join("; ").matchAll(MISSING_LEDGER)].map((match) => match[1]));
  return [...names].filter((name) => named.has(name) && !party.has(name)).map((name) => ({ name, parent: LEDGER_GROUPS.find(([pattern]) => pattern.test(name))?.[1] ?? null }));
}
var master = (type, current, action, body) => `<${type} NAME="${esc2(current)}" ACTION="${action}">${action === "Delete" ? "" : body}</${type}>`;
function ledgerXml(action, current, l, booksFrom) {
  const address = l.address.length ? `<ADDRESS.LIST TYPE="String">${l.address.map((line) => tag("ADDRESS", line)).join("")}</ADDRESS.LIST>` : "";
  const dated = tag("APPLICABLEFROM", booksFrom);
  const mailing = booksFrom && (address || l.state || l.pin) ? `<LEDMAILINGDETAILS.LIST>${address}${dated}${optional("PINCODE", l.pin)}${tag("MAILINGNAME", l.mailingName)}${optional("STATE", l.state)}<COUNTRY>India</COUNTRY></LEDMAILINGDETAILS.LIST>` : "";
  const gst = booksFrom ? `<LEDGSTREGDETAILS.LIST>${dated}${tag("GSTREGISTRATIONTYPE", l.registrationType)}${optional("PLACEOFSUPPLY", l.state)}${optional("GSTIN", l.gstin)}</LEDGSTREGDETAILS.LIST>` : "";
  return master(
    "LEDGER",
    current,
    action,
    tag("NAME", l.name) + tag("PARENT", l.parent) + `<ISBILLWISEON>Yes</ISBILLWISEON><MAILINGNAME.LIST TYPE="String">${tag("MAILINGNAME", l.mailingName)}</MAILINGNAME.LIST>` + address + optional("LEDSTATENAME", l.state) + optional("PINCODE", l.pin) + "<COUNTRYNAME>India</COUNTRYNAME>" + tag("GSTREGISTRATIONTYPE", l.registrationType) + optional("PARTYGSTIN", l.gstin) + mailing + gst + optional("LEDGERCONTACT", l.contact) + optional("LEDGERMOBILE", l.mobile) + optional("EMAIL", l.email) + (l.creditDays > 0 ? tag("BILLCREDITPERIOD", `${l.creditDays} Days`) : "")
  );
}
var stockGroupXml = (action, current, g) => master("STOCKGROUP", current, action, tag("NAME", g.name) + tag("PARENT", g.parent));
var stockCategoryXml = (action, current, c) => master("STOCKCATEGORY", current, action, tag("NAME", c.name));
function stockItemXml(action, current, s, shapes2 = {}) {
  const names = [...new Set([s.name, s.alias].filter(Boolean))];
  const partNo = names.some((name) => name.toLowerCase() === s.partNo.toLowerCase()) ? "" : s.partNo;
  const fallbackReorder = s.reorder ? `<REORDERBASE.LIST><REORDERLEVEL>${esc2(s.reorder)}</REORDERLEVEL></REORDERBASE.LIST><REORDERLEVEL>${esc2(s.reorder)}</REORDERLEVEL>` : "";
  const reorderXml = shapes2.reorder ? shapedXml(shapes2.reorder, s.reorder ?? "") : fallbackReorder;
  return master(
    "STOCKITEM",
    current,
    action,
    `<LANGUAGENAME.LIST><NAME.LIST TYPE="String">${names.map((name) => tag("NAME", name)).join("")}</NAME.LIST></LANGUAGENAME.LIST>` + tag("PARENT", s.group) + tag("BASEUNITS", s.unit) + optional("CATEGORY", s.category ?? "") + optional("PARTNO", partNo) + (shapes2.sortNo ? shapedXml(shapes2.sortNo, s.sortNo ?? "") : optional("SORTNO", s.sortNo ?? "")) + (shapes2.width ? shapedXml(shapes2.width, s.width ?? "") : optional("DIMENSION", s.width ?? "")) + reorderXml + priceXml(shapes2.price, s.rate ?? 0, s.unit, s.priceLevel ?? "", (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)) + tag("ISBATCHWISEON", s.batchEnabled ? "Yes" : "No") + optional("DESCRIPTION", s.description)
  );
}
var DISPATCH_TAGS = { transporter: "BASICSHIPPEDBY", deliveryPlace: "BASICFINALDESTINATION", agent: "EICHECKPOST", legacyAgent: "BASICAGENTNAME" };
function salesOrderCancelXml(identity2) {
  return `<VOUCHER DATE="${storedDay(identity2.date)}" TAGNAME="Voucher Number" TAGVALUE="${esc2(identity2.number)}" VCHTYPE="Sales Order" ACTION="Cancel" OBJVIEW="Invoice Voucher View">` + tag("DATE", tallyDate(identity2.date)) + "<VOUCHERTYPENAME>Sales Order</VOUCHERTYPENAME>" + tag("VOUCHERNUMBER", identity2.number) + tag("GUID", identity2.guid) + tag("MASTERID", identity2.masterId) + tag("ALTERID", identity2.alterId) + "</VOUCHER>";
}
function buildSalesOrderVoucherId(action, ref, identity2) {
  if (action === "Alter" && identity2) {
    return tag("VOUCHERNUMBER", identity2.number) + tag("GUID", identity2.guid) + tag("MASTERID", identity2.masterId) + tag("ALTERID", identity2.alterId);
  }
  return ref ? tag("VOUCHERNUMBER", ref) : "";
}
function buildSalesOrderLineXml(line, ref, due, salesLedger) {
  const rate = round2(line.rate);
  const amount2 = round2(line.amount);
  const isZero = amount2 === 0;
  const rateStr = `${rate}/${line.unit}`;
  const qtyStr = `${line.qty} ${line.unit}`;
  const zeroTag = isZero ? "<ISZEROVALUED>Yes</ISZEROVALUED>" : "";
  const salesLedgerXml = salesLedger ? `<ACCOUNTINGALLOCATIONS.LIST>${tag("LEDGERNAME", salesLedger)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>${tag("AMOUNT", amount2)}</ACCOUNTINGALLOCATIONS.LIST>` : "";
  return `<ALLINVENTORYENTRIES.LIST>${tag("STOCKITEMNAME", line.item)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>` + zeroTag + tag("RATE", rateStr) + tag("AMOUNT", amount2) + tag("ACTUALQTY", qtyStr) + tag("BILLEDQTY", qtyStr) + `<BATCHALLOCATIONS.LIST><BATCHNAME>&#4; Any</BATCHNAME>${zeroTag}${tag("ORDERNO", ref)}${due}${tag("AMOUNT", amount2)}${tag("ACTUALQTY", qtyStr)}${tag("BILLEDQTY", qtyStr)}</BATCHALLOCATIONS.LIST>` + salesLedgerXml + "</ALLINVENTORYENTRIES.LIST>";
}
function salesOrderXml(so, action = "Create", identity2) {
  const goods = round2(so.lines.reduce((sum, line) => sum + line.amount, 0));
  const party = round2(goods + so.cgst + so.sgst + (so.igst ?? 0));
  const dueOn = tallyDay(so.dueDate || so.date);
  const due = `<ORDERDUEDATE P="${dueOn}">${dueOn}</ORDERDUEDATE>`;
  const ledger = (name, value, credit) => `<LEDGERENTRIES.LIST>${tag("LEDGERNAME", name)}<ISDEEMEDPOSITIVE>${credit ? "No" : "Yes"}</ISDEEMEDPOSITIVE>${tag("AMOUNT", credit ? value : -value)}</LEDGERENTRIES.LIST>`;
  const items = so.lines.map((line) => buildSalesOrderLineXml(line, so.ref, due, so.salesLedger)).join("");
  const addressLines = (so.address ?? []).map((line) => line.trim()).filter(Boolean);
  const addressXml = addressLines.length ? `<ADDRESS.LIST TYPE="String">${addressLines.map((line) => tag("ADDRESS", line)).join("")}</ADDRESS.LIST>` : "";
  const buyerAddressXml = addressLines.length ? `<BASICBUYERADDRESS.LIST TYPE="String">${addressLines.map((line) => tag("BASICBUYERADDRESS", line)).join("")}</BASICBUYERADDRESS.LIST>` : "";
  const voucherId = buildSalesOrderVoucherId(action, so.ref, identity2);
  const identify = action === "Alter" && identity2 ? ` DATE="${storedDay(identity2.date)}" TAGNAME="Voucher Number" TAGVALUE="${esc2(identity2.number)}"` : "";
  return `<VOUCHER${identify} VCHTYPE="Sales Order" ACTION="${action}" OBJVIEW="Invoice Voucher View"><ALLOWZEROVALUEDENTRIES>Yes</ALLOWZEROVALUEDENTRIES>` + voucherId + tag("DATE", tallyDate(so.date)) + tag("EFFECTIVEDATE", tallyDate(so.date)) + "<VOUCHERTYPENAME>Sales Order</VOUCHERTYPENAME>" + tag("PARTYLEDGERNAME", so.party) + tag("PARTYNAME", so.party) + tag("PARTYMAILINGNAME", so.party) + tag("BASICBUYERNAME", so.party) + tag("BASICBASEPARTYNAME", so.party) + tag("CONSIGNEEMAILINGNAME", so.party) + addressXml + buyerAddressXml + optional("STATENAME", so.state ?? "") + optional("CONSIGNEESTATENAME", so.state ?? "") + optional("PARTYPINCODE", so.pin ?? "") + optional("CONSIGNEEPINCODE", so.pin ?? "") + optional("PARTYGSTIN", so.gstin ?? "") + optional("CONSIGNEEGSTIN", so.gstin ?? "") + optional("PLACEOFSUPPLY", so.state ?? "") + optional("GSTREGISTRATIONTYPE", so.gstin ? "Regular" : "Unregistered") + "<COUNTRYOFRESIDENCE>India</COUNTRYOFRESIDENCE><CONSIGNEECOUNTRYNAME>India</CONSIGNEECOUNTRYNAME>" + tag("REFERENCE", so.ref) + optional(DISPATCH_TAGS.transporter, so.transporter ?? "") + optional(DISPATCH_TAGS.deliveryPlace, so.deliveryPlace ?? "") + optional(DISPATCH_TAGS.agent, so.agent ?? "") + optional(DISPATCH_TAGS.legacyAgent, so.agent ?? "") + tag("NARRATION", so.narration) + "<PERSISTEDVIEW>Invoice Voucher View</PERSISTEDVIEW><ISINVOICE>Yes</ISINVOICE>" + (party === 0 ? `<LEDGERENTRIES.LIST>${tag("LEDGERNAME", so.party)}<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><ISPARTYLEDGER>Yes</ISPARTYLEDGER><ISZEROVALUED>Yes</ISZEROVALUED>${tag("AMOUNT", 0)}</LEDGERENTRIES.LIST>` : `<LEDGERENTRIES.LIST>${tag("LEDGERNAME", so.party)}<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><ISPARTYLEDGER>Yes</ISPARTYLEDGER>${tag("AMOUNT", -party)}</LEDGERENTRIES.LIST>`) + (so.cgst > 0 ? ledger(so.cgstLedger, so.cgst, true) : "") + (so.sgst > 0 ? ledger(so.sgstLedger, so.sgst, true) : "") + ((so.igst ?? 0) > 0 && so.igstLedger ? ledger(so.igstLedger, so.igst, true) : "") + items + "</VOUCHER>";
}
function deliveryNoteCancelXml(identity2) {
  return `<VOUCHER DATE="${storedDay(identity2.date)}" TAGNAME="Voucher Number" TAGVALUE="${esc2(identity2.number)}" VCHTYPE="Delivery Note" ACTION="Cancel" OBJVIEW="Invoice Voucher View">` + tag("DATE", tallyDate(identity2.date)) + "<VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>" + tag("VOUCHERNUMBER", identity2.number) + tag("GUID", identity2.guid) + tag("MASTERID", identity2.masterId) + tag("ALTERID", identity2.alterId) + "</VOUCHER>";
}
function deliveryNoteXml(dn, action = "Create", identity2) {
  const dueOn = tallyDay(dn.dueDate || dn.date);
  const due = `<ORDERDUEDATE P="${dueOn}">${dueOn}</ORDERDUEDATE>`;
  const godownXml = dn.godown?.trim() ? tag("GODOWNNAME", dn.godown.trim()) : "";
  const items = dn.lines.map((line) => {
    const rate = round2(line.rate);
    const amount2 = round2(line.amount);
    const rateStr = `${rate}/${line.unit}`;
    const qtyStr = `${line.qty} ${line.unit}`;
    const mtsXml = line.pieces.map(
      (p, idx) => `<ADSVCHMTS.LIST>${tag("SLNO", p.slNo ?? idx + 1)}${tag("SQMETRE", p.metres)}${tag("PCS", p.pcs ?? 1)}</ADSVCHMTS.LIST>`
    ).join("");
    const salesLedgerXml = dn.salesLedger ? `<ACCOUNTINGALLOCATIONS.LIST>${tag("LEDGERNAME", dn.salesLedger)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>${tag("AMOUNT", amount2)}</ACCOUNTINGALLOCATIONS.LIST>` : "";
    return `<ALLINVENTORYENTRIES.LIST>${tag("STOCKITEMNAME", line.item)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>` + tag("RATE", rateStr) + tag("AMOUNT", amount2) + tag("ACTUALQTY", qtyStr) + tag("BILLEDQTY", qtyStr) + `<BATCHALLOCATIONS.LIST>${godownXml}<BATCHNAME>&#4; Any</BATCHNAME>${tag("TRACKINGNUMBER", dn.serialNo || dn.ref)}${tag("ORDERNO", dn.orderRef)}${due}${tag("AMOUNT", amount2)}${tag("ACTUALQTY", qtyStr)}${tag("BILLEDQTY", qtyStr)}</BATCHALLOCATIONS.LIST>` + mtsXml + salesLedgerXml + "</ALLINVENTORYENTRIES.LIST>";
  }).join("");
  const addressLines = (dn.address ?? []).map((line) => line.trim()).filter(Boolean);
  const addressXml = addressLines.length ? `<ADDRESS.LIST TYPE="String">${addressLines.map((line) => tag("ADDRESS", line)).join("")}</ADDRESS.LIST>` : "";
  const buyerAddressXml = addressLines.length ? `<BASICBUYERADDRESS.LIST TYPE="String">${addressLines.map((line) => tag("BASICBUYERADDRESS", line)).join("")}</BASICBUYERADDRESS.LIST>` : "";
  const voucherId = action === "Alter" && identity2 ? tag("VOUCHERNUMBER", identity2.number) + tag("GUID", identity2.guid) + tag("MASTERID", identity2.masterId) + tag("ALTERID", identity2.alterId) : "";
  const identify = action === "Alter" && identity2 ? ` DATE="${storedDay(identity2.date)}" TAGNAME="Voucher Number" TAGVALUE="${esc2(identity2.number)}"` : "";
  const baleUdf = dn.baleNo ? `<UDF:BALENO.LIST DESC="Bale No."><UDF:BALENO>${esc2(dn.baleNo)}</UDF:BALENO></UDF:BALENO.LIST>` : "";
  const packingUdf = dn.packingType ? `<UDF:TYPEOFPACKING.LIST DESC="Type Of Packing"><UDF:TYPEOFPACKING>${esc2(dn.packingType)}</UDF:TYPEOFPACKING></UDF:TYPEOFPACKING.LIST>` : "";
  return `<VOUCHER${identify} VCHTYPE="Delivery Note" ACTION="${action}" OBJVIEW="Invoice Voucher View"><ALLOWZEROVALUEDENTRIES>Yes</ALLOWZEROVALUEDENTRIES>` + voucherId + tag("DATE", tallyDate(dn.date)) + tag("EFFECTIVEDATE", tallyDate(dn.date)) + "<VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>" + tag("PARTYLEDGERNAME", dn.party) + tag("PARTYNAME", dn.party) + tag("PARTYMAILINGNAME", dn.party) + addressXml + optional("STATENAME", dn.state ?? "") + optional("PINCODE", dn.pin ?? "") + optional("PARTYGSTIN", dn.gstin ?? "") + tag("REFERENCE", dn.ref) + tag("BASICORDERREF", dn.orderRef) + optional(DISPATCH_TAGS.transporter, dn.transporter ?? "") + optional(DISPATCH_TAGS.deliveryPlace, dn.deliveryPlace ?? "") + optional("BASICPACKINGTYPE", dn.packingType ?? "") + baleUdf + packingUdf + tag("NARRATION", dn.narration) + "<PERSISTEDVIEW>Invoice Voucher View</PERSISTEDVIEW>" + items + "</VOUCHER>";
}
function receiptXml(r) {
  const value = round2(r.amount);
  return '<VOUCHER VCHTYPE="Receipt" ACTION="Create" OBJVIEW="Accounting Voucher View">' + tag("DATE", tallyDate(r.date)) + "<VOUCHERTYPENAME>Receipt</VOUCHERTYPENAME>" + tag("PARTYLEDGERNAME", r.party) + tag("NARRATION", r.narration) + `<PERSISTEDVIEW>Accounting Voucher View</PERSISTEDVIEW><ALLLEDGERENTRIES.LIST>${tag("LEDGERNAME", r.party)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><ISPARTYLEDGER>Yes</ISPARTYLEDGER>${tag("AMOUNT", value)}<BILLALLOCATIONS.LIST>${tag("NAME", r.invoice)}<BILLTYPE>Agst Ref</BILLTYPE>${tag("AMOUNT", value)}</BILLALLOCATIONS.LIST></ALLLEDGERENTRIES.LIST><ALLLEDGERENTRIES.LIST>${tag("LEDGERNAME", r.ledger)}<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>${tag("AMOUNT", -value)}</ALLLEDGERENTRIES.LIST></VOUCHER>`;
}

// src/tally-client.ts
var MASTER_FETCH = "NAME, GUID, MASTERID, ALTERID, PARENT";
var STOCK_GROUP_FETCH = `${MASTER_FETCH}, GSTDETAILS.*`;
var deliveryPlaceTags = [
  "UDF:LEDDELIVERYPLACE",
  "DELIVERYPLACE",
  "DELIVERY_PLACE",
  "DELIVERYLOCATION",
  "DELIVERY_LOCATION",
  "DELIVERY",
  "BASICFINALDESTINATION",
  "LEDELIVERYPLACE",
  "LEDGERDELIVERYPLACE",
  "UDF:DELIVERYPLACE",
  "UDF:DELIVERY_PLACE",
  "UDF:DELIVERYLOCATION",
  "UDF:DELIVERYLOCATION1",
  "UDF:DELIVERY"
];
var transportNameTags = [
  "UDF:LEDTRANSPORT",
  "TRANSPORTNAME",
  "TRANSPORT_NAME",
  "TRANSPORTERNAME",
  "TRANSPORTER_NAME",
  "TRANSPORTER",
  "TRANSPORT",
  "SHIPPEDBY",
  "BASICSHIPPEDBY",
  "LEDTRANSPORTNAME",
  "LEDGERTRANSPORTNAME",
  "LEDGERTRANSPORTERNAME",
  "UDF:TRANSPORTNAME",
  "UDF:TRANSPORT_NAME",
  "UDF:TRANSPORTERNAME",
  "UDF:TRANSPORTER_NAME",
  "UDF:TRANSPORT",
  "UDF:TRANSPORTER",
  "UDF:SHIPPEDBY"
];
var LEDGER_FETCH = `${MASTER_FETCH}, MAILINGNAME, ADDRESS, LEDSTATENAME, STATENAME, PINCODE, PARTYGSTIN, LEDGERCONTACT, LEDGERMOBILE, LEDGERPHONE, EMAIL, LEDMAILINGDETAILS.*, LEDGSTREGDETAILS.*, ${[
  .../* @__PURE__ */ new Set([...deliveryPlaceTags, ...transportNameTags])
].join(", ")}`;
var DEFAULT_ITEM_FIELDS = [
  "SORTNO",
  "SORTNUMBER",
  "SORT_NO",
  "SORTNO1",
  "UDF:SORTNO",
  "DIMENSION",
  "DIMENSIONS",
  "DIMENSION1",
  "WIDTH",
  "UDF:DIMENSION",
  "REORDERLEVEL",
  "REORDERQTY",
  "REORDER_LEVEL",
  "UDF:REORDERLEVEL",
  "REORDERBASE.*",
  "REORDERBASE.LIST",
  "REORDERLEVEL.LIST.*",
  "REORDERLEVEL.LIST",
  "OPENINGRATE",
  "OPENINGBALANCE",
  "OPENINGVALUE",
  "BASICRATEOFSALE"
];
var STOCK_BASE_FETCH = `${MASTER_FETCH}, LANGUAGENAME, PARTNO, MAILINGNAME, CATEGORY, BASEUNITS, CLOSINGBALANCE, OPENINGBALANCE, OPENINGRATE, OPENINGVALUE, BASICRATEOFSALE, ISBATCHWISEON, GSTDETAILS.*, HSNDETAILS.*, DESCRIPTION, STANDARDPRICELIST.LIST, FULLPRICELIST.LIST, REORDERBASE.*, REORDERLEVEL.LIST.*`;
var stockFetch = (fields) => [STOCK_BASE_FETCH, .../* @__PURE__ */ new Set([...DEFAULT_ITEM_FIELDS, ...fields])].join(", ");
var COMPANY_FETCH = "NAME, GUID, BASICCOMPANYFORMALNAME, ADDRESS.*, STATENAME, PINCODE, GSTREGISTRATIONNUMBER, COMPANYGSTIN, GSTREGDETAILS.*, BOOKSFROM, EMAIL, CORPORATEIDENTITYNO, CIN, MSMEDETAILS.*, UDYAMREGNUMBER, UDYAMNO, MSMEREGNUMBER";
var FETCH_FOR = {
  Ledger: LEDGER_FETCH,
  StockGroup: STOCK_GROUP_FETCH,
  StockCategory: MASTER_FETCH,
  StockItem: stockFetch([]),
  Unit: "NAME"
};
var tallyDate2 = (date) => date.toISOString().slice(0, 10).replaceAll("-", "");
var period = (from, to) => `<SVFROMDATE>${tallyDate2(from)}</SVFROMDATE><SVTODATE>${tallyDate2(to)}</SVTODATE>`;
var HORIZON = 366 * 864e5;
function periodSlices(since, now = Date.now()) {
  const until = new Date(now + HORIZON);
  const start = /* @__PURE__ */ new Date(`${since}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return [{ from: since, to: until }];
  const slices = [];
  for (let cursor = start; cursor < until; ) {
    const next = new Date(Date.UTC(cursor.getUTCFullYear() + 1, cursor.getUTCMonth(), cursor.getUTCDate()));
    slices.push({
      from: cursor.toISOString().slice(0, 10),
      to: next > until ? until : new Date(next.getTime() - 864e5)
    });
    cursor = next;
  }
  return slices.length ? slices : [{ from: since, to: until }];
}
var OF_KIND = {
  sales: "$$IsSales:$VoucherTypeName",
  receipt: "$$IsReceipt:$VoucherTypeName",
  sales_order: "$$IsSalesOrder:$VoucherTypeName",
  delivery_note: '($$IsDelNote:$VoucherTypeName OR $VoucherTypeName = "Delivery Note" OR $VoucherTypeName = "Packing Slip")'
};
var VOUCHER_FETCH = [
  "*",
  "INVOICEORDERLIST.*",
  "INVOICEDELNOTES.*",
  "EWAYBILLDETAILS.*",
  "ALLINVENTORYENTRIES.*",
  "ALLINVENTORYENTRIES.BATCHALLOCATIONS.*",
  "ALLINVENTORYENTRIES.RATEDETAILS.*",
  "ALLINVENTORYENTRIES.ADSVCHMTS.*",
  "INVENTORYENTRIES.*",
  "INVENTORYENTRIES.BATCHALLOCATIONS.*",
  "INVENTORYENTRIES.RATEDETAILS.*",
  "INVENTORYENTRIES.ADSVCHMTS.*",
  "REMARKS",
  "UDF:ADSVCHBALE",
  "UDF:ADSVCHPACK",
  "UDF:ADSVCHNARR",
  "UDF:ADSVCHREM",
  "UDF:ADSVCHREMARK",
  "UDF:ADSVCHREMARKS",
  "UDF:REMARKS",
  "UDF:CENTURYREMARKS",
  "UDF:BALENO",
  "UDF:TYPEOFPACKING",
  "UDF:NETTWT",
  "UDF:GROSSWT",
  "UDF:ORDERNO",
  "UDF:ORDNO",
  "UDF:CONTRACTNO",
  "UDF:BUYERORDERNO",
  "UDF:PURCHASEORDERNO"
].join(", ");
function envelope(type, id, company, variables = "", tdl = "") {
  const current = company ? `<SVCURRENTCOMPANY>${esc2(company)}</SVCURRENTCOMPANY>` : "";
  const message = tdl ? `<TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL>` : "";
  return `<?xml version="1.0" encoding="utf-8"?><ENVELOPE xmlns:UDF="TallyUDF"><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>${type}</TYPE><ID>${id}</ID></HEADER><BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>${current}${variables}</STATICVARIABLES>${message}</DESC></BODY></ENVELOPE>`;
}
var TallyClient = class {
  url;
  company;
  constructor(url, company = "") {
    this.url = url;
    this.company = company;
  }
  // With its server on, TallyPrime answers a plain request on the port.
  async reachable(timeoutMs = 5e3) {
    try {
      return (await fetch(this.url, { signal: AbortSignal.timeout(timeoutMs) })).ok;
    } catch {
      return false;
    }
  }
  // Readiness check before every batch: sends tiny XML request, requires reply within 10s,
  // confirms expected company is loaded, rejects error replies.
  async checkReadiness(expectedCompany, timeoutMs = 1e4) {
    try {
      const tinyTdl = '<COLLECTION NAME="CzPing"><TYPE>Company</TYPE><FETCH>NAME</FETCH></COLLECTION>';
      const requestXml = envelope("Collection", "CzPing", "", "", tinyTdl);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      let resText = "";
      try {
        const response = await fetch(this.url, {
          method: "POST",
          headers: { "content-type": "text/xml; charset=utf-8" },
          body: requestXml,
          signal: controller.signal
        });
        clearTimeout(timeout);
        if (!response.ok) {
          return { ready: false, reason: "error", message: `Tally HTTP ${response.status}` };
        }
        resText = await response.text();
      } catch (err) {
        clearTimeout(timeout);
        const message = err instanceof Error ? err.message : String(err);
        const name = err instanceof Error ? err.name : "";
        if (name === "AbortError" || message.includes("aborted") || message.includes("timeout")) {
          return { ready: false, reason: "timeout", message: `Tally timed out after ${timeoutMs}ms` };
        }
        return { ready: false, reason: "unreachable", message: message || "Cannot reach Tally" };
      }
      if (resText.includes("<LINEERROR>")) {
        const err = /<LINEERROR>([\s\S]*?)<\/LINEERROR>/i.exec(resText)?.[1]?.trim() || "Tally error";
        return { ready: false, reason: "error", message: err };
      }
      const root = parseXml(resText);
      const companies = find(root, "COMPANY").map((c) => cut(nameOf(c), 200)).filter(Boolean);
      if (companies.length === 0) {
        return { ready: false, reason: "no_company", message: "No company is currently open in Tally." };
      }
      const loaded = companies.find((c) => c.toLowerCase() === expectedCompany.toLowerCase());
      if (!loaded) {
        return {
          ready: false,
          reason: "wrong_company",
          message: `Expected company "${expectedCompany}" is not loaded. Open companies: ${companies.join(", ")}`
        };
      }
      return { ready: true, company: loaded };
    } catch (err) {
      return { ready: false, reason: "error", message: (err instanceof Error ? err.message : String(err)) || "Unknown readiness check error" };
    }
  }
  // Checks if a specific Voucher Type exists in Tally (e.g. "App Sales Order").
  async hasVoucherType(name) {
    const info = await this.voucherTypeNumbering(name);
    return info.exists;
  }
  // Reads a Voucher Type's numbering method from Tally so we can detect strict Automatic numbering early.
  async voucherTypeNumbering(name) {
    const tdl = `<COLLECTION NAME="CzVchTypeCheck"><TYPE>VoucherType</TYPE><FETCH>NAME, NUMBERINGMETHOD</FETCH><FILTERS>CzVchTypeName</FILTERS></COLLECTION><SYSTEM TYPE="Formulae" NAME="CzVchTypeName">$Name = "${esc2(name)}"</SYSTEM>`;
    const xml2 = await this.post(envelope("Collection", "CzVchTypeCheck", this.company, "", tdl));
    const match = find(parseXml(xml2), "VOUCHERTYPE").find((node) => nameOf(node).toLowerCase() === name.toLowerCase());
    if (!match) return { exists: false };
    return { exists: true, numberingMethod: text(match, "NUMBERINGMETHOD") || void 0 };
  }
  // Detects if Tally is running unlicensed in Educational mode, which restricts dates to 1st, 2nd, or 31st of month.
  async isEducationalMode() {
    try {
      const tdl = '<COLLECTION NAME="CzEdu"><TYPE>Company</TYPE><COMPUTE>IsEdu : $$LicenseInfo:IsEducationalMode</COMPUTE></COLLECTION>';
      const xml2 = await this.post(envelope("Collection", "CzEdu", "", "", tdl));
      const root = parseXml(xml2);
      const isEduVal = find(root, "ISEDU")[0]?.text.trim();
      return isEduVal?.toLowerCase() === "yes";
    } catch {
      return false;
    }
  }
  async send(xml2) {
    const response = await fetch(this.url, {
      method: "POST",
      headers: { "content-type": "text/xml; charset=utf-8" },
      body: xml2,
      signal: AbortSignal.timeout(18e4)
    });
    if (!response.ok) throw new Error(`Tally answered ${response.status} at ${this.url}`);
    return response.text();
  }
  async post(xml2) {
    const body = await this.send(xml2);
    const failure = /<LINEERROR>([\s\S]*?)<\/LINEERROR>/i.exec(body)?.[1];
    if (failure) throw new Error(`Tally: ${failure.trim()}`);
    return body;
  }
  // An import answers with counts; what Tally refused comes back as LINEERROR lines.
  async import(report, messages) {
    const root = parseXml(await this.send(importEnvelope(report, this.company, messages)));
    const count = (name) => Number(find(root, name)[0]?.text.trim()) || 0;
    const lineErrors = find(root, "LINEERROR").map((node) => node.text.trim()).filter(Boolean);
    return {
      created: count("CREATED"),
      altered: count("ALTERED"),
      deleted: count("DELETED"),
      cancelled: count("CANCELLED"),
      errors: count("ERRORS"),
      exceptions: count("EXCEPTIONS"),
      lastVchId: count("LASTVCHID"),
      lineErrors
    };
  }
  async querySingleVoucher(filterExpr, fallbackVoucherNo) {
    const tdl = `<COLLECTION NAME="CzSingleVoucher"><TYPE>Voucher</TYPE><FETCH>VOUCHERNUMBER, VOUCHERTYPENAME, GUID, REMOTEID, ALTERID, AMOUNT, ISCANCELLED</FETCH><FILTERS>CzVchFilter</FILTERS></COLLECTION><SYSTEM TYPE="Formulae" NAME="CzVchFilter">` + filterExpr + `</SYSTEM>`;
    const resXml = await this.post(envelope("Collection", "CzSingleVoucher", this.company, "", tdl));
    const root = parseXml(resXml);
    const vch = find(root, "VOUCHER").find((v) => v.children.length > 0);
    if (!vch) return { found: false };
    const number = text(vch, "VOUCHERNUMBER") || fallbackVoucherNo;
    const guid = text(vch, "GUID") || text(vch, "REMOTEID") || "";
    const remoteId = text(vch, "REMOTEID") || void 0;
    const alterId = Number(text(vch, "ALTERID")) || void 0;
    const amt = Number(text(vch, "AMOUNT")) || void 0;
    const isCancelled = text(vch, "ISCANCELLED") === "Yes";
    return { found: true, voucherNo: number, guid, remoteId, alterId, amount: amt, isCancelled };
  }
  // Targeted single-voucher lookup by GUID / RemoteID or number + voucher type (never fetches the whole register)
  async lookupVoucher(voucherType, voucherNo, lookupGuid, orderRef) {
    const typeFilter = /sales order/i.test(voucherType) ? `($$ExactMatch:$VoucherTypeName:"${esc2(voucherType)}" or $$IsSalesOrder:$VoucherTypeName)` : `$$ExactMatch:$VoucherTypeName:"${esc2(voucherType)}"`;
    if (lookupGuid) {
      const byGuid = await this.querySingleVoucher(
        `($$ExactMatch:$GUID:"${esc2(lookupGuid)}" or $$ExactMatch:$RemoteID:"${esc2(lookupGuid)}")`,
        voucherNo
      );
      if (byGuid.found) return byGuid;
    }
    if (voucherNo) {
      const byNo = await this.querySingleVoucher(
        `$$ExactMatch:$VoucherNumber:"${esc2(voucherNo)}" and ${typeFilter}`,
        voucherNo
      );
      if (byNo.found) return byNo;
    }
    if (orderRef) {
      return this.querySingleVoucher(
        `($$ExactMatch:$BasicOrderRef:"${esc2(orderRef)}" or $$ExactMatch:$Reference:"${esc2(orderRef)}") and ${typeFilter}`,
        voucherNo
      );
    }
    return { found: false };
  }
  // Import raw XML string directly into Tally Prime (for V2 outbox voucher push)
  async importXml(xml2) {
    const payload = xml2.startsWith("<?xml") ? xml2 : `<?xml version="1.0" encoding="utf-8"?>${xml2}`;
    const responseText = await this.send(payload);
    const root = parseXml(responseText);
    const count = (name) => Number(find(root, name)[0]?.text.trim()) || 0;
    const errors = find(root, "LINEERROR").map((node) => node.text.trim()).filter(Boolean);
    const lastVchId = count("LASTVCHID");
    const alterId = count("ALTERID") || lastVchId || void 0;
    return {
      created: count("CREATED"),
      altered: count("ALTERED"),
      deleted: count("DELETED"),
      combined: count("COMBINED"),
      ignored: count("IGNORED"),
      cancelled: count("CANCELLED"),
      exceptions: count("EXCEPTIONS"),
      errorCount: count("ERRORS"),
      errors,
      alterId
    };
  }
  // Every company loaded in TallyPrime, with the details its letterhead can start from.
  async taxUnitForCompany(companyName) {
    if (!companyName.trim()) return { gstin: "", address: [] };
    const tdl = '<COLLECTION NAME="CzTaxUnits"><TYPE>TaxUnit</TYPE><FETCH>NAME, GSTIN, GSTREGISTRATIONNUMBER, GSTREGNUMBER, PARTYGSTIN, ADDRESS.*</FETCH><NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>';
    const xml2 = await this.post(envelope("Collection", "CzTaxUnits", companyName, "", tdl));
    const units = find(parseXml(xml2), "TAXUNIT");
    for (const u of units) {
      const gstin = cut(firstDeepTagText([u], ["GSTIN", "GSTREGISTRATIONNUMBER", "GSTREGNUMBER", "PARTYGSTIN"]), 20);
      const address = lines(u, "ADDRESS.LIST", "ADDRESS").slice(0, 10).map((line) => cut(line, 200));
      if (gstin || address.length) return { gstin, address };
    }
    return { gstin: "", address: [] };
  }
  async defaultSalesBankForCompany(companyName) {
    if (!companyName.trim()) return "";
    const tdl = '<COLLECTION NAME="CzSalesVchTypes"><TYPE>VoucherType</TYPE><FETCH>NAME, PARENT, DEFAULTBANK, BANKLEDGER, PRINTBANKNAME</FETCH><NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>';
    const xml2 = await this.post(envelope("Collection", "CzSalesVchTypes", companyName, "", tdl));
    const types = find(parseXml(xml2), "VOUCHERTYPE");
    const salesType = types.find((t) => /^(sales|proforma)$/i.test(nameOf(t).trim())) ?? types.find((t) => /sales/i.test(text(t, "PARENT")));
    return salesType ? firstDeepTagText([salesType], ["DEFAULTBANK", "BANKLEDGER", "PRINTBANKNAME"]) : "";
  }
  async bankDetailsForCompany(companyName) {
    if (!companyName.trim()) return void 0;
    const preferredBank = await this.defaultSalesBankForCompany(companyName).catch(() => "");
    const tdl = '<COLLECTION NAME="CzCompanyBanks"><TYPE>Ledger</TYPE><FETCH>NAME, PARENT, BANKINGCONFIGBANK, BANKNAME, BANKACCOUNTNUMBER, ACCOUNTNUMBER, ACCOUNTNO, BANKACCNO, ACNUMBER, IFSCCODE, IFSCODE, BANKBRANCHNAME, BRANCHNAME, BANKDETAILS.*, PAYMENTDETAILS.*</FETCH><NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>';
    const xml2 = await this.post(envelope("Collection", "CzCompanyBanks", companyName, "", tdl));
    const ledgers = find(parseXml(xml2), "LEDGER");
    const parsed = [];
    for (const l of ledgers) {
      const parent = text(l, "PARENT");
      const account = firstDeepTagText([l], ["BANKACCOUNTNUMBER", "ACCOUNTNUMBER", "ACCOUNTNO", "BANKACCNO", "ACNUMBER", "ACNO"]);
      const bankName = firstDeepTagText([l], ["BANKINGCONFIGBANK", "BANKNAME"]) || nameOf(l);
      const branch = firstDeepTagText([l], ["BANKBRANCHNAME", "BRANCHNAME", "BRANCH"]);
      const ifsc = firstDeepTagText([l], ["IFSCODE", "IFSCCODE"]);
      const branchIfsc = [branch, ifsc].filter(Boolean).join(" & ");
      if (account || ifsc && (branch || /bank/i.test(parent))) {
        parsed.push({
          ledgerName: nameOf(l),
          name: cut(bankName, 120),
          account: cut(account, 60),
          branchIfsc: cut(branchIfsc, 160)
        });
      }
    }
    const norm = (s) => s.trim().toLowerCase();
    const chosen = (preferredBank ? parsed.find((b) => norm(b.ledgerName) === norm(preferredBank) || norm(b.name) === norm(preferredBank)) : void 0) ?? parsed.find((b) => Boolean(b.account)) ?? parsed[0];
    return chosen ? { name: chosen.name, account: chosen.account, branchIfsc: chosen.branchIfsc } : void 0;
  }
  async companiesDetailed() {
    const tdl = `<COLLECTION NAME="CzCompanies"><TYPE>Company</TYPE><FETCH>${COMPANY_FETCH}</FETCH><COMPUTE>CzAddress:$$FullList:Address:$Address</COMPUTE><COMPUTE>CzGstin:$GSTRegistrationNumber</COMPUTE><COMPUTE>CzGstin2:$$GetCompanyGSTIN</COMPUTE><COMPUTE>CzUdyam:$UdyamRegNumber</COMPUTE><COMPUTE>CzMsmeReg:$MSMERegNumber</COMPUTE><COMPUTE>CzMsmeType:$EnterpriseType</COMPUTE><NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>`;
    const parsed = find(parseXml(await this.post(envelope("Collection", "CzCompanies", "", "", tdl))), "COMPANY").map(toCompany).filter((company) => company.name);
    for (const company of parsed) {
      try {
        if (!company.gstin || !company.address.length) {
          const tu = await this.taxUnitForCompany(company.name);
          if (!company.gstin && tu.gstin) company.gstin = tu.gstin;
          if (!company.address.length && tu.address.length) company.address = tu.address;
        }
      } catch {
      }
      try {
        const bank = await this.bankDetailsForCompany(company.name);
        if (bank) company.bank = bank;
      } catch {
      }
    }
    return parsed;
  }
  async companies() {
    return (await this.companiesDetailed()).map((company) => company.name);
  }
  books;
  // The first day of this company's books (YYYYMMDD), which dates the address and GST details written to its parties.
  booksFrom() {
    this.books ??= this.post(
      envelope(
        "Collection",
        "CzBooks",
        "",
        "",
        `<COLLECTION NAME="CzBooks"><TYPE>Company</TYPE><FETCH>NAME, BOOKSFROM</FETCH></COLLECTION>`
      )
    ).then(
      (xml2) => text(
        find(parseXml(xml2), "COMPANY").find((company) => nameOf(company) === this.company),
        "BOOKSFROM"
      )
    );
    return this.books;
  }
  collection(id, type, fetch2, filter = "", variables = "") {
    const filters = filter ? "<FILTERS>CzOnly</FILTERS>" : "";
    const formula = filter ? `<SYSTEM TYPE="Formulae" NAME="CzOnly">${filter}</SYSTEM>` : "";
    return this.post(
      envelope(
        "Collection",
        id,
        this.company,
        variables,
        `<COLLECTION NAME="${id}"><TYPE>${type}</TYPE><FETCH>${fetch2}</FETCH>${filters}</COLLECTION>${formula}`
      )
    );
  }
  // Party ledgers anywhere under Sundry Debtors and Sundry Creditors, changed since the last read.
  // Uses "List of Accounts" (Data report) instead of Collection because the Collection API does not
  // return UDF fields (e.g. UDF:LEDTRANSPORT, UDF:LEDDELIVERYPLACE) even with NATIVEMETHOD:*.
  async ledgers(afterAlterId) {
    const xml2 = await this.post(
      envelope(
        "Data",
        "List of Accounts",
        this.company,
        "<SVACCOUNTTYPE>Ledgers</SVACCOUNTTYPE>"
      )
    );
    const allLedgers = masters(xml2, "LEDGER").filter((node) => (Number(text(node, "ALTERID")) || 0) > afterAlterId);
    if (!allLedgers.length) return [];
    const partyXml = await this.collection(
      "CzPartyGuids",
      "Ledger",
      "GUID",
      `$$IsLedOfGrp:$Name:$$GroupSundryDebtors OR $$IsLedOfGrp:$Name:$$GroupSundryCreditors`
    );
    const partyGuids = new Set(masters(partyXml, "LEDGER").map((n) => text(n, "GUID")).filter(Boolean));
    return allLedgers.filter((node) => {
      const guid = text(node, "GUID");
      return partyGuids.has(guid) || /Sundry Debtors|Sundry Creditors/i.test(text(node, "PARENT"));
    });
  }
  async stockGroups(afterAlterId) {
    return masters(
      await this.collection("CzGroups", "StockGroup", STOCK_GROUP_FETCH, `$AlterID &gt; ${afterAlterId}`),
      "STOCKGROUP"
    );
  }
  // Every stock item: changed ones update the catalogue, and all of them carry today's closing stock.
  async stockItems(fields = []) {
    return masters(await this.stockXml(fields), "STOCKITEM");
  }
  // One master by its GUID, or by name while the platform doesn't know its GUID yet.
  async master(type, by) {
    const filter = by.guid ? `$GUID = "${esc2(by.guid)}"` : `$Name = "${esc2(by.name ?? "")}"`;
    return masters(await this.collection("CzMaster", type, FETCH_FOR[type], filter), type.toUpperCase())[0];
  }
  async agentGroups() {
    const xml2 = await this.collection("CzAgentGroups", "Group", "Name, Parent");
    return masters(xml2, "GROUP").filter((n) => /\bagent/i.test(text(n, "PARENT"))).map((n) => text(n, "NAME")).filter(Boolean);
  }
  // The names the office picks from: sales ledgers, bank and cash ledgers, and stock categories.
  async names(id, type, filter) {
    return masters(await this.collection(id, type, "NAME", filter), type.toUpperCase()).map((node) => nameOf(node)).filter(Boolean);
  }
  salesLedgers() {
    return this.names("CzSalesLedgers", "Ledger", "$$IsLedOfGrp:$Name:$$GroupSalesAccounts");
  }
  bankLedgers() {
    return this.names(
      "CzBankLedgers",
      "Ledger",
      "$$IsBelongsTo:$$GroupBankAccounts OR $$IsBelongsTo:$$GroupCash"
    );
  }
  // Unit symbols and aliases (lowercased) so ensureUnit skips units Tally already has under another case or alias.
  async unitNames() {
    const nodes = masters(await this.collection("CzUnits", "Unit", "NAME, LANGUAGENAME.LIST, ORIGINALNAME"), "UNIT");
    const names = /* @__PURE__ */ new Set();
    for (const node of nodes) {
      for (const n of [nameOf(node), ...find(node, "NAME").map((x) => x.text.trim())]) {
        if (n) names.add(n.toLowerCase());
      }
    }
    return names;
  }
  async godowns() {
    const xml2 = await this.post(
      envelope("Collection", "CzGodowns", this.company, "", '<COLLECTION NAME="CzGodowns"><TYPE>Godown</TYPE><FETCH>NAME</FETCH></COLLECTION>')
    );
    return masters(xml2, "GODOWN").map((node) => nameOf(node)).filter(Boolean);
  }
  // Tally's categories are masters of their own: read by AlterID, so a rename or a deletion reaches the platform instead of being a name list.
  async stockCategories(afterAlterId) {
    return masters(
      await this.collection("CzStockCategories", "StockCategory", MASTER_FETCH, `$AlterID &gt; ${afterAlterId}`),
      "STOCKCATEGORY"
    );
  }
  // A Receipt already posted for this payment (its narration carries the payment's reference), so a lost answer never posts it twice.
  async receiptFor(ref, date, amountPaid) {
    const dayMinus1 = (/* @__PURE__ */ new Date(`${date}T00:00:00Z`)).getTime() - 864e5;
    const monthStart = (/* @__PURE__ */ new Date(`${date.slice(0, 7)}-01T00:00:00Z`)).getTime();
    const from = new Date(Math.min(dayMinus1, monthStart));
    const found = (await this.vouchers("receipt", 0, from.toISOString().slice(0, 10))).filter(
      (v) => v.children.length > 0
    );
    return found.find((v) => text(v, "NARRATION").includes(ref) && Math.abs(receiptTotal(v) - amountPaid) < 0.01);
  }
  // A Sales Order by the ORD number it carries for this party, so a write whose answer was lost is never made twice and
  // a number another party's Sales Order already carries is never taken for this one.
  async salesOrder(ref, date, party = "") {
    const d = date && !Number.isNaN(Date.parse(date)) ? /* @__PURE__ */ new Date(`${date}T00:00:00Z`) : /* @__PURE__ */ new Date();
    const from = new Date(Math.min(d.getTime() - 864e5, Date.now() - 365 * 864e5));
    const xml2 = await this.collection(
      "CzSalesOrder",
      "Voucher",
      "GUID, MASTERID, ALTERID, VOUCHERNUMBER, DATE, REFERENCE, BASICORDERREF, PARTYLEDGERNAME",
      `$$IsSalesOrder:$VoucherTypeName AND ($Reference = "${esc2(ref)}" OR $BasicOrderRef = "${esc2(ref)}" OR $VoucherNumber = "${esc2(ref)}")`,
      period(from, new Date(Date.now() + 366 * 864e5))
    );
    const found = find(parseXml(xml2), "VOUCHER").filter((v) => v.children.length > 0);
    return (party.trim() ? found.filter((v) => sameParty(text(v, "PARTYLEDGERNAME"), party)) : found)[0];
  }
  // A linked Sales Order by Tally's GUID, which survives an edit to its order reference.
  async salesOrderByGuid(guid) {
    const xml2 = await this.collection(
      "CzSalesOrder",
      "Voucher",
      "GUID, MASTERID, ALTERID, VOUCHERNUMBER, DATE, REFERENCE, BASICORDERREF",
      `$$IsSalesOrder:$VoucherTypeName AND $GUID = "${esc2(guid)}"`,
      period(new Date(Date.now() - 365 * 864e5), new Date(Date.now() + 366 * 864e5))
    );
    return find(parseXml(xml2), "VOUCHER").find((v) => v.children.length > 0);
  }
  async deliveryNote(ref, date, party = "") {
    const d = date && !Number.isNaN(Date.parse(date)) ? /* @__PURE__ */ new Date(`${date}T00:00:00Z`) : /* @__PURE__ */ new Date();
    const from = new Date(Math.min(d.getTime() - 864e5, Date.now() - 365 * 864e5));
    const xml2 = await this.collection(
      "CzDeliveryNote",
      "Voucher",
      "GUID, MASTERID, ALTERID, VOUCHERNUMBER, DATE, REFERENCE, BASICORDERREF, PARTYLEDGERNAME",
      `$$IsDelNote:$VoucherTypeName AND ($Reference = "${esc2(ref)}" OR $VoucherNumber = "${esc2(ref)}")`,
      period(from, new Date(Date.now() + 366 * 864e5))
    );
    const found = find(parseXml(xml2), "VOUCHER").filter((v) => v.children.length > 0);
    return (party.trim() ? found.filter((v) => sameParty(text(v, "PARTYLEDGERNAME"), party)) : found)[0];
  }
  async deliveryNoteByGuid(guid) {
    const xml2 = await this.collection(
      "CzDeliveryNote",
      "Voucher",
      "GUID, MASTERID, ALTERID, VOUCHERNUMBER, DATE, REFERENCE, BASICORDERREF",
      `$$IsDelNote:$VoucherTypeName AND $GUID = "${esc2(guid)}"`,
      period(new Date(Date.now() - 365 * 864e5), new Date(Date.now() + 366 * 864e5))
    );
    return find(parseXml(xml2), "VOUCHER").find((v) => v.children.length > 0);
  }
  // Vouchers of one kind dated between the two dates and changed since the last run: Tally's AlterID grows with every change, so edits come again too.
  vouchersXml(kind, afterAlterId, from, to) {
    const ofKind = OF_KIND[kind];
    const tdl = `<COLLECTION NAME="CzVouchers"><TYPE>Voucher</TYPE><FETCH>${VOUCHER_FETCH}</FETCH><NATIVEMETHOD>*</NATIVEMETHOD><FILTERS>CzOfKind,CzChanged</FILTERS></COLLECTION><SYSTEM TYPE="Formulae" NAME="CzOfKind">${ofKind}</SYSTEM><SYSTEM TYPE="Formulae" NAME="CzChanged">$AlterID &gt; ${afterAlterId}</SYSTEM>`;
    return this.post(
      envelope("Collection", "CzVouchers", this.company, period(/* @__PURE__ */ new Date(`${from}T00:00:00Z`), to), tdl)
    );
  }
  // The GUID of every voucher of a kind dated within one slice, whatever its AlterID: a voucher the platform has from that
  // slice and this list doesn't name was deleted in Tally.
  async voucherGuids(kind, from, to) {
    const tdl = `<COLLECTION NAME="CzVoucherGuids"><TYPE>Voucher</TYPE><FETCH>GUID, ISOPTIONAL</FETCH><FILTERS>CzOfKind</FILTERS></COLLECTION><SYSTEM TYPE="Formulae" NAME="CzOfKind">${OF_KIND[kind]}</SYSTEM>`;
    const xml2 = await this.post(
      envelope("Collection", "CzVoucherGuids", this.company, period(/* @__PURE__ */ new Date(`${from}T00:00:00Z`), to), tdl)
    );
    return vouchersIn(xml2).map((v) => text(v, "GUID")).filter(Boolean);
  }
  // One period asked for at a time: a company's whole history as a single answer is more than Tally or the platform can carry.
  // A check-in that runs every few seconds asks only for the recent slices; the scheduled sync sweeps the rest.
  async eachVoucherSlice(kind, afterAlterId, since, options, onNodes) {
    const all2 = periodSlices(since);
    const slices = options.maxSlices && all2.length > options.maxSlices ? all2.slice(-options.maxSlices) : all2;
    await slices.reduce(
      (chain, slice, index) => chain.then(async () => {
        await options.onSlice?.(slice.from, index, slices.length);
        const nodes = vouchersIn(await this.vouchersXml(kind, afterAlterId, slice.from, slice.to), kind === "sales");
        await onNodes(nodes);
      }),
      Promise.resolve()
    );
  }
  async vouchers(kind, afterAlterId, since, options = {}) {
    const found = [];
    await this.eachVoucherSlice(kind, afterAlterId, since, options, async (nodes) => {
      found.push(...nodes);
    });
    return found;
  }
  // Only the items altered since the last read, for the check-in between full syncs.
  async changedStockItems(afterAlterId, fields = []) {
    return masters(
      await this.collection("CzStockChanged", "StockItem", stockFetch(fields), `$AlterID &gt; ${afterAlterId}`),
      "STOCKITEM"
    );
  }
  // Tally's own export of every stock item master, user-defined fields included.
  // A build that knows no "Stock Items" list answers it empty, and is asked for all inventory masters instead.
  async stockMastersXml() {
    const items = await this.post(stockMastersEnvelope(this.company));
    return items.includes("<STOCKITEM") ? items : this.post(stockMastersEnvelope(this.company, "All Inventory Masters"));
  }
  stockXml(fields = []) {
    return this.post(
      envelope(
        "Collection",
        "CzStock",
        this.company,
        "",
        `<COLLECTION NAME="CzStock"><TYPE>StockItem</TYPE><FETCH>${stockFetch(fields)}</FETCH><NATIVEMETHOD>*</NATIVEMETHOD></COLLECTION>`
      )
    );
  }
};
var masters = (xml2, name) => find(parseXml(xml2), name).filter((node) => node.children.length > 0);
var firstOf = (node, ...names) => names.map((name) => text(node, name)).find(Boolean) ?? "";
var sameParty = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
var yes = (node, name) => text(node, name).toLowerCase() === "yes";
var round22 = (value) => Math.round(value * 100) / 100;
var cut = (value, max) => value.slice(0, max);
var amount = (value) => {
  const n = Number.parseFloat(value.replaceAll(",", "").replaceAll("(-)", "-"));
  return Number.isFinite(n) ? n : 0;
};
var quantity = (value) => {
  const cleanValue = value.replaceAll("(-)", "-");
  const matched = /-?[\d,]+(?:\.\d+)?/.exec(cleanValue);
  return amount(matched?.[0] ?? "0");
};
var isoDate = (value) => /^\d{8}$/.test(value) ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}` : value;
var allText = (node) => [node.text, ...node.children.map(allText)].join(" ");
var either = (v, full, short) => all(v, full).length ? all(v, full) : all(v, short);
var ledgerLines = (v) => either(v, "ALLLEDGERENTRIES.LIST", "LEDGERENTRIES.LIST");
var itemLines = (v) => either(v, "ALLINVENTORYENTRIES.LIST", "INVENTORYENTRIES.LIST").filter((item) => text(item, "STOCKITEMNAME"));
var vouchersIn = (xml2, includeProforma = false) => find(parseXml(xml2), "VOUCHER").filter(
  (v) => v.children.length > 0 && (!yes(v, "ISOPTIONAL") || includeProforma && /p(?:ro|er)[-\s]?forma/i.test(text(v, "VOUCHERTYPENAME")))
);
var alterIdOf = (v) => Number(text(v, "ALTERID")) || 0;
var numberOf = (v) => text(v, "VOUCHERNUMBER") || text(v, "GUID") || "Voucher";
function identity(v) {
  const guid = text(v, "GUID") || text(v, "REMOTEID") || (v.attrs.REMOTEID ?? "").trim() || (v.attrs.NAME ?? "").trim();
  const cancelled = yes(v, "ISCANCELLED");
  const masterId = text(v, "MASTERID");
  const number = text(v, "VOUCHERNUMBER") || text(v, "REFERENCE") || (masterId ? `#${masterId}` : "") || (cancelled && guid ? guid.slice(-12) : "");
  if (!guid || !number) throw new Error("the voucher has no number or GUID");
  return {
    guid: cut(guid, 120),
    number: cut(number, 40),
    date: isoDate(text(v, "DATE")),
    cancelled
  };
}
function goodsLine(item) {
  const rawQty = text(item, "BILLEDQTY") || text(item, "ACTUALQTY");
  const unitMatch = /[A-Za-z]+/.exec(rawQty);
  const unit = unitMatch ? unitMatch[0] : "Mtr";
  const rate = amount(text(item, "RATE").split("/")[0] ?? "0");
  return {
    item: cut(text(item, "STOCKITEMNAME"), 200),
    qty: Math.abs(quantity(rawQty)),
    unit: cut(unit, 20),
    rate,
    amount: Math.abs(amount(text(item, "AMOUNT")))
  };
}
var ORDER_TAG_PATTERN = /(?:ORDERNO|ORDNO|ORDERREF|CONTRACTNO|BUYERORDERNO|PURCHASEORDERNO|SONO)/i;
function isOrderDesc(desc) {
  return Boolean(desc && /order|contract|so\s*no/i.test(desc) && !/date|status|type/i.test(desc));
}
function pushOrderUdfValues(c, out) {
  if (c.text.trim()) out.push(c.text.trim());
  for (const grand of c.children) {
    if (grand.text.trim() && !/DATE/i.test(grand.name) && !/date/i.test(grand.attrs.DESC ?? "")) {
      out.push(grand.text.trim());
    }
  }
}
function isOrderUdfNode(upper, desc) {
  if (ORDER_TAG_PATTERN.test(upper) || isOrderDesc(desc)) return true;
  return upper.startsWith("UDF:") && /ORDER|CONTRACT|SONO/i.test(upper) && !/DATE|STATUS|TYPE/i.test(upper);
}
function collectOrderUdfs(node, depth = 0) {
  const out = [];
  for (const c of node.children) {
    const upper = c.name.toUpperCase();
    if (isOrderUdfNode(upper, c.attrs.DESC)) {
      pushOrderUdfValues(c, out);
    } else if (depth < 5 && (upper.endsWith(".LIST") || upper.startsWith("UDF:"))) {
      out.push(...collectOrderUdfs(c, depth + 1));
    }
  }
  return out;
}
var DIAG_EXACT_TAGS = /* @__PURE__ */ new Set([
  "VOUCHERTYPENAME",
  "BASICORDERREF",
  "REFERENCE",
  "NARRATION",
  "BASICSHIPDOCUMENTNO",
  "BASICSHIPDELIVERYNOTE",
  "BASICPURCHASEORDERNO",
  "TRACKINGNUMBER",
  "ORDNO",
  "ORDERNO",
  "PURCHASEORDERNO",
  "BASICORDERNO"
]);
function isInterestingDiagTag(upper, desc, val) {
  if (!val || /not applicable|end of list/i.test(val)) return false;
  if (DIAG_EXACT_TAGS.has(upper) || upper.startsWith("UDF:") || ORDER_TAG_PATTERN.test(upper) || isOrderDesc(desc)) {
    return true;
  }
  if (upper === "VOUCHERNUMBER" || upper === "GUID") return false;
  return /\b\d{1,6}\/\d{2}-\d{2}\b|\bORD-?\d+\b/i.test(val);
}
function summarizeVoucherDiag(v, maxLen = 580) {
  const parts = [];
  const walk = (node, depth, path) => {
    for (const c of node.children) {
      const upper = c.name.toUpperCase();
      if (upper === "ALLLEDGERENTRIES.LIST" || upper === "LEDGERENTRIES.LIST" || upper === "OLDAUDITENTRIES.LIST") continue;
      const val = c.text.trim();
      const label = c.attrs.DESC ? `${c.name}[${c.attrs.DESC}]` : c.name;
      const fullPath = path ? `${path}/${label}` : label;
      if (isInterestingDiagTag(upper, c.attrs.DESC, val)) {
        parts.push(`${fullPath}=${val.slice(0, 60)}`);
      }
      if (depth < 4 && c.children.length > 0 && !["ADSVCHMTS.LIST", "ADSVCHMTS"].includes(upper)) {
        const nextPath = upper.endsWith(".LIST") || upper.startsWith("UDF:") ? label : path;
        walk(c, depth + 1, nextPath);
      }
    }
  };
  walk(v, 0, "");
  const joined = [...new Set(parts)].join("; ");
  return joined.slice(0, maxLen);
}
function invoiceDeliveryNoteRefs(v) {
  const raw = [
    ...all(v, "INVOICEDELNOTES.LIST").map((d) => text(d, "BASICSHIPDELIVERYNOTE")),
    ...find(v, "BATCHALLOCATIONS.LIST").map((b) => text(b, "TRACKINGNUMBER")),
    text(v, "BASICSHIPDOCUMENTNO")
  ];
  return [...new Set(raw.map((s) => s.trim()).filter((s) => s && !/not applicable|end of list/i.test(s)))];
}
var BUILTIN_FY_ORDER_REF = /\b\d+\/\d{2}-\d{2}\b/;
var BUILTIN_ORDER_REF = /(?:\b\d+\/\d{2}-\d{2}\b|\bORD-?\d+\b)/i;
function matchOrderRef(textValue, configuredRegex) {
  return BUILTIN_FY_ORDER_REF.exec(textValue)?.[0] ?? configuredRegex.exec(textValue)?.[0] ?? BUILTIN_ORDER_REF.exec(textValue)?.[0] ?? "";
}
function matchReferenceOrNarrationOrderRef(v, orderRegex) {
  const refText = text(v, "REFERENCE").trim();
  if (refText && !/not applicable|end of list/i.test(refText)) {
    const refMatch = matchOrderRef(refText, orderRegex);
    if (refMatch) return refMatch;
    if (/^\d{1,6}$/.test(refText)) return refText;
  }
  return matchOrderRef(text(v, "NARRATION"), orderRegex);
}
function extractOrderRef(v, config, extra = "", allowReference = false) {
  const structuredOrderFields = [
    text(v, "BASICORDERREF"),
    ...all(v, "INVOICEORDERLIST.LIST").flatMap((o) => [
      text(o, "BASICPURCHASEORDERNO"),
      text(o, "ORDNO"),
      text(o, "ORDERNO"),
      text(o, "PURCHASEORDERNO"),
      text(o, "BASICORDERNO")
    ]),
    ...find(v, "BATCHALLOCATIONS.LIST").flatMap((b) => [
      text(b, "ORDERNO"),
      text(b, "BASICPURCHASEORDERNO")
    ]),
    ...collectOrderUdfs(v)
  ].map((s) => s.trim()).filter((s) => s && !/not applicable|end of list/i.test(s));
  const orderRegex = new RegExp(config.orderRef, "i");
  for (const field of structuredOrderFields) {
    const match = matchOrderRef(field, orderRegex);
    if (match) return match;
  }
  const bareNumber = structuredOrderFields.find((s) => /^\d{1,6}$/.test(s));
  if (bareNumber) return bareNumber;
  if (allowReference) {
    const refOrNarrMatch = matchReferenceOrNarrationOrderRef(v, orderRegex);
    if (refOrNarrMatch) return refOrNarrMatch;
  }
  const fallback = [text(v, "NARRATION"), extra].join(" ");
  return /\bORD-?\d+\b/i.exec(fallback)?.[0] ?? "";
}
function firstTagText(v, names) {
  for (const name of names) {
    const direct = text(v, name);
    if (direct) return direct;
  }
  for (const c of v.children) {
    const upper = c.name.toUpperCase();
    if (names.some((n) => upper === n || upper === `${n}.LIST`)) {
      const inner = c.text.trim() || c.children.map((x) => x.text.trim()).find(Boolean) || "";
      if (inner) return inner;
    }
  }
  return "";
}
function firstDeepTagText(nodes, names) {
  for (const root of nodes) {
    const shallow = firstTagText(root, names);
    if (shallow) return shallow;
  }
  for (const root of nodes) {
    for (const name of names) {
      const match = find(root, name).map((n) => n.text.trim()).find(Boolean);
      if (match) return match;
    }
  }
  return "";
}
var DN_REMARKS_TAGS = [
  "UDF:ADSVCHNARR",
  "UDF:ADSVCHNAR",
  "UDF:ADSVCHREM",
  "UDF:ADSVCHREMA",
  "UDF:ADSVCHREMARK",
  "UDF:ADSVCHREMARKS",
  "UDF:CENTURYREMARKS",
  "UDF:CENTURYREMARK",
  "UDF:PACKINGREMARKS",
  "UDF:VCHREMARKS",
  "UDF:REMARKS",
  "UDF:REMARK",
  "REMARKS"
];
var REMARK_DESC_PATTERN = /(?:\bremarks?\b|adsvchnarr?|adsvchrem|centuryrem)/i;
function findRemarksUdfByDesc(node, depth = 0) {
  if (depth > 5) return "";
  for (const c of node.children) {
    const upper = c.name.toUpperCase();
    if (upper === "ALLLEDGERENTRIES.LIST" || upper === "LEDGERENTRIES.LIST" || upper === "OLDAUDITENTRIES.LIST" || upper === "ADSVCHMTS.LIST") {
      continue;
    }
    const desc = (c.attrs.DESC ?? "").replaceAll("`", "").trim();
    if (upper.startsWith("UDF:") && desc && REMARK_DESC_PATTERN.test(desc) && !/date/i.test(desc)) {
      const direct = c.text.trim() || c.children.map((x) => x.text.trim()).find(Boolean) || "";
      if (direct) return direct;
    }
    const nested = findRemarksUdfByDesc(c, depth + 1);
    if (nested) return nested;
  }
  return "";
}
function extractDeliveryNoteRemarks(v, items) {
  const byTag = firstDeepTagText([v, ...items], DN_REMARKS_TAGS);
  if (byTag) return byTag;
  return [v, ...items].map((n) => findRemarksUdfByDesc(n)).find(Boolean) ?? "";
}
function resolvePositiveCount(value) {
  return value && value > 0 ? value : 1;
}
function parseUdfAdsvchmtsPieces(scope, itemQty) {
  const perVals = find(scope, "UDF:ADSVCHMTSPER").map((n) => quantity(n.text)).filter((m) => Number.isFinite(m) && m > 0);
  if (!perVals.length) return [];
  const snoVals = find(scope, "UDF:ADSVCHMTSSNO").map((n) => Math.round(Number(n.text)));
  const pcsVals = find(scope, "UDF:ADSVCHMTSPCS").map((n) => Math.round(quantity(n.text)));
  const expandedTotal = perVals.reduce((sum, per, i) => sum + per * resolvePositiveCount(pcsVals[i]), 0);
  const expandCounts = itemQty > 0 && Math.abs(expandedTotal - itemQty) <= 0.5;
  const pieces = [];
  for (let i = 0; i < perVals.length; i++) {
    const metres = round22(perVals[i]);
    const slBase = Number.isFinite(snoVals[i]) && snoVals[i] > 0 ? snoVals[i] : pieces.length + 1;
    const count = expandCounts ? Math.min(200, resolvePositiveCount(pcsVals[i])) : 1;
    for (let k = 0; k < count; k++) {
      pieces.push({ slNo: count === 1 ? slBase : pieces.length + 1, metres, pcs: 1 });
    }
  }
  return pieces;
}
function collectRawMtsRows(item) {
  const mtsRows = [...find(item, "ADSVCHMTS.LIST"), ...find(item, "ADSVCHMTS")];
  const rawRows = [];
  for (const row of mtsRows) {
    const metres = quantity(firstTagText(row, ["SQMETRE", "METRES", "SQMTR", "QTY", "QUANTITY"]));
    if (!Number.isFinite(metres) || metres <= 0) continue;
    const rawSlNo = Math.round(Number(firstTagText(row, ["SLNO", "SLN"])));
    const slNo = Number.isFinite(rawSlNo) && rawSlNo > 0 ? rawSlNo : rawRows.length + 1;
    const rawPcs = quantity(firstTagText(row, ["PCS", "PIECES"]));
    const pcs = Math.max(1, Number.isFinite(rawPcs) && rawPcs > 0 ? Math.round(rawPcs) : 1);
    rawRows.push({ slNo, metres: round22(metres), pcs });
  }
  return rawRows;
}
function expandRawMtsRows(rawRows, itemQty) {
  const expandedMtsTotal = rawRows.reduce((sum, r) => sum + r.metres * r.pcs, 0);
  const expandMts = rawRows.some((r) => r.pcs > 1) && itemQty > 0 && Math.abs(expandedMtsTotal - itemQty) <= 0.5;
  const pieces = [];
  for (const r of rawRows) {
    if (!expandMts) {
      pieces.push(r);
      continue;
    }
    const count = Math.min(200, r.pcs);
    for (let k = 0; k < count; k++) {
      pieces.push({ slNo: pieces.length + 1, metres: r.metres, pcs: 1 });
    }
  }
  return pieces;
}
function parseDeliveryNotePieces(item, voucher, singleItem = false, itemQty = 0) {
  const rawRows = collectRawMtsRows(item);
  const pieces = expandRawMtsRows(rawRows, itemQty);
  if (!pieces.length) {
    const itemUdfPieces = parseUdfAdsvchmtsPieces(item, itemQty);
    if (itemUdfPieces.length) {
      pieces.push(...itemUdfPieces);
    } else if (singleItem && voucher) {
      pieces.push(...parseUdfAdsvchmtsPieces(voucher, itemQty));
    }
  }
  const batchPcs = find(item, "BATCHALLOCATIONS.LIST").reduce((sum, b) => {
    const raw = firstTagText(b, ["PCS", "PIECES", "NOOFPCS"]) || (/\b(?:pcs|pieces)\b/i.test(text(b, "ACTUALQTY")) ? text(b, "ACTUALQTY") : "");
    const q = quantity(raw);
    return sum + (Number.isFinite(q) && q > 0 ? Math.round(q) : 0);
  }, 0);
  const udfScope = singleItem && voucher ? [item, voucher] : [item];
  const udfPcs = quantity(firstDeepTagText(udfScope, ["UDF:CENTURYTOTALPCS", "UDF:CENTURYPCS", "UDF:CENTURYPCSCOLL"]));
  const pieceCount = pieces.reduce((sum, p) => sum + p.pcs, 0);
  const fallbackUdfPcs = Number.isFinite(udfPcs) && udfPcs > 0 ? Math.round(udfPcs) : 1;
  const totalPcs = pieceCount || batchPcs || fallbackUdfPcs;
  return { pcs: totalPcs, pieces };
}
function toDeliveryNote(v, config) {
  const { guid, number, date, cancelled } = identity(v);
  const party = text(v, "PARTYLEDGERNAME") || text(v, "PARTYNAME");
  const rawMasterId = Math.round(Number(text(v, "MASTERID")));
  const rawAlterId = Math.round(Number(text(v, "ALTERID")));
  const masterId = Number.isFinite(rawMasterId) && rawMasterId > 0 ? rawMasterId : void 0;
  const alterId = Number.isFinite(rawAlterId) && rawAlterId > 0 ? rawAlterId : void 0;
  const orderRef = extractOrderRef(v, config, "", true);
  const items = itemLines(v);
  const lines2 = items.slice(0, 500).map((item) => {
    const base = goodsLine(item);
    const { pcs, pieces } = parseDeliveryNotePieces(item, v, items.length === 1, base.qty);
    let resolvedPieces = pieces;
    if (!resolvedPieces.length) {
      resolvedPieces = base.qty > 0 ? [{ slNo: 1, metres: base.qty, pcs: 1 }] : [];
    }
    return { ...base, pcs, pieces: resolvedPieces };
  });
  const nettRaw = firstDeepTagText([v, ...items], ["UDF:NETTWT", "NETWEIGHT", "NETTWT"]);
  const grossRaw = firstDeepTagText([v, ...items], ["UDF:GROSSWT", "GROSSWEIGHT", "GROSSWT"]);
  const baleNo = firstDeepTagText([v, ...items], ["UDF:ADSVCHBALE", "UDF:CENTURYBALENO", "UDF:BALENO", "UDF:CENTURYBALE", "BALENO", "BALE", "BASICSHIPPINGMARK"]);
  return {
    guid,
    number,
    masterId,
    alterId,
    date,
    orderRef: cut(orderRef.toUpperCase(), 60),
    party: cut(party, 200),
    gstin: cut(text(v, "PARTYGSTIN"), 20),
    baleNo: cut(baleNo, 60),
    packingType: cut(firstDeepTagText([v, ...items], ["UDF:ADSVCHPACK", "UDF:TYPEOFPACKING", "UDF:CENTURYTYPEOFPACKING", "UDF:PACKINGTYPE", "BASICPACKINGTYPE", "TYPEOFPACKING"]), 80),
    nettWt: nettRaw ? round22(quantity(nettRaw)) : null,
    grossWt: grossRaw ? round22(quantity(grossRaw)) : null,
    // Packing slip Remarks comes strictly from Tally's Other Details -> Remarks (UDF:ADSVCHNARR / .LIST or Remarks UDF/tag), never voucher NARRATION.
    narration: cut(extractDeliveryNoteRemarks(v, items), 500),
    lines: lines2,
    cancelled,
    ...!orderRef ? { diag: summarizeVoucherDiag(v, 580) } : {}
  };
}
function explicitItemPieces(item) {
  const mtsSum = [...find(item, "ADSVCHMTS.LIST"), ...find(item, "ADSVCHMTS")].reduce((sum, row) => {
    const pcs = quantity(firstTagText(row, ["PCS", "PIECES"]));
    return sum + (Number.isFinite(pcs) && pcs > 0 ? Math.round(pcs) : 0);
  }, 0);
  if (mtsSum > 0) return String(mtsSum);
  const udfMts = find(item, "UDF:ADSVCHMTSPCS").map((n) => Math.round(quantity(n.text))).filter((n) => Number.isFinite(n) && n > 0).reduce((a, b) => a + b, 0);
  if (udfMts > 0) return String(udfMts);
  const batchPcs = find(item, "BATCHALLOCATIONS.LIST").reduce((sum, b) => {
    const raw = firstTagText(b, ["PCS", "PIECES", "NOOFPCS"]) || (/\b(?:pcs|pieces)\b/i.test(text(b, "ACTUALQTY")) ? text(b, "ACTUALQTY") : "");
    const q = quantity(raw);
    return sum + (Number.isFinite(q) && q > 0 ? Math.round(q) : 0);
  }, 0);
  if (batchPcs > 0) return String(batchPcs);
  const udfPcs = quantity(firstDeepTagText([item], ["UDF:CENTURYTOTALPCS", "UDF:CENTURYPCS", "UDF:CENTURYPCSCOLL"]));
  return Number.isFinite(udfPcs) && udfPcs > 0 ? String(Math.round(udfPcs)) : "";
}
function itemGstRate(item) {
  const rates = all(item, "RATEDETAILS.LIST");
  if (rates.length) {
    let igst = 0;
    let cgst = 0;
    let sgst = 0;
    for (const r of rates) {
      const head = text(r, "GSTRATEDUTYHEAD").toUpperCase();
      const val = amount(text(r, "GSTRATE"));
      if (val <= 0) continue;
      if (head.includes("IGST") || head.includes("INTEGRATED")) igst = Math.max(igst, val);
      else if (head.includes("CGST") || head.includes("CENTRAL")) cgst = Math.max(cgst, val);
      else if (head.includes("SGST") || head.includes("STATE") || head.includes("UTGST")) sgst = Math.max(sgst, val);
    }
    const combined = round22(igst || cgst + sgst);
    if (combined > 0) return combined;
  }
  const direct = amount(firstTagText(item, ["RATEOFINVOICETAX", "GSTRATE"]));
  return direct > 0 ? round22(direct) : void 0;
}
function stockHsnByName(items) {
  const map = /* @__PURE__ */ new Map();
  for (const item of items) {
    const hsn = cut(firstDeepTagText([item], ["HSNCODE", "GSTHSNSACCODE", "HSNSACCODE", "GSTOVRDNHSNSACCODE"]), 24);
    if (!hsn) continue;
    for (const key of [nameOf(item), text(item, "PARTNO"), text(item, "MAILINGNAME")]) {
      const norm = key.trim().toLowerCase();
      if (norm) map.set(norm, hsn);
    }
  }
  return map;
}
function invoiceGoodsLine(item, fallbackBale = "", stockHsn) {
  const base = goodsLine(item);
  const batchBale = all(item, "BATCHALLOCATIONS.LIST").map((b) => text(b, "BATCHNAME").trim()).filter((s) => s && !/^primary\s+batch$|^\u0004?\s*any$|not applicable|end of list/i.test(s)).join(", ");
  const bale = cut(
    firstDeepTagText([item], ["UDF:ADSVCHBALE", "UDF:CENTURYBALENO", "UDF:BALENO", "UDF:CENTURYBALE", "BALENO", "BALE"]) || batchBale || fallbackBale,
    60
  );
  const pieces = cut(explicitItemPieces(item), 30);
  const hsn = cut(
    firstDeepTagText([item], ["GSTHSNSACCODE", "HSNSACCODE", "HSNCODE", "GSTOVRDNHSNSACCODE", "HSNMASTERNAME"]) || stockHsn?.get(base.item.trim().toLowerCase()) || "",
    24
  );
  const gstRate = itemGstRate(item);
  return {
    ...base,
    ...bale ? { bale } : {},
    ...pieces ? { pieces } : {},
    ...hsn ? { hsn } : {},
    ...gstRate !== void 0 ? { gstRate } : {}
  };
}
function toInvoice(v, config, stockHsn) {
  const rule = (source) => new RegExp(source, "i");
  const rules = {
    cgst: rule(config.ledgers.cgst),
    sgst: rule(config.ledgers.sgst),
    igst: rule(config.ledgers.igst),
    discount: rule(config.ledgers.discount),
    roundOff: rule(config.ledgers.roundOff)
  };
  const voucherType = cut(text(v, "VOUCHERTYPENAME") || "Sales", 60);
  const isProforma = /p(?:ro|er)[-\s]?forma/i.test(voucherType);
  const party = text(v, "PARTYLEDGERNAME");
  const items = itemLines(v);
  const salesLedgers = new Set(
    items.flatMap((item) => all(item, "ACCOUNTINGALLOCATIONS.LIST").map((a) => text(a, "LEDGERNAME")))
  );
  const sums = { total: 0, cgst: 0, sgst: 0, igst: 0, discount: 0, other: 0, roundOff: 0 };
  const ledgerRows = [];
  for (const line of ledgerLines(v)) {
    const name = text(line, "LEDGERNAME");
    const value = amount(text(line, "AMOUNT"));
    const pct = round22(
      amount(firstDeepTagText([line], ["BASICRATEOFINVOICETAX", "RATEOFINVOICETAX", "DISCOUNTRATE", "VATASSESSABLERATE", "RATE"]))
    );
    if (yes(line, "ISPARTYLEDGER") || name === party) {
      sums.total -= value;
    } else if (rules.cgst.test(name)) {
      sums.cgst += value;
      ledgerRows.push({ label: name, pct, amount: round22(value), kind: "tax" });
    } else if (rules.sgst.test(name)) {
      sums.sgst += value;
      ledgerRows.push({ label: name, pct, amount: round22(value), kind: "tax" });
    } else if (rules.igst.test(name)) {
      sums.igst += value;
      ledgerRows.push({ label: name, pct, amount: round22(value), kind: "tax" });
    } else if (rules.roundOff.test(name)) {
      sums.roundOff += value;
      ledgerRows.push({ label: name, pct: 0, amount: round22(value), kind: "roundOff" });
    } else if (rules.discount.test(name)) {
      const disc = Math.abs(value);
      sums.discount += disc;
      ledgerRows.push({ label: name, pct, amount: -round22(disc), kind: "discount" });
    } else if (items.length > 0 && !salesLedgers.has(name) && value < 0) {
      sums.discount -= value;
      ledgerRows.push({ label: name, pct, amount: round22(value), kind: "discount" });
    } else if (!salesLedgers.has(name)) {
      sums.other += value;
      if (items.length > 0 && Math.abs(value) >= 5e-3) {
        ledgerRows.push({ label: name, pct, amount: round22(value), kind: "charge" });
      }
    }
  }
  const goods = items.length ? items.reduce((sum, item) => sum + amount(text(item, "AMOUNT")), 0) : sums.other;
  const charges = items.length ? sums.other : 0;
  const orderRef = extractOrderRef(v, config);
  const headerBale = firstDeepTagText([v], ["UDF:ADSVCHBALE", "UDF:CENTURYBALENO", "UDF:BALENO", "UDF:CENTURYBALE", "BALENO", "BALE", "BASICSHIPVESSELNO"]);
  const goodsLines = items.slice(0, 500).map((item) => invoiceGoodsLine(item, headerBale, stockHsn));
  const baleNo = cut(
    headerBale || [...new Set(goodsLines.map((l) => l.bale).filter((b) => Boolean(b)))].join(", "),
    120
  );
  const orderDate = isoDate(
    all(v, "INVOICEORDERLIST.LIST").map((n) => text(n, "BASICORDERDATE")).find(Boolean) || text(v, "BASICORDERDATE")
  );
  const deliveryNote = cut(invoiceDeliveryNoteRefs(v).join(", "), 120);
  const deliveryNoteDate = isoDate(
    all(v, "INVOICEDELNOTES.LIST").map((n) => text(n, "BASICSHIPPINGDATE") || text(n, "BASICDELIVERYNOTEDATE")).find(Boolean) || text(v, "BASICSHIPPINGDATE") || text(v, "BASICDELIVERYNOTEDATE")
  );
  const eWayBillNo = cut(
    text(v, "EWAYBILLNO") || all(v, "EWAYBILLDETAILS.LIST").map((e) => text(e, "BILLNUMBER") || text(e, "EWAYBILLNO")).find(Boolean) || text(v, "EWAYBILLDETAILS"),
    60
  );
  const dispatchDocNo = cut(text(v, "BASICSHIPDOCUMENTNO"), 60);
  const rawAgent = text(v, "BASICAGENTNAME") || text(v, "EICHECKPOST") || firstDeepTagText([v], ["UDF:AGENTNAME", "UDF:LINEAGENTNAME", "AGENTNAME"]);
  const agentName = /^(sundry debtors|sundry creditors|not applicable|end of list|primary|direct party)$/i.test(rawAgent.trim()) ? "" : cut(rawAgent, 120);
  const paymentTerms = cut(text(v, "BASICDUEDATEOFPYMT") || text(v, "PAYMENTTERMS") || text(v, "BASICORDERTERMS"), 120);
  const irn = cut(text(v, "IRN") || text(v, "EINVIRN") || firstDeepTagText([v], ["IRN", "EINVIRN", "UDF:IRN"]), 120);
  const ackNo = cut(
    text(v, "IRNACKNO") || text(v, "ACKNO") || firstDeepTagText([v], ["IRNACKNO", "ACKNO", "ACKNOWLEDGEMENTNO", "UDF:IRNACKNO"]),
    60
  );
  const ackDate = isoDate(
    text(v, "IRNACKDATE") || text(v, "ACKDATE") || firstDeepTagText([v], ["IRNACKDATE", "ACKDATE", "ACKNOWLEDGEMENTDATE", "UDF:IRNACKDATE"])
  );
  const qrCode = cut(
    text(v, "IRNQRCODE") || text(v, "QRCODE") || firstDeepTagText([v], ["IRNQRCODE", "QRCODE", "QRCODESTRING", "EINVOICEQRCODE", "SIGNEDQRCODE", "SIGNEDQR", "IRNQR", "UDF:IRNQRCODE"]),
    4e3
  );
  const buyerName = cut(text(v, "PARTYMAILINGNAME") || text(v, "BASICBUYERNAME"), 200);
  const buyerAddress = cut(
    lines(v, "BASICBUYERADDRESS.LIST", "BASICBUYERADDRESS").join(", ") || lines(v, "ADDRESS.LIST", "ADDRESS").join(", ") || text(v, "BASICBUYERADDRESS"),
    500
  );
  const buyerState = cut(text(v, "STATENAME") || text(v, "CONSIGNEESTATENAME"), 80);
  const narration = cut(text(v, "NARRATION"), 1e3);
  return {
    ...identity(v),
    voucherType,
    ...isProforma ? { isProforma: true } : {},
    orderRef: cut(orderRef.toUpperCase(), 60),
    ...orderDate ? { orderDate } : {},
    ...deliveryNote ? { deliveryNote } : {},
    ...deliveryNoteDate ? { deliveryNoteDate } : {},
    ...dispatchDocNo ? { dispatchDocNo } : {},
    ...baleNo ? { baleNo } : {},
    ...eWayBillNo ? { eWayBillNo } : {},
    ...agentName ? { agentName } : {},
    ...paymentTerms ? { paymentTerms } : {},
    ...irn ? { irn } : {},
    ...ackNo ? { ackNo } : {},
    ...ackDate ? { ackDate } : {},
    ...qrCode ? { qrCode } : {},
    ...Math.abs(sums.roundOff) >= 5e-3 ? { roundOff: round22(sums.roundOff) } : {},
    ...narration ? { narration } : {},
    ...ledgerRows.length ? { ledgerRows } : {},
    party: cut(party, 200),
    gstin: cut(text(v, "PARTYGSTIN"), 20),
    ...buyerName ? { buyerName } : {},
    ...buyerAddress ? { buyerAddress } : {},
    ...buyerState ? { buyerState } : {},
    subtotal: round22(goods),
    discount: round22(sums.discount),
    taxable: round22(goods - sums.discount + charges),
    cgst: round22(sums.cgst),
    sgst: round22(sums.sgst),
    igst: round22(sums.igst),
    total: round22(sums.total),
    transport: cut(text(v, "BASICSHIPPEDBY"), 120),
    bookedTo: cut(text(v, "BASICFINALDESTINATION"), 120),
    lr: cut(text(v, "BILLOFLADINGNO"), 40),
    lines: goodsLines,
    ...!orderRef && identity(v).date >= "2026-10-01" ? { diag: summarizeVoucherDiag(v, 580) } : {}
  };
}
function toSalesOrder(v, config) {
  const { guid, number, date, cancelled } = identity(v);
  const party = text(v, "PARTYLEDGERNAME") || text(v, "PARTYNAME");
  const masterId = Number(text(v, "MASTERID")) || void 0;
  const alterId = Number(text(v, "ALTERID")) || void 0;
  const orderRef = matchOrderRef(
    [
      text(v, "BASICORDERREF"),
      ...all(v, "INVOICEORDERLIST.LIST").map(allText),
      text(v, "REFERENCE"),
      text(v, "NARRATION"),
      number
    ].join(" "),
    new RegExp(config.orderRef, "i")
  ) || number;
  const orderNo = text(v, "BASICORDERREF").trim();
  const items = itemLines(v);
  const lines2 = items.map(goodsLine);
  const rule = (source) => new RegExp(source, "i");
  const rules = {
    cgst: rule(config.ledgers.cgst),
    sgst: rule(config.ledgers.sgst),
    igst: rule(config.ledgers.igst),
    discount: rule(config.ledgers.discount)
  };
  const salesLedgers = new Set(
    items.flatMap((item) => all(item, "ACCOUNTINGALLOCATIONS.LIST").map((a) => text(a, "LEDGERNAME")))
  );
  const charges = { cgst: 0, sgst: 0, igst: 0, discount: 0 };
  for (const line of ledgerLines(v)) {
    const name = text(line, "LEDGERNAME");
    if (yes(line, "ISPARTYLEDGER") || name === party) continue;
    const value = amount(text(line, "AMOUNT"));
    if (rules.cgst.test(name)) charges.cgst += value;
    else if (rules.sgst.test(name)) charges.sgst += value;
    else if (rules.igst.test(name)) charges.igst += value;
    else if (rules.discount.test(name)) charges.discount += Math.abs(value);
    else if (items.length > 0 && !salesLedgers.has(name) && value < 0) charges.discount -= value;
  }
  const batches = items.flatMap((item) => all(item, "BATCHALLOCATIONS.LIST"));
  const preCloseReason = cut(
    text(v, "ORDERPRECLOSEREASON") || text(v, "PRECLOSEREASON") || batches.map((b) => text(b, "ORDERPRECLOSEREASON") || text(b, "PRECLOSEREASON")).find(Boolean) || "",
    240
  );
  const voucherPreClosed = yes(v, "ISORDERPRECLOSED") || yes(v, "ISPRECLOSED") || Boolean(text(v, "ORDERPRECLOSEDATE") || text(v, "PRECLOSEDATE"));
  const allBatchesPreClosed = batches.length > 0 && batches.every(
    (b) => Boolean(text(b, "ORDERPRECLOSEDATE") || text(b, "PRECLOSEDATE") || text(b, "ORDERPRECLOSEREASON") || yes(b, "ISPRECLOSED"))
  );
  const preClosed = !cancelled && (voucherPreClosed || allBatchesPreClosed);
  const total = Math.abs(amount(text(v, "AMOUNT"))) || lines2.reduce((s, l) => s + l.amount, 0);
  return {
    guid,
    number,
    masterId,
    alterId,
    date,
    party: cut(party, 200),
    transporter: cut(text(v, "BASICSHIPPEDBY"), 200),
    deliveryPlace: cut(text(v, "BASICFINALDESTINATION"), 500),
    agent: cut(text(v, "EICHECKPOST") || text(v, "BASICAGENTNAME"), 200),
    orderRef: cut(orderRef, 60),
    orderNo: cut(orderNo, 60),
    total: round22(total),
    cgst: round22(Math.abs(charges.cgst)),
    sgst: round22(Math.abs(charges.sgst)),
    igst: round22(Math.abs(charges.igst)),
    discount: round22(Math.abs(charges.discount)),
    narration: cut(text(v, "UDF:ADSVCHNARR") || text(v, "NARRATION"), 500),
    lines: lines2,
    cancelled,
    preClosed,
    preCloseReason
  };
}
function determinePaymentMethod(kind, hasBank, hasCash, narration = "") {
  if (kind.includes("cheque")) return "Cheque";
  if (kind.includes("upi")) return "UPI";
  if (kind.includes("rtgs")) return "RTGS";
  if (kind.includes("neft")) return "NEFT";
  if (/\b(?:chq|cheque)\b/i.test(narration)) return "Cheque";
  if (/\bupi\b/i.test(narration)) return "UPI";
  if (/\brtgs\b/i.test(narration)) return "RTGS";
  if (/\bneft\b/i.test(narration)) return "NEFT";
  if (!hasBank && hasCash) return "Cash";
  return "Bank Transfer";
}
function extractRefFromNarration(narration) {
  const match = narration.match(/[-/\s]([A-Z0-9]{10,30})\s*$/i);
  return match && /\d/.test(match[1]) ? match[1] : "";
}
function toReceipt(v) {
  const lines2 = ledgerLines(v);
  const bills = lines2.flatMap(
    (line) => all(line, "BILLALLOCATIONS.LIST").filter((bill) => /agst/i.test(text(bill, "BILLTYPE")) && text(bill, "NAME")).map((bill) => ({ number: cut(text(bill, "NAME"), 40), amount: round22(Math.abs(amount(text(bill, "AMOUNT")))) }))
  );
  const bank = lines2.flatMap((line) => all(line, "BANKALLOCATIONS.LIST")).find((b) => text(b, "TRANSACTIONTYPE") || text(b, "INSTRUMENTNUMBER"));
  const narration = cut(text(v, "UDF:ADSVCHNARR") || text(v, "NARRATION"), 500);
  const kind = text(bank, "TRANSACTIONTYPE").toLowerCase();
  const cash = lines2.some((line) => /cash/i.test(text(line, "LEDGERNAME")));
  const method = determinePaymentMethod(kind, Boolean(bank), cash, narration);
  const updatedAt = cut(text(v, "UPDATEDDATETIME"), 40);
  const party = cut(
    text(v, "PARTYLEDGERNAME") || text(lines2.find((line) => amount(text(line, "AMOUNT")) > 0), "LEDGERNAME"),
    200
  );
  const totalAmount = round22(receiptTotal(v));
  return {
    ...identity(v),
    party,
    amount: totalAmount,
    method,
    ref: cut(text(bank, "INSTRUMENTNUMBER") || text(bank, "UNIQUEREFERENCENUMBER") || text(v, "REFERENCE") || extractRefFromNarration(narration), 80),
    ...narration ? { narration } : {},
    ...updatedAt ? { updatedAt } : {},
    bills: bills.slice(0, 200)
  };
}
function toStock(item) {
  const aliases = all(child(item, "LANGUAGENAME.LIST"), "NAME.LIST").flatMap(
    (list) => all(list, "NAME").map((name) => name.text.trim())
  );
  const names = [...new Set([item.attrs.NAME ?? text(item, "NAME"), ...aliases, text(item, "PARTNO")].filter(Boolean))];
  return {
    names: names.slice(0, 20).map((name) => cut(name, 200)),
    closing: quantity(text(item, "CLOSINGBALANCE")),
    guid: cut(text(item, "GUID"), 120)
  };
}
var nameOf = (node) => node.attrs.NAME ?? text(node, "NAME");
var lines = (node, list, item) => all(child(node, list), item).map((line) => line.text.trim()).filter(Boolean);
function toCompany(company) {
  const email = cut(firstDeepTagText([company], ["EMAIL", "COMPANYEMAIL"]), 200);
  const cin = cut(firstDeepTagText([company], ["CORPORATEIDENTITYNO", "CIN", "UDF:CIN"]), 60);
  const udyamNum = firstDeepTagText([company], ["CZUDYAM", "CZMSMEREG", "UDYAMREGNUMBER", "UDYAMNO", "MSMEREGNUMBER", "UDYAMREGNO", "UDF:UDYAM"]);
  const msmeType = firstDeepTagText([company], ["CZMSMETYPE", "ENTERPRISETYPE", "MSMETYPE"]);
  const udyam = cut(udyamNum && msmeType && !udyamNum.includes(msmeType) ? `${udyamNum} (${msmeType})` : udyamNum, 120);
  const gstin = cut(firstDeepTagText([company], ["CZGSTIN", "CZGSTIN2", "GSTREGISTRATIONNUMBER", "COMPANYGSTIN", "GSTIN", "PARTYGSTIN"]), 20);
  const state = cut(firstDeepTagText([company], ["STATENAME", "STATE"]), 80);
  const listAddress = lines(company, "ADDRESS.LIST", "ADDRESS");
  const computedAddr = text(company, "CZADDRESS").split(",").map((s) => s.trim()).filter(Boolean);
  const address = (listAddress.length ? listAddress : computedAddr).slice(0, 10).map((line) => cut(line, 200));
  return {
    name: cut(nameOf(company), 200),
    guid: cut(text(company, "GUID"), 120),
    formalName: cut(text(company, "BASICCOMPANYFORMALNAME"), 200),
    mailingName: cut(text(company, "BASICCOMPANYFORMALNAME"), 200),
    address,
    state,
    pin: cut(text(company, "PINCODE"), 20),
    gstin,
    ...email ? { email } : {},
    ...cin ? { cin } : {},
    ...udyam ? { udyam } : {}
  };
}
function masterIdentity(node) {
  const guid = text(node, "GUID");
  if (!guid) throw new Error("the master has no GUID");
  return {
    guid: cut(guid, 120),
    masterId: Number(text(node, "MASTERID")) || 0,
    alterId: Number(text(node, "ALTERID")) || 0,
    name: cut(nameOf(node), 200)
  };
}
var mailingFields = (mailing) => Object.fromEntries(
  (mailing?.children ?? []).filter((c) => !c.children.length && c.text.trim() && c.name !== "APPLICABLEFROM").slice(0, 40).map((c) => [c.name, cut(c.text.trim(), 200)])
);
var partyFieldPattern = /DELIVER|TRANSPORT|SHIPP|DESTINATION|PLACE/i;
var ledgerFields = (node, tags) => {
  const found = /* @__PURE__ */ new Map();
  for (const field of node.children) {
    if (found.size >= 30) break;
    const value = field.text.trim();
    if (!value || field.children.length) continue;
    if (tags.includes(field.name) || partyFieldPattern.test(field.name)) found.set(field.name, cut(value, 200));
  }
  return Object.fromEntries(found);
};
function findTag(node, tags) {
  if (!node) return void 0;
  for (const t of tags) {
    const target = t.toUpperCase();
    const child2 = node.children.find(
      (c) => c.name.toUpperCase() === target || c.name.toUpperCase() === `${target}.LIST` || c.attrs?.DESC?.toUpperCase() === t.replace(/^UDF:/i, "").replaceAll("_", " ").toUpperCase()
    );
    if (child2) {
      if (child2.text.trim()) return child2.text.trim();
      const sub = child2.children.find((c) => c.text.trim());
      if (sub) return sub.text.trim();
      return "";
    }
  }
  return void 0;
}
function toLedger(node) {
  const mailing = all(node, "LEDMAILINGDETAILS.LIST").at(-1);
  const gst = all(node, "LEDGSTREGDETAILS.LIST").at(-1);
  const deliveryPlace = findTag(mailing, deliveryPlaceTags) ?? findTag(node, deliveryPlaceTags);
  const transportName = findTag(mailing, transportNameTags) ?? findTag(node, transportNameTags);
  return {
    ...masterIdentity(node),
    group: cut(text(node, "PARENT"), 200),
    mailingName: cut(text(mailing, "MAILINGNAME") || lines(node, "MAILINGNAME.LIST", "MAILINGNAME")[0] || "", 200),
    address: (mailing ? lines(mailing, "ADDRESS.LIST", "ADDRESS") : lines(node, "ADDRESS.LIST", "ADDRESS")).slice(0, 10).map((line) => cut(line, 200)),
    state: cut(text(mailing, "STATE") || text(node, "LEDSTATENAME") || text(node, "STATENAME"), 80),
    pin: cut(text(mailing, "PINCODE") || text(node, "PINCODE"), 20),
    gstin: cut(text(gst, "GSTIN") || text(node, "PARTYGSTIN"), 20),
    contact: cut(text(node, "LEDGERCONTACT"), 120),
    mobile: cut(text(node, "LEDGERMOBILE") || text(node, "LEDGERPHONE"), 60),
    email: cut(text(node, "EMAIL"), 200),
    ...deliveryPlace !== void 0 ? { deliveryPlace: cut(deliveryPlace, 500) } : {},
    ...transportName !== void 0 ? { transportName: cut(transportName, 200) } : {},
    mailing: {
      ...ledgerFields(node, [...deliveryPlaceTags, ...transportNameTags]),
      ...mailingFields(mailing)
    }
  };
}
function gstRateOf(item) {
  const rates = all(all(all(item, "GSTDETAILS.LIST").at(-1), "STATEWISEDETAILS.LIST").at(-1), "RATEDETAILS.LIST");
  const rate = (head) => amount(
    text(
      rates.find((r) => head.test(text(r, "GSTRATEDUTYHEAD"))),
      "GSTRATE"
    )
  );
  return rate(/igst|integrated/i) || rate(/cgst|central/i) + rate(/sgst|state/i);
}
var toStockGroup = (node) => ({
  ...masterIdentity(node),
  parent: cut(text(node, "PARENT"), 200),
  gstRate: Math.min(100, Math.max(0, gstRateOf(node)))
});
var toStockCategory = (node) => masterIdentity(node);
function extractReorder(node) {
  const direct = firstOf(node, "REORDERLEVEL", "REORDERQTY", "REORDER_LEVEL", "UDF:REORDERLEVEL");
  if (direct) return direct;
  for (const listName of ["REORDERBASE.LIST", "REORDERLEVEL.LIST", "REORDERBASE", "REORDERLEVEL"]) {
    for (const sub of all(node, listName)) {
      const val = firstOf(sub, "REORDERLEVEL", "REORDERQTY", "REORDER_LEVEL", "RATE", "QUANTITY");
      if (val) return val;
    }
  }
  return find(node, "REORDERLEVEL").map((n) => n.text.trim()).find(Boolean) ?? find(node, "REORDERQTY").map((n) => n.text.trim()).find(Boolean) ?? "";
}
function toStockMaster(node, requested = DEFAULT_ITEM_FIELDS) {
  const identity2 = masterIdentity(node);
  const aliases = all(child(node, "LANGUAGENAME.LIST"), "NAME.LIST").flatMap((list) => all(list, "NAME").map((name) => name.text.trim())).filter((name) => name && name !== identity2.name);
  const partNo = text(node, "PARTNO") || find(node, "MAILINGNAME")[0]?.text.trim() || "";
  return {
    ...identity2,
    aliases: [...new Set(aliases)].slice(0, 20).map((name) => cut(name, 200)),
    partNo: cut(partNo, 120),
    // The Sort No., Dimension and Re-order Level as far as this connector knows their names; the platform resolves them from `fields`.
    sortNo: cut(firstOf(node, "SORTNO", "SORTNUMBER", "UDF:SORTNO"), 120),
    width: cut(firstOf(node, "DIMENSION", "WIDTH", "UDF:DIMENSION"), 40),
    reorder: cut(extractReorder(node), 60),
    // Every value Tally returned for a requested name, by name: the platform decides which name means Sort No. or Dimension.
    fields: fieldsOf(node, requested),
    group: cut(text(node, "PARENT"), 200),
    category: cut(text(node, "CATEGORY"), 200),
    unit: cut(text(node, "BASEUNITS"), 40),
    gstRate: Math.min(100, Math.max(0, gstRateOf(node))),
    // The rates the item holds where Tally answered for them; the masters export fills in what a collection read leaves out.
    prices: itemPrices(node),
    batchEnabled: /^yes$/i.test(text(node, "ISBATCHWISEON")),
    description: cut(text(node, "DESCRIPTION"), 1e3)
  };
}
function fieldsOf(node, names) {
  const found = {};
  for (const name of names) {
    const value = text(node, name).trim() || find(node, name.replace(/\.\*$/, ""))[0]?.text.trim() || "";
    if (value) found[name] = cut(value, 200);
  }
  return found;
}
function receiptTotal(v) {
  const lines2 = ledgerLines(v);
  const partyName = text(v, "PARTYLEDGERNAME").trim().toLowerCase();
  const partyLines = partyName ? lines2.filter((line) => text(line, "LEDGERNAME").trim().toLowerCase() === partyName) : [];
  const target = partyLines.length ? partyLines : lines2.filter((line) => amount(text(line, "AMOUNT")) > 0);
  if (target.length) return Math.abs(target.reduce((sum, line) => sum + amount(text(line, "AMOUNT")), 0));
  return Math.abs(find(v, "BILLALLOCATIONS.LIST").reduce((sum, bill) => sum + amount(text(bill, "AMOUNT")), 0));
}

// src/sync.ts
var PUSH_BATCH = 50;
var shapes = ShapeStore.in(home);
var PUSH_ROUNDS = 20;
var TALLY_UNITS = [
  ["Mtr", "Metre"],
  ["Kgs", "Kilograms"],
  ["Pcs", "Pieces"],
  ["PAIR", "Pairs"],
  ["Bdl", "Bundles"]
];
var chunks = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
var messageOf = (failure) => failure instanceof Error ? failure.message : String(failure);
var READ_GENERATION = { sales_order: 4, sales: 2, receipt: 2, ledger: 3 };
var cursorKey = (company, kind) => {
  const gen = READ_GENERATION[kind] ? `@${READ_GENERATION[kind]}` : "";
  return `${company.tallyName}:${kind}${gen}`;
};
var watchKey = (company, kind) => `${cursorKey(company, kind)}#watch`;
var BACKFILL_KEY = "dn_sales_ledger_backfill_1264";
var toListLedger = (node) => {
  const ledger = toLedger(node);
  return {
    ...ledger,
    deliveryPlace: ledger.deliveryPlace ?? "",
    transportName: ledger.transportName ?? ""
  };
};
var normKey = (s) => s.trim().toLowerCase().replace(/\s+/g, " ");
function buildDnToOrderMap(salesNodes, config) {
  const map = /* @__PURE__ */ new Map();
  for (const node of salesNodes) {
    try {
      const inv = toInvoice(node, config);
      if (inv.isProforma || !inv.orderRef || !inv.party) continue;
      for (const dnRef of invoiceDeliveryNoteRefs(node)) {
        const key = `${normKey(inv.party)}|${normKey(dnRef)}`;
        if (!map.has(key)) map.set(key, inv.orderRef);
      }
    } catch {
    }
  }
  return map;
}
var mapDeliveryNoteWithSalesLink = (dnToOrderRef, config) => (node) => {
  const dn = toDeliveryNote(node, config);
  if (dn.orderRef) return dn;
  const key = `${normKey(dn.party)}|${normKey(dn.number)}`;
  return { ...dn, orderRef: dnToOrderRef.get(key) ?? "" };
};
async function sinceFor(tally, company, kind, fromBooks = false) {
  if (!fromBooks && company.cursors[cursorKey(company, kind)]) return company.since;
  const books = await tally.booksFrom().catch(() => "");
  const booksSince = /^\d{8}$/.test(books) ? `${books.slice(0, 4)}-${books.slice(4, 6)}-${books.slice(6, 8)}` : "";
  return booksSince && booksSince < company.since ? booksSince : company.since;
}
var RECENT_SLICES = 2;
function streamVouchers(api, tally, company, runId, kind, afterAlterId, since, read, send, log2, size = 25) {
  let count = 0;
  const alterIds = [];
  const failedAlterIds = [];
  return tally.eachVoucherSlice(
    kind,
    afterAlterId,
    since,
    {
      onSlice: (from, index, total) => {
        if (total > 1) log2(`${company.tallyName}: reading ${kind} from ${from} (${index + 1} of ${total})`);
      }
    },
    async (nodes) => {
      count += nodes.length;
      for (const n of nodes) {
        const aid = alterIdOf(n);
        if (aid > 0) alterIds.push(aid);
      }
      const res = await post(api, runId, nodes, read, send, log2, size);
      failedAlterIds.push(...res.failedAlterIds);
    }
  ).then(() => ({ count, alterIds, failedAlterIds }));
}
function readVouchers(tally, company, log2, kind, afterAlterId, since, maxSlices) {
  return tally.vouchers(kind, afterAlterId, since, {
    maxSlices,
    onSlice: (from, index, total) => {
      if (total > 1) log2(`${company.tallyName}: reading ${kind} from ${from} (${index + 1} of ${total})`);
    }
  });
}
async function readItemLabels(tally, company, labels, log2) {
  try {
    const found = readLabelled(await tally.stockMastersXml(), labels);
    shapes.set(company.tallyName, { ...found.shapes, ...found.price ? { price: found.price } : {} });
    const kept = Object.keys(found.shapes);
    const fieldNote = kept.length ? `Tally keeps ${kept.join(" and ")} as its own fields` : "no labelled Sort No., Dimension or Re-order Level field in this Tally";
    const priceNote = found.price ? `rates in ${Object.keys(found.price).join(" and ")}` : "no price list in these masters";
    log2(`${company.tallyName}: ${fieldNote} (${found.seen.items} items in the masters export, ${priceNote})`);
    return found;
  } catch (error_) {
    log2(`${company.tallyName}: couldn't read the item masters export (${messageOf(error_)}); Sort No. and Dimension stay as last read`);
    return void 0;
  }
}
var withLabels = (labelled, itemFields) => (item) => {
  const master2 = toStockMaster(item, itemFields);
  const key = `guid:${master2.guid}`;
  const found = labelled?.byKey.get(key) ?? labelled?.byKey.get(`name:${master2.name.toLowerCase()}`);
  const prices = labelled?.prices.get(key) ?? labelled?.prices.get(`name:${master2.name.toLowerCase()}`);
  return {
    ...master2,
    sortNo: found?.sortNo?.slice(0, 120) || master2.sortNo,
    width: found?.width?.slice(0, 40) || master2.width,
    reorder: found?.reorder?.slice(0, 60) || master2.reorder,
    prices: master2.prices.length ? master2.prices : prices ?? []
  };
};
async function reportPresent(api, tally, company, runId, log2) {
  try {
    const books = await tally.booksFrom().catch(() => "");
    const since = /^\d{8}$/.test(books) ? `${books.slice(0, 4)}-${books.slice(4, 6)}-${books.slice(6, 8)}` : company.since;
    const tasks = ["sales", "receipt", "sales_order", "delivery_note"].flatMap(
      (kind) => periodSlices(since).map((slice) => ({ kind, slice }))
    );
    await tasks.reduce(
      (chain, { kind, slice }) => chain.then(async () => {
        const guids = await tally.voucherGuids(kind, slice.from, slice.to);
        await api.present({ runId, kind, from: slice.from, to: slice.to.toISOString().slice(0, 10), guids });
      }),
      Promise.resolve()
    );
  } catch (error_) {
    log2(`${company.tallyName}: couldn't list Tally's invoices and receipts to spot deleted ones (${messageOf(error_)})`);
  }
}
async function pullOnce(api, tally, config, company, trigger, log2, options = {}) {
  const itemFields = options.itemFields ?? [];
  const itemLabels = options.itemLabels ?? DEFAULT_ITEM_LABELS;
  let id;
  try {
    ({ id } = await api.startRun({ companyId: company.id, direction: "pull", type: "Full sync", trigger, commandId: company.commandId }));
  } catch (error_) {
    if (/already in progress/i.test(messageOf(error_))) {
      log2(`${company.tallyName}: sync already in progress \u2014 skipping`);
      return true;
    }
    throw error_;
  }
  const cursors = {};
  const cursor = (kind) => company.cursors[cursorKey(company, kind)] ?? 0;
  const advanceIds = (kind, alterIds, failedAlterIds = []) => {
    const validFails = failedAlterIds.filter((id2) => id2 > 0);
    const minFail = validFails.length ? Math.min(...validFails) : Infinity;
    const safeIds = alterIds.filter((id2) => id2 > 0 && id2 < minFail);
    cursors[cursorKey(company, kind)] = Math.max(cursor(kind), ...safeIds);
  };
  const advance = (kind, nodes, failedAlterIds = []) => advanceIds(kind, nodes.map(alterIdOf), failedAlterIds);
  const backfillKey = cursorKey(company, BACKFILL_KEY);
  const needsBackfill = !company.cursors[backfillKey];
  try {
    if (!await tally.reachable()) throw new Error(`Tally didn't answer at ${tally.url}; is TallyPrime open with its server on?`);
    const isEdu3 = await tally.isEducationalMode();
    setEduMode(isEdu3);
    if (isEdu3) log2(`${company.tallyName}: Tally is running in Educational Mode; voucher dates coerced to 1st of month`);
    await api.progress(id, { step: "Reading stock groups, categories and party ledgers\u2026", pct: 10 });
    let groups = await tally.stockGroups(cursor("stockgroup"));
    const groupCount = groups.length;
    const groupRes = await post(api, id, groups, toStockGroup, (batch) => api.stockGroups(id, batch), log2, 500);
    advance("stockgroup", groups, groupRes.failedAlterIds);
    groups = [];
    let categories = await tally.stockCategories(cursor("stockcategory"));
    const categoryCount = categories.length;
    const catRes = await post(api, id, categories, toStockCategory, (batch) => api.stockCategories(id, batch), log2, 500);
    advance("stockcategory", categories, catRes.failedAlterIds);
    categories = [];
    let ledgers = await tally.ledgers(needsBackfill ? 0 : cursor("ledger"));
    const ledgerCount = ledgers.length;
    const ledgerRes = await post(api, id, ledgers, toListLedger, (batch) => api.ledgers(id, batch), log2, 500);
    advance("ledger", ledgers, ledgerRes.failedAlterIds);
    ledgers = [];
    await api.progress(id, { step: "Reading stock items\u2026", pct: 30 });
    let items = await tally.stockItems(itemFields);
    const stockHsn = stockHsnByName(items);
    const closing = items.map(toStock).filter((item) => item.names.length);
    let changed = items.filter((item) => alterIdOf(item) > cursor("stockitem"));
    items = [];
    const changedCount = changed.length;
    const labelled = changedCount ? await readItemLabels(tally, company, itemLabels, log2) : void 0;
    const itemRes = await post(api, id, changed, withLabels(labelled, itemFields), (batch) => api.stockItems(id, batch), log2, 500);
    advance("stockitem", changed, itemRes.failedAlterIds);
    changed = [];
    await api.lists({
      runId: id,
      salesLedgers: await tally.salesLedgers(),
      bankLedgers: await tally.bankLedgers(),
      agentGroups: await tally.agentGroups(),
      itemFieldsSeen: labelled?.seen
    });
    await api.progress(id, { step: "Pulling Sales Orders from Tally\u2026", pct: 50 });
    const soRes = await streamVouchers(
      api,
      tally,
      company,
      id,
      "sales_order",
      needsBackfill ? 0 : cursor("sales_order"),
      await sinceFor(tally, company, "sales_order", needsBackfill),
      (v) => toSalesOrder(v, config),
      (batch) => api.salesOrders(id, batch),
      log2
    );
    advanceIds("sales_order", soRes.alterIds, soRes.failedAlterIds);
    await api.progress(id, { step: "Pulling delivery notes & GST invoices\u2026", pct: 55 });
    const dnLinks = /* @__PURE__ */ new Map();
    const salesEntries = [];
    const salesAlterIds = [];
    const salesFailedAlterIds = [];
    const salesReadErrors = [];
    await tally.eachVoucherSlice(
      "sales",
      needsBackfill ? 0 : cursor("sales"),
      await sinceFor(tally, company, "sales", needsBackfill),
      {
        onSlice: (from, index, total) => {
          if (total > 1) log2(`${company.tallyName}: reading sales from ${from} (${index + 1} of ${total})`);
        }
      },
      async (nodes) => {
        for (const node of nodes) {
          const aid = alterIdOf(node);
          if (aid > 0) salesAlterIds.push(aid);
          try {
            const inv = toInvoice(node, config, stockHsn);
            if (!inv.isProforma && inv.orderRef && inv.party) {
              for (const dnRef of invoiceDeliveryNoteRefs(node)) {
                const key = `${normKey(inv.party)}|${normKey(dnRef)}`;
                if (!dnLinks.has(key)) dnLinks.set(key, inv.orderRef);
              }
            }
            salesEntries.push({ payload: inv, alterId: aid });
          } catch (error_) {
            const message = `Couldn't read ${numberOf(node) === "Voucher" ? node.attrs.NAME ?? "a record" : numberOf(node)}: ${messageOf(error_)}`;
            log2(message);
            salesReadErrors.push({ name: node.attrs.NAME ?? numberOf(node), message });
            if (aid > 0) salesFailedAlterIds.push(aid);
          }
        }
      }
    );
    await salesReadErrors.reduce(
      (chain, failure) => chain.then(async () => {
        await api.error(id, failure.name, failure.message);
      }),
      Promise.resolve()
    );
    const dnRes = await streamVouchers(
      api,
      tally,
      company,
      id,
      "delivery_note",
      needsBackfill ? 0 : cursor("delivery_note"),
      await sinceFor(tally, company, "delivery_note", needsBackfill),
      mapDeliveryNoteWithSalesLink(dnLinks, config),
      (batch) => api.deliveryNotes(id, batch),
      log2,
      25
    );
    advanceIds("delivery_note", dnRes.alterIds, dnRes.failedAlterIds);
    const salesCount = salesEntries.length;
    await api.progress(id, { step: "Pulling GST invoices\u2026", pct: 60 });
    await chunks(salesEntries, 25).reduce(
      (chain, batch) => chain.then(async () => {
        await sendResilient(api, id, batch, (items2) => api.invoices(id, items2), log2, salesFailedAlterIds);
      }),
      Promise.resolve()
    );
    salesEntries.length = 0;
    dnLinks.clear();
    advanceIds("sales", salesAlterIds, salesFailedAlterIds);
    if (needsBackfill) {
      cursors[watchKey(company, "sales_order")] = Math.max(cursors[cursorKey(company, "sales_order")] ?? cursor("sales_order"), company.cursors[watchKey(company, "sales_order")] ?? 0);
      cursors[watchKey(company, "delivery_note")] = cursors[cursorKey(company, "delivery_note")] ?? cursor("delivery_note");
      cursors[watchKey(company, "sales")] = cursors[cursorKey(company, "sales")] ?? cursor("sales");
      cursors[backfillKey] = 1;
    }
    await api.progress(id, { step: "Pulling receipts and ledger balances\u2026", pct: 70 });
    const receiptRes = await streamVouchers(
      api,
      tally,
      company,
      id,
      "receipt",
      cursor("receipt"),
      await sinceFor(tally, company, "receipt"),
      toReceipt,
      (batch) => api.receipts(id, batch),
      log2
    );
    advanceIds("receipt", receiptRes.alterIds, receiptRes.failedAlterIds);
    await reportPresent(api, tally, company, id, log2);
    await api.progress(id, { step: "Updating stock items\u2026", pct: 85 });
    await chunks(closing, 1e3).reduce(
      (chain, batch) => chain.then(() => api.stock(id, batch)),
      Promise.resolve(void 0)
    );
    await api.finish(id, { status: "Success", error: "", cursors });
    log2(`${company.tallyName}: read ${groupCount} stock groups, ${categoryCount} stock categories, ${ledgerCount} parties, ${changedCount} changed stock items, ${soRes.count} sales orders, ${salesCount} sales and ${receiptRes.count} receipt vouchers`);
    return true;
  } catch (error_) {
    log2(`${company.tallyName}: sync failed: ${messageOf(error_)}`);
    await api.error(id, "Connector", messageOf(error_)).catch(() => void 0);
    await api.finish(id, { status: "Failed", error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => void 0);
    return false;
  }
}
async function backfillDeliveryNotesAndSalesIfNeeded(api, tally, config, company, log2) {
  const backfillKey = cursorKey(company, BACKFILL_KEY);
  if (company.cursors[backfillKey]) return "quiet";
  if (!await tally.reachable()) return "quiet";
  const cursor = (kind) => company.cursors[cursorKey(company, kind)] ?? 0;
  const { id } = await api.startRun({ companyId: company.id, direction: "pull", type: "Delivery note & invoice backfill", trigger: "auto", commandId: null });
  try {
    const ledgers = await tally.ledgers(0);
    const ledgerRes = await post(api, id, ledgers, toListLedger, (batch) => api.ledgers(id, batch), log2, 500);
    const since = company.since;
    const salesOrders = await readVouchers(tally, company, log2, "sales_order", 0, since);
    const soRes = await post(api, id, salesOrders, (v) => toSalesOrder(v, config), (batch) => api.salesOrders(id, batch), log2, 25);
    const deliveryNotes = await readVouchers(tally, company, log2, "delivery_note", 0, since);
    const sales = await readVouchers(tally, company, log2, "sales", 0, since);
    const stockHsn = sales.length ? stockHsnByName(await tally.stockItems([])) : void 0;
    const dnLinks = buildDnToOrderMap(sales, config);
    const dnRes = await post(api, id, deliveryNotes, mapDeliveryNoteWithSalesLink(dnLinks, config), (batch) => api.deliveryNotes(id, batch), log2, 25);
    const salesRes = await post(api, id, sales, (v) => toInvoice(v, config, stockHsn), (batch) => api.invoices(id, batch), log2, 25);
    const safeMax = (kind, nodes, failed) => {
      const minFail = failed.length ? Math.min(...failed) : Infinity;
      return Math.max(cursor(kind), ...nodes.map(alterIdOf).filter((aid) => aid > 0 && aid < minFail));
    };
    const dnMax = safeMax("delivery_note", deliveryNotes, dnRes.failedAlterIds);
    const salesMax = safeMax("sales", sales, salesRes.failedAlterIds);
    const soMax = safeMax("sales_order", salesOrders, soRes.failedAlterIds);
    const ledgerMax = safeMax("ledger", ledgers, ledgerRes.failedAlterIds);
    await api.finish(id, {
      status: "Success",
      error: "",
      cursors: {
        [cursorKey(company, "ledger")]: ledgerMax,
        [cursorKey(company, "sales_order")]: soMax,
        [watchKey(company, "sales_order")]: Math.max(soMax, company.cursors[watchKey(company, "sales_order")] ?? 0),
        [cursorKey(company, "delivery_note")]: dnMax,
        [watchKey(company, "delivery_note")]: Math.max(dnMax, company.cursors[watchKey(company, "delivery_note")] ?? 0),
        [cursorKey(company, "sales")]: salesMax,
        [watchKey(company, "sales")]: Math.max(salesMax, company.cursors[watchKey(company, "sales")] ?? 0),
        [backfillKey]: 1
      }
    });
    log2(`${company.tallyName}: backfilled ${deliveryNotes.length} delivery note${deliveryNotes.length === 1 ? "" : "s"} and ${sales.length} invoice${sales.length === 1 ? "" : "s"} from Tally`);
    return "changed";
  } catch (error_) {
    log2(`${company.tallyName}: backfill failed: ${messageOf(error_)}`);
    await api.error(id, "Connector", messageOf(error_)).catch(() => void 0);
    await api.finish(id, { status: "Failed", error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => void 0);
    return "failed";
  }
}
var WATCHED = {
  sales_order: { label: "Sales Order", type: "Sales order watch" },
  delivery_note: { label: "delivery note", type: "Delivery note watch" },
  sales: { label: "invoice", type: "Invoice watch" },
  receipt: { label: "receipt", type: "Receipt watch" }
};
async function watchVouchers(api, tally, config, company, log2, kind) {
  const full = company.cursors[cursorKey(company, kind)] ?? 0;
  if (!full || !await tally.reachable()) return "quiet";
  const key = watchKey(company, kind);
  const cursor = Math.max(full, company.cursors[key] ?? 0);
  const { label, type } = WATCHED[kind];
  let found;
  try {
    found = await readVouchers(tally, company, log2, kind, cursor, company.since, RECENT_SLICES);
  } catch (error_) {
    log2(`${company.tallyName}: ${label} check failed: ${messageOf(error_)}`);
    return "failed";
  }
  if (!found.length) return "quiet";
  const { id } = await api.startRun({ companyId: company.id, direction: "pull", type, trigger: "auto", commandId: null });
  try {
    let postRes = { failedAlterIds: [] };
    if (kind === "sales_order") postRes = await post(api, id, found, (v) => toSalesOrder(v, config), (batch) => api.salesOrders(id, batch), log2);
    else if (kind === "delivery_note") {
      const dns = found.map((v) => toDeliveryNote(v, config));
      let mapper = (v) => toDeliveryNote(v, config);
      if (dns.some((dn) => !dn.orderRef)) {
        const recentSales = await readVouchers(tally, company, log2, "sales", 0, company.since, RECENT_SLICES).catch(() => []);
        const dnLinks = buildDnToOrderMap(recentSales, config);
        if (dnLinks.size) mapper = mapDeliveryNoteWithSalesLink(dnLinks, config);
      }
      postRes = await post(api, id, found, mapper, (batch) => api.deliveryNotes(id, batch), log2);
    } else if (kind === "sales") {
      const stockHsn = found.length ? stockHsnByName(await tally.stockItems([]).catch(() => [])) : void 0;
      postRes = await post(api, id, found, (v) => toInvoice(v, config, stockHsn), (batch) => api.invoices(id, batch), log2);
    } else postRes = await post(api, id, found, toReceipt, (batch) => api.receipts(id, batch), log2);
    const minFail = postRes.failedAlterIds.length ? Math.min(...postRes.failedAlterIds) : Infinity;
    const nextWatchCursor = Math.max(cursor, ...found.map(alterIdOf).filter((aid) => aid > 0 && aid < minFail));
    await api.finish(id, { status: "Success", error: "", cursors: { [key]: nextWatchCursor } });
    log2(`${company.tallyName}: ${found.length} ${label} change${found.length === 1 ? "" : "s"} from Tally`);
    return "changed";
  } catch (error_) {
    log2(`${company.tallyName}: ${label} check failed: ${messageOf(error_)}`);
    await api.error(id, "Connector", messageOf(error_)).catch(() => void 0);
    await api.finish(id, { status: "Failed", error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => void 0);
    return "failed";
  }
}
async function watchItems(api, tally, company, log2, itemFields = [], itemLabels = DEFAULT_ITEM_LABELS) {
  const key = cursorKey(company, "stockitem");
  const cursor = company.cursors[key] ?? 0;
  if (!cursor || !await tally.reachable()) return "quiet";
  let changed;
  try {
    changed = await tally.changedStockItems(cursor, itemFields);
  } catch (error_) {
    log2(`${company.tallyName}: stock item check failed: ${messageOf(error_)}`);
    return "failed";
  }
  if (!changed.length) return "quiet";
  const { id } = await api.startRun({ companyId: company.id, direction: "pull", type: "Stock item watch", trigger: "auto", commandId: null });
  try {
    const labelled = await readItemLabels(tally, company, itemLabels, log2);
    await post(api, id, changed, withLabels(labelled, itemFields), (batch) => api.stockItems(id, batch), log2, 500);
    await api.finish(id, { status: "Success", error: "", cursors: { [key]: Math.max(cursor, ...changed.map(alterIdOf)) } });
    log2(`${company.tallyName}: ${changed.length} stock item change${changed.length === 1 ? "" : "s"} from Tally`);
    return "changed";
  } catch (error_) {
    log2(`${company.tallyName}: stock item check failed: ${messageOf(error_)}`);
    await api.error(id, "Connector", messageOf(error_)).catch(() => void 0);
    await api.finish(id, { status: "Failed", error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => void 0);
    return "failed";
  }
}
async function watchLedgers(api, tally, company, log2) {
  const key = cursorKey(company, "ledger");
  const cursor = company.cursors[key] ?? 0;
  if (!cursor || !await tally.reachable()) return "quiet";
  let changed;
  try {
    changed = await tally.ledgers(cursor);
  } catch (error_) {
    log2(`${company.tallyName}: party check failed: ${messageOf(error_)}`);
    return "failed";
  }
  if (!changed.length) return "quiet";
  const { id } = await api.startRun({ companyId: company.id, direction: "pull", type: "Party watch", trigger: "auto", commandId: null });
  try {
    await post(api, id, changed, toLedger, (batch) => api.ledgers(id, batch), log2, 500);
    await api.finish(id, { status: "Success", error: "", cursors: { [key]: Math.max(cursor, ...changed.map(alterIdOf)) } });
    log2(`${company.tallyName}: ${changed.length} part${changed.length === 1 ? "y" : "ies"} changed in Tally`);
    return "changed";
  } catch (error_) {
    log2(`${company.tallyName}: party check failed: ${messageOf(error_)}`);
    await api.error(id, "Connector", messageOf(error_)).catch(() => void 0);
    await api.finish(id, { status: "Failed", error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => void 0);
    return "failed";
  }
}
async function processOutboxItems(tally, items, index, results, log2) {
  if (index >= items.length) return;
  const item = items[index];
  const res = await write(tally, item, log2).catch((error_) => refusal(item, messageOf(error_)));
  results.push(res);
  return processOutboxItems(tally, items, index + 1, results, log2);
}
async function pushOutboxRound(api, tally, runId, round, totals, log2) {
  const { items } = await api.pick(runId, PUSH_BATCH);
  if (!items.length) return true;
  const results = [];
  await processOutboxItems(tally, items, 0, results, log2);
  const batch = await api.ack(runId, results);
  totals.written += batch.accepted;
  totals.refused += batch.failed;
  await api.progress(runId, { step: `Writing platform changes into Tally\u2026 ${totals.written + totals.refused} done`, pct: Math.min(95, 10 + 5 * (round + 1)) });
  return false;
}
async function runPushRounds(api, tally, runId, round, totals, log2) {
  if (round >= PUSH_ROUNDS) return;
  const done = await pushOutboxRound(api, tally, runId, round, totals, log2);
  if (!done) return runPushRounds(api, tally, runId, round + 1, totals, log2);
}
async function pushOnce(api, tally, company, log2) {
  const { id } = await api.startRun({ companyId: company.id, direction: "push", type: "Changes to Tally", trigger: "auto", commandId: null });
  try {
    if (!await tally.reachable()) throw new Error(`Tally didn't answer at ${tally.url}; is TallyPrime open with its server on?`);
    const isEdu3 = await tally.isEducationalMode();
    setEduMode(isEdu3);
    if (isEdu3) log2(`${company.tallyName}: Tally is running in Educational Mode; voucher dates coerced to 1st of month`);
    const totals = { written: 0, refused: 0 };
    await runPushRounds(api, tally, id, 0, totals, log2);
    const { written, refused: refused2 } = totals;
    await api.finish(id, { status: "Success", error: "", cursors: {} });
    const refusedNote = refused2 ? `, ${refused2} refused (see the platform's Tally screen)` : "";
    log2(`${company.tallyName}: ${written} changes written into Tally${refusedNote}`);
    return true;
  } catch (error_) {
    log2(`${company.tallyName}: writing into Tally failed: ${messageOf(error_)}`);
    await api.error(id, "Connector", messageOf(error_)).catch(() => void 0);
    await api.finish(id, { status: "Failed", error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => void 0);
    return false;
  }
}
async function ensureUnit(tally, unitName) {
  const match = TALLY_UNITS.find(([symbol2]) => symbol2.toLowerCase() === unitName.toLowerCase());
  const [symbol, formal] = match ?? [unitName, unitName];
  if (!symbol) return;
  const existing = await tally.unitNames();
  if (existing.has(symbol.toLowerCase())) return;
  const result = await tally.import("All Masters", [unitXml(symbol, formal)]);
  if (result.errors || result.lineErrors.length) throw new Error(`Tally refused the unit ${symbol}: ${result.lineErrors.join("; ") || "no reason given"}`);
}
var blank = (item) => ({
  id: item.id,
  outcome: "done",
  guid: "",
  masterId: 0,
  alterId: 0,
  name: "",
  number: "",
  message: "",
  ledger: null,
  stockGroup: null,
  stockItem: null
});
var refusal = (item, message) => ({ ...blank(item), outcome: "failed", message: message.slice(0, 500) });
var refused = (verb, result) => `Tally refused to ${verb}: ${result.lineErrors.join("; ") || "no reason given"}`;
var MAX_LEDGER_PASSES = 5;
async function importVoucherPass(tally, xml2, log2, pass, result) {
  if (pass >= MAX_LEDGER_PASSES || !(result.errors > 0 || result.lineErrors.length)) return result;
  if (!await createMissingLedgers(tally, result.lineErrors, xml2, log2)) return result;
  const next = await tally.import("Vouchers", [xml2]);
  return importVoucherPass(tally, xml2, log2, pass + 1, next);
}
async function importVoucher(tally, xml2, log2) {
  const result = await tally.import("Vouchers", [xml2]);
  return importVoucherPass(tally, xml2, log2, 0, result);
}
async function createSingleMissingLedger(tally, name, parent, log2) {
  if (!parent) {
    log2(`Tally wants the ledger ${name}, but its name doesn't say which group it belongs to; add it in Tally`);
    return false;
  }
  if (await tally.master("Ledger", { name }).catch(() => void 0)) return false;
  const result = await tally.import("All Masters", [simpleLedgerXml(name, parent)]);
  if (result.errors || result.lineErrors.length) {
    log2(`Tally refused the ledger ${name} under ${parent}: ${result.lineErrors.join("; ") || "no reason given"}`);
    return false;
  }
  log2(`Added the ledger ${name} under ${parent}, which the voucher was missing`);
  return true;
}
async function createMissingLedgers(tally, lineErrors, xml2, log2) {
  let created = false;
  await missingLedgers(lineErrors, xml2).reduce(
    (chain, { name, parent }) => chain.then(async () => {
      if (await createSingleMissingLedger(tally, name, parent, log2)) created = true;
    }),
    Promise.resolve()
  );
  return created;
}
var MASTER_TYPE = { ledger: "Ledger", stock_group: "StockGroup", stock_category: "StockCategory", stock_item: "StockItem" };
async function writeDeliveryNote(tally, item, log2) {
  const dn = item.deliveryNote;
  const found = (v) => ({ ...blank(item), guid: masterIdentity(v).guid, masterId: masterIdentity(v).masterId, alterId: masterIdentity(v).alterId, name: dn.ref, number: numberOf(v) });
  const lookup = async () => item.guid ? await tally.deliveryNoteByGuid(item.guid).catch(() => void 0) ?? await tally.deliveryNote(dn.ref, dn.date, dn.party) : tally.deliveryNote(dn.ref, dn.date, dn.party);
  const before = await lookup();
  if (item.action === "cancel") {
    if (!before) return { ...blank(item), name: dn.ref };
    const cancelled = masterIdentity(before);
    const identity3 = { guid: cancelled.guid, masterId: cancelled.masterId, alterId: cancelled.alterId, number: numberOf(before), date: isoDate(text(before, "DATE")) || dn.date };
    const result2 = await tally.import("Vouchers", [deliveryNoteCancelXml(identity3)]);
    if (result2.errors || result2.lineErrors.length) return refusal(item, refused(`cancel the Delivery Note for ${dn.ref}`, result2));
    return found(before);
  }
  if (before && item.action === "create") return found(before);
  const current = before ? masterIdentity(before) : null;
  const identity2 = current ? { guid: current.guid, masterId: current.masterId, alterId: current.alterId, number: numberOf(before), date: isoDate(text(before, "DATE")) || dn.date } : void 0;
  const pre = await validateVoucherMasters(tally, {
    voucherType: "Delivery Note",
    ledgers: [dn.party, dn.salesLedger],
    items: dn.lines.map((l) => l.item),
    godown: dn.godown,
    checkGodown: true
  });
  if (!pre.valid) return refusal(item, pre.message);
  const result = await importVoucher(tally, deliveryNoteXml({ ...dn, godown: pre.resolvedGodown }, identity2 ? "Alter" : "Create", identity2), log2);
  if (result.errors || result.lineErrors.length) return refusal(item, refused(`${identity2 ? "alter" : "raise"} the Delivery Note for ${dn.ref}`, result));
  if (result.exceptions) return refusal(item, `Tally set the Delivery Note for ${dn.ref} aside as an exception; check its items and Delivery Note voucher type in Tally`);
  const after = await lookup();
  if (!after) return refusal(item, `Tally took the Delivery Note for ${dn.ref} but it couldn't be found by that number; check Tally before pressing Retry`);
  return found(after);
}
async function write(tally, item, log2) {
  if (item.kind === "sales_order") return writeSalesOrder(tally, item, log2);
  if (item.kind === "delivery_note") return writeDeliveryNote(tally, item, log2);
  if (item.kind === "receipt") return writeReceipt(tally, item, log2);
  return writeMaster(tally, item, MASTER_TYPE[item.kind]);
}
function masterXml(item, action, current, booksFrom, company, existingUnit = "") {
  if (item.ledger) return ledgerXml(action, current, item.ledger, booksFrom);
  if (item.stockGroup) return stockGroupXml(action, current, item.stockGroup);
  if (item.stockCategory) return stockCategoryXml(action, current, item.stockCategory);
  const stock = existingUnit && action === "Alter" ? { ...item.stockItem, unit: existingUnit } : item.stockItem;
  return stockItemXml(action, current, stock, shapes.get(company));
}
async function deleteMaster(tally, item, known, name, xmlFor) {
  if (!known) return { ...blank(item), name };
  const targetName = masterIdentity(known).name;
  const result = await tally.import("All Masters", [xmlFor("Delete", targetName)]);
  return result.errors || result.lineErrors.length ? refusal(item, refused(`delete ${targetName}`, result)) : { ...blank(item), ...masterIdentity(known) };
}
async function writeMaster(tally, item, type) {
  const name = item.ledger?.name ?? item.stockGroup?.name ?? item.stockCategory?.name ?? item.stockItem?.name ?? item.tallyName ?? "";
  const known = item.guid ? await tally.master(type, { guid: item.guid }) : void 0;
  const booksFrom = item.ledger ? await tally.booksFrom() : "";
  const existingUnit = known && type === "StockItem" ? text(known, "BASEUNITS") : "";
  const xmlFor = (action2, current) => masterXml(item, action2, current, booksFrom, tally.company, existingUnit);
  if (item.action === "delete") return deleteMaster(tally, item, known, name, xmlFor);
  if (!known) {
    const existing = await tally.master(type, { name });
    if (existing) return linked(item, existing);
    if (item.guid) return refusal(item, `${name} is no longer in Tally (deleted there?); create it again in Tally, or remove it on the platform`);
    if (type === "StockItem" && item.stockItem?.unit) await ensureUnit(tally, item.stockItem.unit);
  }
  const action = known ? "Alter" : "Create";
  const result = await tally.import("All Masters", [xmlFor(action, known ? masterIdentity(known).name : name)]);
  if (result.errors || result.lineErrors.length) return refusal(item, refused(`${action.toLowerCase()} ${name}`, result));
  const saved = await tally.master(type, known ? { guid: item.guid } : { name });
  if (!saved) return refusal(item, `Tally took ${name} but it couldn't be read back`);
  return { ...blank(item), ...masterIdentity(saved) };
}
function linked(item, existing) {
  const identity2 = masterIdentity(existing);
  return {
    ...blank(item),
    ...identity2,
    outcome: "linked",
    ledger: item.kind === "ledger" ? toLedger(existing) : null,
    stockGroup: item.kind === "stock_group" ? toStockGroup(existing) : null,
    stockItem: item.kind === "stock_item" ? toStockMaster(existing) : null
  };
}
async function writeSalesOrder(tally, item, log2) {
  const so = item.salesOrder;
  const found = (v) => ({ ...blank(item), guid: masterIdentity(v).guid, masterId: masterIdentity(v).masterId, alterId: masterIdentity(v).alterId, name: so.ref, number: numberOf(v) });
  const lookup = async () => item.guid ? await tally.salesOrderByGuid(item.guid).catch(() => void 0) ?? await tally.salesOrder(so.ref, so.date, so.party) : tally.salesOrder(so.ref, so.date, so.party);
  const before = await lookup();
  if (item.action === "cancel") {
    if (!before) return { ...blank(item), name: so.ref };
    const cancelled = masterIdentity(before);
    const identity3 = { guid: cancelled.guid, masterId: cancelled.masterId, alterId: cancelled.alterId, number: numberOf(before), date: isoDate(text(before, "DATE")) || so.date };
    const result2 = await tally.import("Vouchers", [salesOrderCancelXml(identity3)]);
    if (result2.errors || result2.lineErrors.length) return refusal(item, refused(`cancel the Sales Order for ${so.ref}`, result2));
    return found(before);
  }
  if (before && item.action === "create") return found(before);
  const current = before ? masterIdentity(before) : null;
  const identity2 = current ? { guid: current.guid, masterId: current.masterId, alterId: current.alterId, number: numberOf(before), date: isoDate(text(before, "DATE")) || so.date } : void 0;
  const pre = await validateVoucherMasters(tally, {
    voucherType: "Sales Order",
    ledgers: [so.party, so.cgst > 0 ? so.cgstLedger : "", so.sgst > 0 ? so.sgstLedger : "", (so.igst ?? 0) > 0 ? so.igstLedger : ""],
    items: so.lines.map((l) => l.item)
  });
  if (!pre.valid) return refusal(item, pre.message);
  const result = await importVoucher(tally, salesOrderXml(so, identity2 ? "Alter" : "Create", identity2), log2);
  if (result.errors || result.lineErrors.length) return refusal(item, refused(`${identity2 ? "alter" : "raise"} the Sales Order for ${so.ref}`, result));
  if (result.exceptions) return refusal(item, `Tally set the Sales Order for ${so.ref} aside as an exception; check its ledgers, items and the Sales Order voucher type in Tally`);
  const after = await lookup();
  if (!after) return refusal(item, `Tally took the Sales Order for ${so.ref} but it couldn't be found by that number; check Tally before pressing Retry`);
  return found(after);
}
async function writeReceipt(tally, item, log2) {
  const r = item.receipt;
  const found = (v) => ({ ...blank(item), guid: masterIdentity(v).guid, masterId: masterIdentity(v).masterId, alterId: masterIdentity(v).alterId, name: r.ref, number: numberOf(v) });
  const before = await tally.receiptFor(r.ref, r.date, r.amount);
  if (before) return found(before);
  const pre = await validateVoucherMasters(tally, {
    voucherType: "Receipt",
    ledgers: [r.party, r.ledger]
  });
  if (!pre.valid) return refusal(item, pre.message);
  const result = await importVoucher(tally, receiptXml(r), log2);
  if (result.errors || result.lineErrors.length) return refusal(item, refused(`post the receipt ${r.ref}`, result));
  if (result.exceptions) return refusal(item, `Tally set the receipt ${r.ref} aside as an exception; check the ledgers ${r.party} and ${r.ledger}, and the invoice ${r.invoice}`);
  const after = await tally.receiptFor(r.ref, r.date, r.amount);
  if (!after) return refusal(item, `Tally took the receipt ${r.ref} but it couldn't be found again; check Tally before pressing Retry`);
  return found(after);
}
async function sendResilient(api, runId, batch, send, log2, failedAlterIds) {
  try {
    await send(batch.map((entry) => entry.payload));
  } catch (error_) {
    const msg = messageOf(error_);
    if (/this sync run has already finished|not authorized|unauthorized|forbidden/i.test(msg)) {
      throw error_;
    }
    if (batch.length <= 1) {
      const first2 = batch[0]?.payload;
      const ref = first2?.number ?? "voucher";
      const message = `${ref}: ${messageOf(error_)}`;
      log2(message);
      await api.error(runId, ref, message).catch(() => void 0);
      if (batch[0]?.alterId) failedAlterIds.push(batch[0].alterId);
      return;
    }
    const mid = Math.ceil(batch.length / 2);
    await sendResilient(api, runId, batch.slice(0, mid), send, log2, failedAlterIds);
    await sendResilient(api, runId, batch.slice(mid), send, log2, failedAlterIds);
  }
}
async function post(api, runId, nodes, read, send, log2, size = 25) {
  const entries = [];
  const readErrors = [];
  const failedAlterIds = [];
  for (const node of nodes) {
    const aid = alterIdOf(node);
    try {
      entries.push({ payload: read(node), alterId: aid });
    } catch (error_) {
      const message = `Couldn't read ${numberOf(node) === "Voucher" ? node.attrs.NAME ?? "a record" : numberOf(node)}: ${messageOf(error_)}`;
      log2(message);
      readErrors.push({ name: node.attrs.NAME ?? numberOf(node), message });
      if (aid > 0) failedAlterIds.push(aid);
    }
  }
  await readErrors.reduce(
    (chain, failure) => chain.then(async () => {
      await api.error(runId, failure.name, failure.message);
    }),
    Promise.resolve()
  );
  await chunks(entries, size).reduce(
    (chain, batch) => chain.then(async () => {
      await sendResilient(api, runId, batch, send, log2, failedAlterIds);
    }),
    Promise.resolve()
  );
  return { failedAlterIds };
}

// config/tally-mapping.ts
var import_node_fs4 = require("node:fs");
var import_node_path4 = require("node:path");
var DEFAULT_TALLY_MAPPING = {
  voucherType: "App Sales Order",
  createAction: "Create",
  alterAction: "Alter",
  cancelAction: "Cancel",
  useIsCancelledTag: false,
  matchAlterationBy: "Voucher Number",
  dispatchTags: {
    transporter: "BASICSHIPPEDBY",
    deliveryPlace: "BASICFINALDESTINATION",
    agent: "CMPAGENTNAME"
  },
  errorPatterns: [
    { code: "LOCKED_PERIOD", pattern: /locked period|books period|date is out of|voucher date is locked/i },
    { code: "LEDGER_MISSING", pattern: /ledger ['"]?([^'"]+)['"]? does not exist|cannot find ledger|unknown ledger|missing ledger/i },
    { code: "ITEM_MISSING", pattern: /stock item ['"]?([^'"]+)['"]? does not exist|cannot find stock item|unknown item|missing item/i },
    { code: "DUPLICATE_NUMBER", pattern: /duplicate voucher number|voucher number already exists|number already exists/i }
  ]
};
function loadMapping(customPath) {
  if (customPath) {
    const candidatePath = (0, import_node_path4.resolve)(process.cwd(), customPath);
    if (!(0, import_node_fs4.existsSync)(candidatePath)) {
      throw new Error(`[TallyMapping] Configured mapping file "${candidatePath}" was not found.`);
    }
    let raw;
    try {
      const content = (0, import_node_fs4.readFileSync)(candidatePath, "utf8");
      raw = JSON.parse(content);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`[TallyMapping] Failed to parse JSON mapping file at "${candidatePath}": ${msg}`);
    }
    return validateAndBuildMapping(raw, candidatePath);
  }
  const currentDir = typeof __dirname !== "undefined" ? __dirname : process.cwd();
  const defaultPath = (0, import_node_path4.resolve)(currentDir, "tally-mapping.json");
  if ((0, import_node_fs4.existsSync)(defaultPath)) {
    try {
      const content = (0, import_node_fs4.readFileSync)(defaultPath, "utf8");
      const raw = JSON.parse(content);
      return validateAndBuildMapping(raw, defaultPath);
    } catch {
    }
  }
  console.log("[TallyMapping] No custom mapping configured, using built-in defaults");
  return DEFAULT_TALLY_MAPPING;
}
function validateAndBuildMapping(rawInput, candidatePath) {
  if (!rawInput || typeof rawInput !== "object") {
    throw new Error(`[TallyMapping] Invalid mapping file at "${candidatePath}": top-level must be a JSON object.`);
  }
  const raw = rawInput;
  if (raw.voucherType !== void 0 && (typeof raw.voucherType !== "string" || !raw.voucherType.trim())) {
    throw new Error(`[TallyMapping] Invalid "voucherType" in "${candidatePath}": must be a non-empty string.`);
  }
  const udfNames = raw.udfNames ?? {};
  const dispatchTags = raw.dispatchTags ?? {};
  const mapping = {
    voucherType: typeof raw.voucherType === "string" && raw.voucherType.trim() ? raw.voucherType.trim() : DEFAULT_TALLY_MAPPING.voucherType,
    createAction: raw.createAction || DEFAULT_TALLY_MAPPING.createAction,
    alterAction: raw.alterAction || DEFAULT_TALLY_MAPPING.alterAction,
    cancelAction: raw.cancelAction || DEFAULT_TALLY_MAPPING.cancelAction,
    useIsCancelledTag: Boolean(raw.useIsCancelledTag ?? DEFAULT_TALLY_MAPPING.useIsCancelledTag),
    matchAlterationBy: raw.matchAlterationBy === "GUID" ? "GUID" : "Voucher Number",
    dispatchTags: {
      transporter: udfNames.transporter || dispatchTags.transporter || DEFAULT_TALLY_MAPPING.dispatchTags.transporter,
      deliveryPlace: udfNames.deliveryPlace || dispatchTags.deliveryPlace || DEFAULT_TALLY_MAPPING.dispatchTags.deliveryPlace,
      agent: udfNames.agent || dispatchTags.agent || DEFAULT_TALLY_MAPPING.dispatchTags.agent
    },
    errorPatterns: Array.isArray(raw.errorPatterns) ? raw.errorPatterns.map((ep, index) => {
      if (!ep.code || !ep.pattern) {
        throw new Error(`[TallyMapping] errorPatterns[${index}] must have "code" and "pattern" properties`);
      }
      return {
        code: ep.code,
        pattern: typeof ep.pattern === "string" ? new RegExp(ep.pattern, "i") : ep.pattern
      };
    }) : DEFAULT_TALLY_MAPPING.errorPatterns
  };
  console.log(`[TallyMapping] Loaded mapping configuration from ${candidatePath}`);
  return mapping;
}

// src/v2-xml.ts
var isEdu2 = process.env.TALLY_EDU_MODE === "true";
function setEduMode2(value) {
  isEdu2 = value;
}
var tallyDate3 = (iso) => {
  if (!iso) {
    const d = /* @__PURE__ */ new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = isEdu2 ? "01" : String(d.getDate()).padStart(2, "0");
    return `${yyyy}${mm}${dd}`;
  }
  return isEdu2 ? `${iso.slice(0, 7).replaceAll("-", "")}01` : iso.replaceAll("-", "");
};
var MONTHS2 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var tallyDay2 = (iso) => {
  if (!iso) {
    const d = /* @__PURE__ */ new Date();
    const day2 = isEdu2 ? 1 : d.getDate();
    return `${day2}-${MONTHS2[d.getMonth()]}-${d.getFullYear()}`;
  }
  return `${isEdu2 ? 1 : Number(iso.slice(8, 10))}-${MONTHS2[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}`;
};
var storedDay2 = (iso) => {
  if (!iso) {
    const d = /* @__PURE__ */ new Date();
    return `${String(d.getDate()).padStart(2, "0")}-${MONTHS2[d.getMonth()]}-${d.getFullYear()}`;
  }
  return `${iso.slice(8, 10)}-${MONTHS2[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}`;
};
var round23 = (value) => Math.round(value * 100) / 100;
var tag2 = (name, value) => `<${name}>${esc2(value)}</${name}>`;
var optional2 = (name, value) => value?.trim() ? tag2(name, value.trim()) : "";
function buildVoucherItemsXml(lines2, orderReference, due, salesLedger) {
  return lines2.map((line) => {
    const isZero = line.amount === 0;
    const rateStr = `${line.rate}/${line.unit}`;
    const qtyStr = `${line.qty} ${line.unit}`;
    const zeroTag = isZero ? "<ISZEROVALUED>Yes</ISZEROVALUED>" : "";
    const salesLedgerXml = salesLedger ? `<ACCOUNTINGALLOCATIONS.LIST>${tag2("LEDGERNAME", salesLedger)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>${tag2("AMOUNT", line.amount)}</ACCOUNTINGALLOCATIONS.LIST>` : "";
    return `<ALLINVENTORYENTRIES.LIST>${tag2("STOCKITEMNAME", line.item)}<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>` + zeroTag + tag2("RATE", rateStr) + tag2("AMOUNT", line.amount) + tag2("ACTUALQTY", qtyStr) + tag2("BILLEDQTY", qtyStr) + `<BATCHALLOCATIONS.LIST><BATCHNAME>&#4; Any</BATCHNAME>${zeroTag}${tag2("ORDERNO", orderReference)}${due}${tag2("AMOUNT", line.amount)}${tag2("ACTUALQTY", qtyStr)}${tag2("BILLEDQTY", qtyStr)}</BATCHALLOCATIONS.LIST>` + salesLedgerXml + "</ALLINVENTORYENTRIES.LIST>";
  }).join("");
}
function buildIdentifyAttr(action, isStandardSalesOrder, matchBy, tallyGuid, date, targetVoucherNo) {
  if (action !== "Alter") return "";
  if (!isStandardSalesOrder && matchBy === "GUID") return ` TAGNAME="GUID" TAGVALUE="${esc2(tallyGuid)}"`;
  return ` DATE="${storedDay2(date)}" TAGNAME="Voucher Number" TAGVALUE="${esc2(targetVoucherNo)}"`;
}
function buildSalesOrderLedgerBlock(payload, total, cgst, sgst, igst) {
  const ledgerEntry = (name, value, isCredit) => `<LEDGERENTRIES.LIST>${tag2("LEDGERNAME", name)}<ISDEEMEDPOSITIVE>${isCredit ? "No" : "Yes"}</ISDEEMEDPOSITIVE>${tag2("AMOUNT", isCredit ? value : -value)}</LEDGERENTRIES.LIST>`;
  const partyEntry = total === 0 ? `<LEDGERENTRIES.LIST>${tag2("LEDGERNAME", payload.party)}<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><ISPARTYLEDGER>Yes</ISPARTYLEDGER><ISZEROVALUED>Yes</ISZEROVALUED>${tag2("AMOUNT", 0)}</LEDGERENTRIES.LIST>` : `<LEDGERENTRIES.LIST>${tag2("LEDGERNAME", payload.party)}<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><ISPARTYLEDGER>Yes</ISPARTYLEDGER>${tag2("AMOUNT", -total)}</LEDGERENTRIES.LIST>`;
  return partyEntry + (cgst > 0 && payload.cgstLedger ? ledgerEntry(payload.cgstLedger, cgst, true) : "") + (sgst > 0 && payload.sgstLedger ? ledgerEntry(payload.sgstLedger, sgst, true) : "") + (igst > 0 && payload.igstLedger ? ledgerEntry(payload.igstLedger, igst, true) : "");
}
function buildAppSalesOrderXml(payload, action, mapping = {}, company = "") {
  const m = { ...DEFAULT_TALLY_MAPPING, ...mapping };
  const voucherType = payload.voucherType || m.voucherType;
  const isStandardSalesOrder = voucherType.toLowerCase() === "sales order";
  const orderReference = isStandardSalesOrder ? payload.orderRef || payload.voucherNo : payload.voucherNo;
  const actionVerb = action === "Create" ? m.createAction : m.alterAction;
  const lines2 = payload.lines || [];
  const goods = round23(lines2.reduce((sum, line) => sum + line.amount, 0));
  const cgst = round23(payload.cgst || 0);
  const sgst = round23(payload.sgst || 0);
  const igst = round23(payload.igst || 0);
  const total = round23(goods + cgst + sgst + igst);
  const dueOn = tallyDay2(payload.dueDate || payload.date);
  const due = `<ORDERDUEDATE P="${dueOn}">${dueOn}</ORDERDUEDATE>`;
  const itemsXml = buildVoucherItemsXml(lines2, orderReference, due, payload.salesLedger);
  const addressLines = (payload.address || []).map((l) => l.trim()).filter(Boolean);
  const addressXml = addressLines.length ? `<ADDRESS.LIST TYPE="String">${addressLines.map((l) => tag2("ADDRESS", l)).join("")}</ADDRESS.LIST>` : "";
  const buyerAddressXml = addressLines.length ? `<BASICBUYERADDRESS.LIST TYPE="String">${addressLines.map((l) => tag2("BASICBUYERADDRESS", l)).join("")}</BASICBUYERADDRESS.LIST>` : "";
  let targetVoucherNo = payload.voucherNo;
  if (action === "Create") {
    targetVoucherNo = payload.orderRef || payload.voucherNo;
  } else if (isStandardSalesOrder) {
    targetVoucherNo = payload.tallyVoucherNo || payload.orderRef || payload.voucherNo;
  }
  const identifyAttr = buildIdentifyAttr(action, isStandardSalesOrder, m.matchAlterationBy, payload.tallyGuid, payload.date, targetVoucherNo);
  const voucherNumberTag = targetVoucherNo ? tag2("VOUCHERNUMBER", targetVoucherNo) : "";
  const voucher = `<VOUCHER${identifyAttr} VCHTYPE="${esc2(voucherType)}" ACTION="${esc2(actionVerb)}" OBJVIEW="Invoice Voucher View"><ALLOWZEROVALUEDENTRIES>Yes</ALLOWZEROVALUEDENTRIES>` + tag2("GUID", payload.tallyGuid) + tag2("REMOTEID", payload.tallyGuid) + tag2("DATE", tallyDate3(payload.date)) + tag2("EFFECTIVEDATE", tallyDate3(payload.date)) + tag2("VOUCHERTYPENAME", voucherType) + voucherNumberTag + tag2("REFERENCE", orderReference) + tag2("PARTYLEDGERNAME", payload.party) + tag2("PARTYNAME", payload.party) + tag2("PARTYMAILINGNAME", payload.party) + tag2("BASICBUYERNAME", payload.party) + tag2("BASICBASEPARTYNAME", payload.party) + tag2("CONSIGNEEMAILINGNAME", payload.party) + addressXml + buyerAddressXml + optional2("STATENAME", payload.state) + optional2("CONSIGNEESTATENAME", payload.state) + optional2("PARTYPINCODE", payload.pin) + optional2("CONSIGNEEPINCODE", payload.pin) + optional2("PARTYGSTIN", payload.gstin) + optional2("CONSIGNEEGSTIN", payload.gstin) + optional2("PLACEOFSUPPLY", payload.state) + optional2("GSTREGISTRATIONTYPE", payload.gstin ? "Regular" : "Unregistered") + "<COUNTRYOFRESIDENCE>India</COUNTRYOFRESIDENCE><CONSIGNEECOUNTRYNAME>India</CONSIGNEECOUNTRYNAME>" + optional2(m.dispatchTags.transporter, payload.transporter) + optional2(m.dispatchTags.deliveryPlace, payload.deliveryPlace) + optional2(m.dispatchTags.agent, payload.agent) + optional2("BASICAGENTNAME", payload.agent) + tag2("NARRATION", payload.narration || "") + "<PERSISTEDVIEW>Invoice Voucher View</PERSISTEDVIEW><ISINVOICE>Yes</ISINVOICE>" + buildSalesOrderLedgerBlock(payload, total, cgst, sgst, igst) + itemsXml + "</VOUCHER>";
  return importEnvelope("Vouchers", company, [voucher]);
}
function buildAppSalesOrderCancelXml(payload, mapping = {}, company = "") {
  const m = { ...DEFAULT_TALLY_MAPPING, ...mapping };
  const voucherType = payload.voucherType || m.voucherType;
  const isStandardSalesOrder = voucherType.toLowerCase() === "sales order";
  const targetVoucherNo = isStandardSalesOrder ? payload.tallyVoucherNo || payload.orderRef || payload.voucherNo : payload.voucherNo;
  const identifyAttr = !isStandardSalesOrder && m.matchAlterationBy === "GUID" ? ` TAGNAME="GUID" TAGVALUE="${esc2(payload.tallyGuid)}"` : ` DATE="${storedDay2(payload.date)}" TAGNAME="Voucher Number" TAGVALUE="${esc2(targetVoucherNo)}"`;
  const voucher = `<VOUCHER${identifyAttr} VCHTYPE="${esc2(voucherType)}" ACTION="${esc2(m.cancelAction)}" OBJVIEW="Invoice Voucher View">` + tag2("GUID", payload.tallyGuid) + tag2("REMOTEID", payload.tallyGuid) + tag2("DATE", tallyDate3(payload.date)) + tag2("VOUCHERTYPENAME", voucherType) + tag2("VOUCHERNUMBER", targetVoucherNo) + tag2("PARTYLEDGERNAME", payload.party) + tag2("NARRATION", payload.reason || payload.narration || "Order cancelled") + (m.useIsCancelledTag ? "<ISCANCELLED>Yes</ISCANCELLED>" : "") + "</VOUCHER>";
  return importEnvelope("Vouchers", company, [voucher]);
}

// src/sync-v2.ts
function classifyTallyError(errorMessages, mapping = DEFAULT_TALLY_MAPPING) {
  const combined = errorMessages.join("; ");
  for (const { code, pattern } of mapping.errorPatterns) {
    if (pattern.test(combined)) {
      return code;
    }
  }
  return "UNKNOWN";
}
function validateLedgersAgainstCache(payload, cache) {
  const checks = [
    [payload.party, "Party", true],
    [payload.salesLedger, "Sales", true],
    [payload.cgstLedger, "CGST", (payload.cgst ?? 0) > 0],
    [payload.sgstLedger, "SGST", (payload.sgst ?? 0) > 0],
    [payload.igstLedger, "IGST", (payload.igst ?? 0) > 0]
  ];
  for (const [name, label, required] of checks) {
    if (name && required && !cache.ledgers.has(name.toLowerCase())) {
      return {
        valid: false,
        errorCode: "LEDGER_MISSING",
        message: `${label} ledger "${name}" does not exist in master cache`
      };
    }
  }
  return { valid: true };
}
function validateOrderAgainstCache(payload, cache, logger, maxAgeMs = 24 * 60 * 60 * 1e3) {
  const age = Date.now() - cache.fetchedAt.getTime();
  if (age > maxAgeMs) {
    logger?.warn(`[MasterCache] Warning: cache is older than ${Math.round(age / 36e5)}h`);
  }
  const ledgerCheck = validateLedgersAgainstCache(payload, cache);
  if (!ledgerCheck.valid) return ledgerCheck;
  if (Array.isArray(payload.lines)) {
    for (let i = 0; i < payload.lines.length; i++) {
      const line = payload.lines[i];
      if (line.item && !cache.items.has(line.item.toLowerCase())) {
        return {
          valid: false,
          errorCode: "ITEM_MISSING",
          message: `Stock item "${line.item}" at line ${i + 1} does not exist in master cache`
        };
      }
      if (line.unit && !cache.units.has(line.unit.toLowerCase())) {
        return {
          valid: false,
          errorCode: "ITEM_MISSING",
          message: `Unit "${line.unit}" at line ${i + 1} does not exist in master cache`
        };
      }
    }
  }
  return { valid: true };
}
var resolvedVoucherTypeCache = /* @__PURE__ */ new Map();
var warnedNumberingCache = /* @__PURE__ */ new Set();
function matchesEventGuid(existing, eventGuid) {
  return existing.guid === eventGuid || !!existing.remoteId && existing.remoteId === eventGuid;
}
async function warnIfStrictAutomaticNumbering(tally, company, voucherType, log2) {
  const key = `${company}::${voucherType}`;
  if (warnedNumberingCache.has(key) || typeof tally.voucherTypeNumbering !== "function") return;
  warnedNumberingCache.add(key);
  try {
    const info = await tally.voucherTypeNumbering(voucherType);
    if (info.exists && info.numberingMethod && /automatic/i.test(info.numberingMethod) && !/manual/i.test(info.numberingMethod)) {
      const msg = `[SyncV2] WARNING: Tally Voucher Type "${voucherType}" uses "${info.numberingMethod}" numbering, which may ignore App Order Numbers on Create. In TallyPrime, set Gateway -> Alter -> Voucher Type -> ${voucherType} -> Method of Voucher Numbering = "Automatic (Manual Override)" or "Manual".`;
      if (log2.warn) log2.warn(msg);
      else log2.info(msg);
    }
  } catch {
  }
}
async function resolveEffectiveVoucherType(tally, company, configured2, log2) {
  if (configured2 !== "App Sales Order" || typeof tally.hasVoucherType !== "function") {
    return configured2;
  }
  const cacheKey = `${company}::${configured2}`;
  const cached = resolvedVoucherTypeCache.get(cacheKey);
  if (cached) return cached;
  const exists = await tally.hasVoucherType(configured2);
  const resolved = exists ? configured2 : "Sales Order";
  if (!exists) {
    log2.info(`[SyncV2] Voucher Type "${configured2}" not found in Tally; falling back to "Sales Order"`);
  }
  resolvedVoucherTypeCache.set(cacheKey, resolved);
  return resolved;
}
async function reportSafely(api, payload, log2) {
  try {
    await api.reportOutboxResult(payload, log2);
    return "ok";
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      log2.warn("[SyncV2] Received 409 on result reporting. Dropping batch to re-claim.");
      return "409";
    }
    throw err;
  }
}
async function reportExistingSynced(api, outboxId, existing, log2) {
  const status = await reportSafely(
    api,
    {
      outboxId,
      status: "synced",
      ...existing.alterId !== void 0 ? { tallyAlterid: existing.alterId } : {},
      ...existing.guid ? { tallyGuid: existing.guid } : {},
      ...existing.voucherNo ? { tallyVoucherNo: existing.voucherNo } : {}
    },
    log2
  );
  return status === "409" ? "409" : "synced";
}
async function handleExistingPreSendVoucher(api, event, voucherNo, existing, log2) {
  if (!matchesEventGuid(existing, event.tallyGuid)) {
    log2.warn(`[SyncV2] Voucher ${voucherNo} already exists in Tally with DIFFERENT GUID (${existing.guid || "unknown"}). Reporting needs_review immediately without create.`);
    const status = await reportSafely(
      api,
      {
        outboxId: event.outboxId,
        status: "needs_review",
        errorCode: "DUPLICATE_NUMBER",
        errorMessage: `Duplicate voucher number "${voucherNo}" exists in Tally with different GUID (${existing.guid || "unknown"})`
      },
      log2
    );
    return status === "409" ? "409" : "blocked";
  }
  const alreadyApplied = event.eventType === "create" || event.eventType === "cancel" && existing.isCancelled;
  if (alreadyApplied) {
    const verb = event.eventType === "cancel" ? "cancelled" : "exists";
    log2.info(`[SyncV2] Voucher ${voucherNo} already ${verb} in Tally with matching GUID. Treating as synced.`);
    return reportExistingSynced(api, event.outboxId, existing, log2);
  }
  if (event.eventType === "alter") {
    log2.info(`[SyncV2] Voucher ${voucherNo} found for alter with matching GUID.`);
  }
  return "proceed";
}
async function preSendLookup(api, tally, event, voucherNo, effectiveVoucherType, log2) {
  log2.info(`[SyncV2] Event has retryCount=${event.retryCount}, attempts=${event.attempts}. Running pre-send voucher lookup for ${voucherNo}...`);
  const payloadObj = event.payload;
  let existing;
  try {
    existing = await tally.lookupVoucher(effectiveVoucherType, voucherNo, event.tallyGuid || void 0, payloadObj?.orderRef);
  } catch (lookupErr) {
    const msg = lookupErr instanceof Error ? lookupErr.message : String(lookupErr);
    log2.warn(`[SyncV2] Tally lookup failed or timed out for ${voucherNo}: ${msg}. Reporting not_ready.`);
    try {
      const status = await reportSafely(api, { outboxId: event.outboxId, status: "not_ready", errorMessage: `Tally voucher lookup failed: ${msg}` }, log2);
      return status === "409" ? "409" : "blocked";
    } catch {
      return "blocked";
    }
  }
  if (!existing.found) return "proceed";
  return handleExistingPreSendVoucher(api, event, voucherNo, existing, log2);
}
function buildXmlForEvent(eventType, payload, mapping, companyName) {
  if (eventType === "cancel") return buildAppSalesOrderCancelXml(payload, mapping, companyName);
  if (eventType === "alter") return buildAppSalesOrderXml(payload, "Alter", mapping, companyName);
  return buildAppSalesOrderXml(payload, "Create", mapping, companyName);
}
async function prepareEventXml(tally, event, voucherNo, effectiveVoucherType, effectiveMapping, mapping, companyName) {
  const payloadObj = event.payload;
  let payloadForTally = effectiveVoucherType !== mapping.voucherType && payloadObj?.voucherType === mapping.voucherType ? { ...payloadObj, voucherType: effectiveVoucherType } : payloadObj;
  if ((event.eventType === "alter" || event.eventType === "cancel") && effectiveVoucherType.toLowerCase() === "sales order" && !payloadForTally?.tallyVoucherNo && event.tallyGuid) {
    try {
      const vLookup = await tally.lookupVoucher(effectiveVoucherType, payloadForTally?.orderRef || voucherNo, event.tallyGuid);
      if (vLookup.found && vLookup.voucherNo) {
        payloadForTally = { ...payloadForTally, tallyVoucherNo: vLookup.voucherNo };
      }
    } catch {
    }
  }
  return buildXmlForEvent(event.eventType, payloadForTally, effectiveMapping, companyName);
}
async function recoverDroppedSend(tally, event, voucherNo, effectiveVoucherType, networkErr, log2) {
  const msg = networkErr instanceof Error ? networkErr.message : String(networkErr);
  log2.warn(`[SyncV2] Network failure/timeout sending XML for ${voucherNo}: ${msg}. Running targeted lookup...`);
  let lookup = { found: false };
  try {
    lookup = await tally.lookupVoucher(effectiveVoucherType, voucherNo);
    if (!lookup.found && effectiveVoucherType === "Sales Order" && event.tallyGuid) {
      lookup = await tally.lookupVoucher(effectiveVoucherType, voucherNo, event.tallyGuid);
    }
  } catch (lookupErr) {
    const lMsg = lookupErr instanceof Error ? lookupErr.message : String(lookupErr);
    log2.warn(`[SyncV2] Targeted lookup failed for ${voucherNo}: ${lMsg}. Treating as transient.`);
  }
  const confirmed = lookup.found && matchesEventGuid(lookup, event.tallyGuid) && (event.eventType === "cancel" ? Boolean(lookup.isCancelled) : event.eventType === "create");
  if (!confirmed) {
    log2.warn(`[SyncV2] Voucher ${voucherNo} (${event.eventType}) not confirmed in Tally after connection drop. Transient failure.`);
    return null;
  }
  log2.info(`[SyncV2] Targeted lookup confirmed ${event.eventType} for ${voucherNo} (GUID ${event.tallyGuid}) in Tally!`);
  return {
    created: event.eventType === "create" ? 1 : 0,
    altered: event.eventType === "cancel" ? 1 : 0,
    deleted: 0,
    combined: 0,
    ignored: 0,
    cancelled: 0,
    exceptions: 0,
    errorCount: 0,
    errors: [],
    alterId: lookup.alterId || 501
  };
}
async function sendWithDropRecovery(tally, event, voucherNo, xml2, ctx) {
  const { effectiveVoucherType, mapping, companyName, log: log2 } = ctx;
  let tallyResponse;
  try {
    tallyResponse = await tally.importXml(xml2);
  } catch (networkErr) {
    return recoverDroppedSend(tally, event, voucherNo, effectiveVoucherType, networkErr, log2);
  }
  if (tallyResponse.errors.length > 0 && effectiveVoucherType === "App Sales Order" && tallyResponse.errors.some((e) => /Voucher Type.*App Sales Order.*does not exist/i.test(e))) {
    log2.info('[SyncV2] Tally reported Voucher Type "App Sales Order" missing; retrying with "Sales Order"');
    resolvedVoucherTypeCache.set(`${companyName}::${mapping.voucherType}`, "Sales Order");
    const fallbackMapping = { ...mapping, voucherType: "Sales Order" };
    const fallbackPayload = { ...event.payload, voucherType: "Sales Order" };
    tallyResponse = await tally.importXml(buildXmlForEvent(event.eventType, fallbackPayload, fallbackMapping, companyName));
  }
  return tallyResponse;
}
async function handleTallyErrorResponse(api, tally, event, voucherNo, errors, ctx) {
  const { effectiveVoucherType, mapping, log: log2 } = ctx;
  const errorCode = classifyTallyError(errors, mapping);
  const errorMessage = errors.join("; ");
  if (errorCode === "DUPLICATE_NUMBER") {
    log2.warn(`[SyncV2] Duplicate voucher number detected for ${voucherNo}. Running targeted single-voucher lookup...`);
    const payloadObj = event.payload;
    const lookup = await tally.lookupVoucher(effectiveVoucherType, voucherNo, event.tallyGuid || void 0, payloadObj?.orderRef);
    if (lookup.found && matchesEventGuid(lookup, event.tallyGuid)) {
      log2.info(`[SyncV2] Voucher ${voucherNo} exists with matching GUID. Treating as synced.`);
      return reportExistingSynced(api, event.outboxId, lookup, log2);
    }
    log2.warn(`[SyncV2] Voucher ${voucherNo} has different GUID or was not matched. Transitioning to needs_review.`);
    const status2 = await reportSafely(
      api,
      {
        outboxId: event.outboxId,
        status: "needs_review",
        errorCode: "DUPLICATE_NUMBER",
        errorMessage: `Duplicate voucher number "${voucherNo}" exists in Tally with different GUID (${lookup.guid || "unknown"})`
      },
      log2
    );
    return status2 === "409" ? "409" : "needs_review";
  }
  log2.warn(`[SyncV2] Tally error for order ${event.orderId} seq ${event.eventSeq}: [${errorCode}] ${errorMessage}`);
  const status = await reportSafely(
    api,
    { outboxId: event.outboxId, status: "needs_review", errorCode, errorMessage },
    log2
  );
  return status === "409" ? "409" : "needs_review";
}
async function validateEventAgainstMasterCache(api, event, orderId, options, log2, counts) {
  const payloadObj = event.payload;
  if (!options.masterCache || !payloadObj || event.eventType === "cancel") return true;
  const validation = validateOrderAgainstCache(payloadObj, options.masterCache, log2, options.maxCacheAgeMs);
  if (validation.valid) return true;
  log2.warn(`[SyncV2] Pre-flight validation failed for order ${orderId} seq ${event.eventSeq}: ${validation.message}`);
  counts.needsReviewCount++;
  const st = await reportSafely(
    api,
    { outboxId: event.outboxId, status: "needs_review", errorCode: validation.errorCode, errorMessage: validation.message },
    log2
  ).catch(() => "ok");
  if (st === "409") counts.aborted409 = true;
  return false;
}
async function runEventPreChecks(api, tally, event, ctx, counts) {
  const cacheOk = await validateEventAgainstMasterCache(api, event, ctx.orderId, ctx.options, ctx.log, counts);
  if (!cacheOk) return "blocked";
  const payloadObj = event.payload;
  if (payloadObj && event.eventType !== "cancel") {
    try {
      const liveCheck = await validateVoucherMasters(
        tally,
        {
          voucherType: ctx.effectiveVoucherType,
          ledgers: [
            payloadObj.party,
            payloadObj.salesLedger,
            (Number(payloadObj.cgst) || 0) > 0 ? payloadObj.cgstLedger : "",
            (Number(payloadObj.sgst) || 0) > 0 ? payloadObj.sgstLedger : "",
            (Number(payloadObj.igst) || 0) > 0 ? payloadObj.igstLedger : ""
          ],
          items: Array.isArray(payloadObj.lines) ? payloadObj.lines.map((l) => l?.item) : []
        },
        ctx.liveMasterCache
      );
      if (!liveCheck.valid) {
        ctx.log.warn(`[SyncV2] Live Tally pre-flight failed for order ${ctx.orderId} seq ${event.eventSeq}: ${liveCheck.message}`);
        counts.needsReviewCount++;
        const st = await reportSafely(
          api,
          { outboxId: event.outboxId, status: "needs_review", errorCode: liveCheck.errorCode, errorMessage: liveCheck.message },
          ctx.log
        ).catch(() => "ok");
        if (st === "409") counts.aborted409 = true;
        return "blocked";
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      ctx.log.warn(`[SyncV2] Live Tally pre-flight lookup error for order ${ctx.orderId} seq ${event.eventSeq}: ${msg}`);
      counts.transientFailureCount++;
      return "blocked";
    }
  }
  if (event.retryCount > 0 || event.attempts > 1) {
    const preStatus = await preSendLookup(api, tally, event, ctx.voucherNo, ctx.effectiveVoucherType, ctx.log);
    if (preStatus === "409") {
      counts.aborted409 = true;
      return "done";
    }
    if (preStatus === "synced") {
      counts.syncedCount++;
      return "done";
    }
    if (preStatus === "blocked") {
      if (!event.tallyGuid || !ctx.voucherNo) counts.needsReviewCount++;
      return "blocked";
    }
  }
  return "proceed";
}
async function readBackCreatedVoucher(tally, effectiveVoucherType, voucherNo, event, orderRef, log2) {
  if (event.eventType === "cancel" || typeof tally.lookupVoucher !== "function") return {};
  try {
    let after = await tally.lookupVoucher(effectiveVoucherType, voucherNo);
    if (!after.found && (event.tallyGuid || orderRef)) {
      after = await tally.lookupVoucher(effectiveVoucherType, voucherNo, event.tallyGuid, orderRef);
    }
    if (!after.found) return {};
    let numberingWarning;
    if (after.voucherNo && voucherNo && after.voucherNo !== voucherNo) {
      numberingWarning = `Tally assigned voucher number "${after.voucherNo}" instead of "${voucherNo}". Set Tally Voucher Type "${effectiveVoucherType}" -> Method of Voucher Numbering = "Automatic (Manual Override)" or "Manual" so Voucher No. always matches Order No.`;
      log2.warn(`[SyncV2] ${numberingWarning}`);
    }
    return {
      ...after.alterId !== void 0 ? { tallyAlterid: after.alterId } : {},
      ...after.guid ? { tallyGuid: after.guid } : {},
      ...after.voucherNo ? { tallyVoucherNo: after.voucherNo } : {},
      ...numberingWarning ? { numberingWarning } : {}
    };
  } catch {
    return {};
  }
}
async function settleSyncedEvent(api, tally, target, ctx, counts) {
  const { event, orderId, voucherNo, expectedOrderRef, alterId } = target;
  const { effectiveVoucherType, log: log2 } = ctx;
  const readBack = await readBackCreatedVoucher(tally, effectiveVoucherType, voucherNo, event, expectedOrderRef, log2);
  const st = await reportSafely(
    api,
    {
      outboxId: event.outboxId,
      status: "synced",
      tallyAlterid: readBack.tallyAlterid ?? alterId,
      ...readBack.tallyGuid ? { tallyGuid: readBack.tallyGuid } : {},
      ...readBack.tallyVoucherNo ? { tallyVoucherNo: readBack.tallyVoucherNo } : {},
      ...readBack.numberingWarning ? { numberingWarning: readBack.numberingWarning } : {}
    },
    log2
  );
  if (st === "409") {
    counts.aborted409 = true;
    return "ok";
  }
  counts.syncedCount++;
  log2.info(`[SyncV2] Successfully pushed order ${orderId} seq ${event.eventSeq} (${readBack.tallyVoucherNo || voucherNo})`);
  return "ok";
}
async function processSingleV2Event(api, tally, event, orderId, options, ctx, counts) {
  const { effectiveVoucherType, effectiveMapping, mapping, companyName, liveMasterCache, log: log2 } = ctx;
  counts.processedCount++;
  const payloadObj = event.payload;
  const voucherNo = payloadObj?.orderRef || event.voucherNo || payloadObj?.voucherNo;
  const preCheck = await runEventPreChecks(api, tally, event, { orderId, voucherNo, effectiveVoucherType, options, liveMasterCache, log: log2 }, counts);
  if (preCheck === "done") return "ok";
  if (preCheck === "blocked") return "blocked";
  let xml2;
  try {
    xml2 = await prepareEventXml(tally, event, voucherNo, effectiveVoucherType, effectiveMapping, mapping, companyName);
  } catch (buildErr) {
    log2.error(`[SyncV2] Failed to build XML for outbox ${event.outboxId}:`, buildErr);
    counts.needsReviewCount++;
    const msg = buildErr instanceof Error ? buildErr.message : String(buildErr);
    const st = await reportSafely(api, { outboxId: event.outboxId, status: "needs_review", errorCode: "UNKNOWN", errorMessage: `XML build error: ${msg}` }, log2).catch(() => "ok");
    if (st === "409") counts.aborted409 = true;
    return "blocked";
  }
  const tallyResponse = await sendWithDropRecovery(tally, event, voucherNo, xml2, ctx);
  if (!tallyResponse) {
    counts.transientFailureCount++;
    return "blocked";
  }
  const appliedCount = (tallyResponse.created || 0) + (tallyResponse.altered || 0) + (tallyResponse.deleted || 0) + (tallyResponse.combined || 0) + (tallyResponse.cancelled || 0);
  const hasExceptions = (tallyResponse.exceptions || 0) > 0;
  const hasErrorCount = (tallyResponse.errorCount || 0) > 0;
  if (tallyResponse.errors.length === 0 && !hasExceptions && !hasErrorCount && appliedCount > 0) {
    return settleSyncedEvent(
      api,
      tally,
      { event, orderId, voucherNo, expectedOrderRef: payloadObj?.orderRef, alterId: tallyResponse.alterId },
      ctx,
      counts
    );
  }
  const effectiveErrors = tallyResponse.errors.length ? tallyResponse.errors : [`Tally did not import the voucher (created/altered=${appliedCount}, exceptions=${tallyResponse.exceptions || 0}, errors=${tallyResponse.errorCount || 0})`];
  const errOutcome = await handleTallyErrorResponse(api, tally, event, voucherNo, effectiveErrors, ctx);
  if (errOutcome === "409") {
    counts.aborted409 = true;
    return "ok";
  }
  if (errOutcome === "synced") {
    counts.syncedCount++;
    return "ok";
  }
  counts.needsReviewCount++;
  return "blocked";
}
async function runV2SyncCycle(api, tally, options = {}) {
  const log2 = options.logger || console;
  const loaded = loadMapping(options.mappingPath);
  const mapping = { ...loaded, ...options.mapping };
  if (typeof api.flushPendingResults === "function") {
    try {
      await api.flushPendingResults(log2);
    } catch (flushErr) {
      const msg = flushErr instanceof Error ? flushErr.message : String(flushErr);
      log2.warn(`[SyncV2] Failed to flush pending results: ${msg}. Will retry next cycle.`);
    }
  }
  const readiness = await tally.checkReadiness(options.expectedCompany ?? "", 1e4);
  if (!readiness.ready) {
    log2.warn(`[SyncV2] Tally Prime is not ready: ${readiness.reason}. Sleeping until next cycle.`);
    return {
      readinessOk: false,
      notReadyReason: readiness.reason,
      claimedCount: 0,
      processedCount: 0,
      syncedCount: 0,
      needsReviewCount: 0,
      transientFailureCount: 0,
      failedCount: 0,
      aborted409: false
    };
  }
  setEduMode2(await tally.isEducationalMode().catch(() => false));
  if (options.shutdown?.isShuttingDown) {
    return {
      readinessOk: true,
      claimedCount: 0,
      processedCount: 0,
      syncedCount: 0,
      needsReviewCount: 0,
      transientFailureCount: 0,
      failedCount: 0,
      aborted409: false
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
      aborted409: false
    };
  }
  const effectiveVoucherType = await resolveEffectiveVoucherType(tally, options.expectedCompany ?? "", mapping.voucherType, log2);
  await warnIfStrictAutomaticNumbering(tally, options.expectedCompany ?? "", effectiveVoucherType, log2);
  const effectiveMapping = effectiveVoucherType === mapping.voucherType ? mapping : { ...mapping, voucherType: effectiveVoucherType };
  const liveMasterCache = new MasterLookupCache();
  const companyName = options.expectedCompany ?? "";
  log2.info(`[SyncV2] Claimed ${items.length} outbox event(s). Processing...`);
  const orderGroups = /* @__PURE__ */ new Map();
  for (const item of items) {
    const list = orderGroups.get(item.orderId) || [];
    list.push(item);
    orderGroups.set(item.orderId, list);
  }
  const counts = { processedCount: 0, syncedCount: 0, needsReviewCount: 0, transientFailureCount: 0, failedCount: 0, aborted409: false };
  await [...orderGroups.entries()].reduce(
    (groupChain, [orderId, events]) => groupChain.then(async () => {
      if (counts.aborted409 || options.shutdown?.isShuttingDown) return;
      events.sort((a, b) => a.eventSeq - b.eventSeq);
      let orderBlocked = false;
      const sendCtx = { effectiveVoucherType, effectiveMapping, mapping, companyName, liveMasterCache, log: log2 };
      await events.reduce(
        (eventChain, event) => eventChain.then(async () => {
          if (counts.aborted409 || options.shutdown?.isShuttingDown) return;
          if (orderBlocked) {
            log2.warn(`[SyncV2] Order ${orderId} earlier event failed; skipping subsequent event seq ${event.eventSeq} this cycle.`);
            return;
          }
          const runEvent = () => processSingleV2Event(api, tally, event, orderId, options, sendCtx, counts);
          const outcome = options.shutdown ? await options.shutdown.track(runEvent) : await runEvent();
          if (outcome === "blocked") orderBlocked = true;
        }),
        Promise.resolve()
      );
    }),
    Promise.resolve()
  );
  return {
    readinessOk: true,
    claimedCount: items.length,
    ...counts
  };
}

// src/shutdown.ts
var ShutdownController = class {
  shuttingDown = false;
  inFlight = 0;
  idleWaiters = [];
  sleepCancels = /* @__PURE__ */ new Set();
  get isShuttingDown() {
    return this.shuttingDown;
  }
  get inFlightCount() {
    return this.inFlight;
  }
  requestShutdown() {
    if (this.shuttingDown) return;
    this.shuttingDown = true;
    for (const cancel of this.sleepCancels) cancel();
    this.sleepCancels.clear();
  }
  async track(fn) {
    this.inFlight++;
    try {
      return await fn();
    } finally {
      this.inFlight--;
      if (this.inFlight === 0) {
        while (this.idleWaiters.length) {
          this.idleWaiters.shift()?.();
        }
      }
    }
  }
  waitForIdle(timeoutMs = Number(process.env.CZ_SHUTDOWN_TIMEOUT_MS) || 15e3) {
    if (this.inFlight === 0) return Promise.resolve(true);
    return new Promise((resolve5) => {
      let settled = false;
      const onIdle = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve5(true);
      };
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        const idx = this.idleWaiters.indexOf(onIdle);
        if (idx >= 0) this.idleWaiters.splice(idx, 1);
        resolve5(false);
      }, timeoutMs);
      this.idleWaiters.push(onIdle);
    });
  }
  interruptibleSleep(ms) {
    if (this.shuttingDown || ms <= 0) return Promise.resolve();
    return new Promise((resolve5) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        this.sleepCancels.delete(finish);
        resolve5();
      };
      const timer = setTimeout(finish, ms);
      this.sleepCancels.add(finish);
    });
  }
};

// src/lock.ts
var import_node_crypto2 = require("node:crypto");
var import_node_fs5 = require("node:fs");
var import_node_path5 = require("node:path");
var import_node_os = require("node:os");
function isProcessRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e?.code === "EPERM";
  }
}
function parseLockMeta(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) return { pid: Number(trimmed) };
  try {
    const parsed = JSON.parse(trimmed);
    if (typeof parsed.pid === "number" && parsed.pid > 0) {
      return { pid: parsed.pid, token: typeof parsed.token === "string" ? parsed.token : void 0 };
    }
  } catch {
    return null;
  }
  return null;
}
function acquireInstanceLock(companyId, customDir) {
  const dir = customDir ? (0, import_node_path5.resolve)(process.cwd(), customDir) : (0, import_node_os.tmpdir)();
  const safeId = companyId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const lockPath = (0, import_node_path5.resolve)(dir, `cz-connector-${safeId}.lock`);
  const token = (0, import_node_crypto2.randomUUID)();
  const payload = JSON.stringify({
    pid: process.pid,
    token,
    startedAt: (/* @__PURE__ */ new Date()).toISOString(),
    companyId
  });
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      (0, import_node_fs5.writeFileSync)(lockPath, payload, { encoding: "utf8", flag: "wx" });
      break;
    } catch (err) {
      if (err?.code !== "EEXIST") throw err;
      const existing = (0, import_node_fs5.existsSync)(lockPath) ? parseLockMeta((0, import_node_fs5.readFileSync)(lockPath, "utf8")) : null;
      if (existing && isProcessRunning(existing.pid)) {
        throw new Error(
          `[SingleInstanceLock] Refusing to start: Another connector process (PID ${existing.pid}) is already running for company "${companyId}".`
        );
      }
      try {
        (0, import_node_fs5.unlinkSync)(lockPath);
      } catch {
      }
      if (attempt === 2) {
        (0, import_node_fs5.writeFileSync)(lockPath, payload, { encoding: "utf8", flag: "wx" });
      }
    }
  }
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    try {
      if (!(0, import_node_fs5.existsSync)(lockPath)) return;
      const current = parseLockMeta((0, import_node_fs5.readFileSync)(lockPath, "utf8"));
      if (current && current.pid === process.pid && (!current.token || current.token === token)) {
        (0, import_node_fs5.unlinkSync)(lockPath);
      }
    } catch {
    }
  };
  return { lockPath, release };
}

// src/logger.ts
var import_node_fs6 = require("node:fs");
var import_node_path6 = require("node:path");
var RollingLogger = class {
  logDir;
  maxSizeBytes;
  consoleOutput;
  constructor(options = {}) {
    this.logDir = options.logDir ? (0, import_node_path6.resolve)(process.cwd(), options.logDir) : (0, import_node_path6.resolve)(process.cwd(), "logs");
    this.maxSizeBytes = options.maxSizeBytes || 10 * 1024 * 1024;
    this.consoleOutput = options.consoleOutput !== false;
    if (!(0, import_node_fs6.existsSync)(this.logDir)) {
      (0, import_node_fs6.mkdirSync)(this.logDir, { recursive: true });
    }
  }
  getTodayLogFile() {
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    return (0, import_node_path6.resolve)(this.logDir, `connector-${today}.log`);
  }
  rollIfNeeded(filePath) {
    if (!(0, import_node_fs6.existsSync)(filePath)) return;
    try {
      const stats = (0, import_node_fs6.statSync)(filePath);
      if (stats.size >= this.maxSizeBytes) {
        const rolledPath = `${filePath}.${Date.now()}`;
        (0, import_node_fs6.renameSync)(filePath, rolledPath);
      }
    } catch {
    }
  }
  write(level, message, err) {
    const ts = (/* @__PURE__ */ new Date()).toISOString();
    let text2 = `${ts} [${level}] ${message}`;
    if (err) {
      let errStr = "";
      if (err instanceof Error) errStr = `${err.message}
${err.stack || ""}`;
      else if (typeof err === "string") errStr = err;
      else errStr = JSON.stringify(err);
      text2 += `
  Error: ${errStr}`;
    }
    if (this.consoleOutput) {
      if (level === "ERROR") {
        console.error(text2);
      } else if (level === "WARN") {
        console.warn(text2);
      } else {
        console.log(text2);
      }
    }
    try {
      const logFile = this.getTodayLogFile();
      this.rollIfNeeded(logFile);
      (0, import_node_fs6.appendFileSync)(logFile, text2 + "\n", "utf8");
    } catch (fsErr) {
      console.error(`[RollingLogger] Failed to write to log file:`, fsErr);
    }
  }
  info(msg) {
    this.write("INFO", msg);
  }
  warn(msg) {
    this.write("WARN", msg);
  }
  error(msg, err) {
    this.write("ERROR", msg, err);
  }
};

// src/lifecycle.ts
function checkTokenExpiry(token, logger) {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return { valid: false, warnExpiringSoon: false };
    const payloadJson = Buffer.from(parts[1], "base64url").toString("utf8");
    const payload = JSON.parse(payloadJson);
    if (!payload.exp) return { valid: true, warnExpiringSoon: false };
    const expiresAt = new Date(payload.exp * 1e3);
    const msRemaining = expiresAt.getTime() - Date.now();
    const daysRemaining = Math.max(0, Math.round(msRemaining / (24 * 60 * 60 * 1e3)));
    const warnExpiringSoon = daysRemaining < 7;
    if (warnExpiringSoon) {
      logger?.warn(
        `[TOKEN EXPIRY WARNING] Connector token expires in ${daysRemaining} day(s) on ${expiresAt.toISOString()}. Please generate and rotate a new token in CPM Admin to avoid sync disruption.`
      );
    }
    return {
      valid: msRemaining > 0,
      expiresAt,
      daysRemaining,
      warnExpiringSoon
    };
  } catch {
    return { valid: false, warnExpiringSoon: false };
  }
}
function logCycleHeartbeat(stats, logger) {
  const statusStr = stats.readiness ? "Tally OK" : `Not Ready (${stats.reason || "unknown"})`;
  const line = `[Heartbeat] Cycle #${stats.cycleNum} | Status: ${statusStr} | Claimed: ${stats.claimed} | Synced: ${stats.synced} | NeedsReview: ${stats.needsReview} | Retryable: ${stats.transientFail}`;
  if ("info" in logger) {
    logger.info(line);
  } else {
    console.log(line);
  }
}

// src/verify-tally.ts
var import_node_crypto3 = require("node:crypto");
var import_node_fs7 = require("node:fs");
var import_node_path7 = require("node:path");
async function runWriteImportStep(tally, items, step) {
  const start = Date.now();
  let res = {};
  let threw = false;
  try {
    res = await tally.importXml(step.xml);
  } catch (err) {
    threw = true;
    res = { errors: [err.message] };
  }
  const ok = step.isSuccess(res, threw);
  items.push({
    name: step.name,
    passed: ok,
    details: step.details(res, ok),
    durationMs: Date.now() - start,
    rawResponse: JSON.stringify(res),
    rawError: res.errors?.join("; ")
  });
}
async function runWriteVerificationSuite(tally, config, target, items, log2) {
  const { mapping, voucherType, testParty, testItem } = target;
  log2.info("--- Running Write Verification Tests against Test Company ---");
  const testVoucherNo = `APP/26-27/VERIFY-${(0, import_node_crypto3.randomInt)(1e3, 1e4)}`;
  const testGuid = `verify-${Date.now()}-0000-0000-000000000000`;
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const testPayload = {
    voucherType,
    voucherNo: testVoucherNo,
    tallyGuid: testGuid,
    date: today,
    party: testParty,
    address: ["Test Address Line 1", "Test City"],
    state: "Tamil Nadu",
    salesLedger: config.ledgers?.sales || "Domestic Sales",
    cgstLedger: config.ledgers?.cgst || "Output CGST A/C",
    sgstLedger: config.ledgers?.sgst || "Output SGST A/C",
    cgst: 25,
    sgst: 25,
    total: 1050,
    lines: [{ item: testItem, qty: 10, unit: "Mtr", rate: 100, amount: 1e3 }],
    narration: "verify-tally test write order"
  };
  const createXml = buildAppSalesOrderXml(testPayload, "Create", mapping);
  await runWriteImportStep(tally, items, {
    name: "Write Test 1: Create Test Order",
    xml: createXml,
    isSuccess: (res, threw) => !threw && res.created === 1 && res.errors.length === 0,
    details: (res, ok) => ok ? `Successfully created test order ${testVoucherNo} (ALTERID: ${res.alterId || "N/A"})` : `Failed to create test order: ${res.errors?.join("; ") || "Unknown error"}`
  });
  await runWriteImportStep(tally, items, {
    name: "Write Test 2: Duplicate Voucher Rejection Check",
    xml: createXml,
    isSuccess: (res, threw) => threw || res.created === 0 && res.errors.length > 0,
    details: (res, ok) => ok ? `Duplicate voucher creation properly rejected with: "${res.errors?.join("; ")}"` : "WARNING: Tally did not reject duplicate voucher number! Prevent Duplicates may be disabled."
  });
  const alterPayload = {
    ...testPayload,
    lines: [{ item: testItem, qty: 20, unit: "Mtr", rate: 100, amount: 2e3 }],
    cgst: 50,
    sgst: 50,
    total: 2100
  };
  await runWriteImportStep(tally, items, {
    name: "Write Test 3: Alter Existing Voucher",
    xml: buildAppSalesOrderXml(alterPayload, "Alter", mapping),
    isSuccess: (res, threw) => !threw && (res.altered === 1 || res.created === 1) && res.errors.length === 0,
    details: (res, ok) => ok ? `Successfully altered test voucher ${testVoucherNo}` : `Failed to alter voucher: ${res.errors?.join("; ")}`
  });
  const startW4 = Date.now();
  const lookup = await tally.lookupVoucher(voucherType, testVoucherNo);
  const lookupPassed = lookup.found && (lookup.guid === testGuid || !lookup.guid);
  items.push({
    name: "Write Test 4: Targeted Lookup by Number & GUID",
    passed: lookupPassed,
    details: lookupPassed ? `Found voucher ${testVoucherNo} in Tally (GUID: "${lookup.guid || "present"}", ALTERID: ${lookup.alterId || "N/A"})` : `Voucher ${testVoucherNo} was not found via targeted lookup after create/alter`,
    durationMs: Date.now() - startW4,
    rawResponse: JSON.stringify(lookup)
  });
  await runWriteImportStep(tally, items, {
    name: "Write Test 5: Cancel Voucher",
    xml: buildAppSalesOrderCancelXml(testPayload, mapping),
    isSuccess: (res, threw) => !threw && res.errors.length === 0,
    details: (res, ok) => ok ? `Successfully cancelled test voucher ${testVoucherNo}` : `Failed to cancel voucher: ${res.errors?.join("; ")}`
  });
}
async function verifyCompanyReadiness(config, tally, tallyUrl, isWrite, items, log2) {
  if (config.verifyMode !== true) {
    throw new Error(
      '[VERIFY-TALLY SAFETY] Refusing to run: config must have "verifyMode": true to prevent accidental execution against production books.'
    );
  }
  if (!config.testCompanyName?.trim()) {
    throw new Error(
      '[VERIFY-TALLY SAFETY] Refusing to run: config must specify "testCompanyName" (e.g. "Centuary Test Company").'
    );
  }
  const startPing = Date.now();
  const readiness = await tally.checkReadiness(config.testCompanyName, 1e4);
  const pingDuration = Date.now() - startPing;
  if (!readiness.ready && (readiness.reason === "timeout" || readiness.reason === "unreachable" || readiness.reason === "error" || readiness.reason === "no_company")) {
    items.push({
      name: "Tally Prime HTTP Connectivity",
      passed: false,
      details: `Failed to connect or readiness check failed: ${readiness.reason}`,
      durationMs: pingDuration
    });
    return { ok: false, report: buildReport(config.testCompanyName, tallyUrl, isWrite, items) };
  }
  items.push({
    name: "Tally Prime HTTP Connectivity",
    passed: true,
    details: `Connected to Tally Prime on ${tallyUrl} in ${pingDuration}ms`,
    durationMs: pingDuration
  });
  const openCompany = readiness.ready ? readiness.company : "";
  const companyMatch = readiness.ready && openCompany.toLowerCase().trim() === config.testCompanyName.toLowerCase().trim();
  items.push({
    name: "Test Company Guard",
    passed: companyMatch,
    details: companyMatch ? `Open company "${openCompany}" matches test company name.` : `SAFETY REFUSAL: Open company in Tally is "${openCompany}", which does NOT match configured testCompanyName "${config.testCompanyName}". Aborting.`,
    durationMs: 0
  });
  if (!companyMatch) {
    log2.error(`[VERIFY-TALLY SAFETY] Refusing to execute against open company "${openCompany}".`);
    return { ok: false, report: buildReport(openCompany || config.testCompanyName, tallyUrl, isWrite, items) };
  }
  return { ok: true, companyName: config.testCompanyName };
}
async function verifyRequiredLedgers(tally, config, items) {
  const salesLedgerName = config.ledgers?.sales || "Domestic Sales";
  const requiredLedgers = [
    { label: "Sales Ledger", name: salesLedgerName },
    { label: "CGST Ledger", name: config.ledgers?.cgst || "Output CGST A/C" },
    { label: "SGST Ledger", name: config.ledgers?.sgst || "Output SGST A/C" },
    { label: "IGST Ledger", name: config.ledgers?.igst || "IGST Output A/C" }
  ];
  const esc3 = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  for (const ledger of requiredLedgers) {
    const startLedger = Date.now();
    let ledgerFound = false;
    let rawLedgerXml = "";
    try {
      const tdl = `<COLLECTION NAME="CzVerifyLedger"><TYPE>Ledger</TYPE><FETCH>NAME, PARENT</FETCH><FILTER>CzLFilter</FILTER></COLLECTION><SYSTEM TYPE="Formulae" NAME="CzLFilter">$$ExactMatch:$Name:"${esc3(ledger.name)}"</SYSTEM>`;
      rawLedgerXml = await tally.post(
        `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>CzVerifyLedger</ID></HEADER><BODY><DESC><TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`
      );
      ledgerFound = rawLedgerXml.includes(`<NAME>${ledger.name}</NAME>`) || rawLedgerXml.includes(`NAME="${ledger.name}"`);
    } catch {
    }
    items.push({
      name: `Ledger Check: ${ledger.label} ("${ledger.name}")`,
      passed: ledgerFound,
      details: ledgerFound ? `Found ledger "${ledger.name}" in Tally.` : `Ledger "${ledger.name}" was NOT found in Tally.`,
      durationMs: Date.now() - startLedger,
      rawResponse: rawLedgerXml
    });
  }
}
async function runVerifyTally(config, options = {}) {
  const log2 = options.logger || console;
  const isWrite = Boolean(options.write);
  const items = [];
  log2.info("================================================================");
  log2.info(" Centuary Tally Prime Verification Tool (verify-tally)           ");
  log2.info(` Mode: ${isWrite ? "READ + WRITE (--write enabled)" : "READ-ONLY (safe)"}`);
  log2.info("================================================================");
  const tallyUrl = config.tallyUrl || "http://localhost:9000";
  const tally = new TallyClient(tallyUrl);
  const mapping = loadMapping(config.mappingPath);
  const voucherType = mapping.voucherType || "App Sales Order";
  const readinessCheck = await verifyCompanyReadiness(config, tally, tallyUrl, isWrite, items, log2);
  if (!readinessCheck.ok) return readinessCheck.report;
  const openCompany = readinessCheck.companyName;
  const startVchCheck = Date.now();
  let vchTypeExists = false;
  let vchTypeDetails = "";
  let rawVchTypeXml = "";
  try {
    const tdl = `<COLLECTION NAME="CzVerifyVchType"><TYPE>VoucherType</TYPE><FETCH>NAME, PARENT, NUMBERINGMETHOD, PREVENTDUPLICATES</FETCH><FILTER>CzVchTypeFilter</FILTER></COLLECTION><SYSTEM TYPE="Formulae" NAME="CzVchTypeFilter">$$ExactMatch:$Name:"${voucherType}"</SYSTEM>`;
    rawVchTypeXml = await tally.post(
      `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>CzVerifyVchType</ID></HEADER><BODY><DESC><TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`
    );
    vchTypeExists = rawVchTypeXml.includes(`<NAME>${voucherType}</NAME>`) || rawVchTypeXml.includes(`NAME="${voucherType}"`);
    const isManual = /<NUMBERINGMETHOD>Manual<\/NUMBERINGMETHOD>/i.test(rawVchTypeXml);
    const isPreventDup = /<PREVENTDUPLICATES>Yes<\/PREVENTDUPLICATES>/i.test(rawVchTypeXml);
    const manualFlag = isManual ? "YES" : "NO";
    const preventDupFlag = isPreventDup ? "YES" : "NO";
    vchTypeDetails = vchTypeExists ? `Voucher type "${voucherType}" exists. Manual Numbering: ${manualFlag}, Prevent Duplicates: ${preventDupFlag}` : `Voucher type "${voucherType}" does NOT exist in company "${openCompany}". Please create it under Parent "Sales Order".`;
  } catch (err) {
    vchTypeDetails = `Error checking voucher type: ${err.message}`;
  }
  items.push({
    name: `Voucher Type: "${voucherType}"`,
    passed: vchTypeExists,
    details: vchTypeDetails,
    durationMs: Date.now() - startVchCheck,
    rawResponse: rawVchTypeXml
  });
  await verifyRequiredLedgers(tally, config, items);
  const testParty = config.testParty || "Acme Cottons";
  const startParty = Date.now();
  let partyFound = false;
  try {
    const esc3 = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    const tdl = `<COLLECTION NAME="CzVerifyParty"><TYPE>Ledger</TYPE><FETCH>NAME, PARENT</FETCH><FILTER>CzPFilter</FILTER></COLLECTION><SYSTEM TYPE="Formulae" NAME="CzPFilter">$$ExactMatch:$Name:"${esc3(testParty)}"</SYSTEM>`;
    const xml2 = await tally.post(
      `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>CzVerifyParty</ID></HEADER><BODY><DESC><TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`
    );
    partyFound = xml2.includes(`<NAME>${testParty}</NAME>`) || xml2.includes(`NAME="${testParty}"`);
  } catch {
  }
  items.push({
    name: `Test Party Ledger ("${testParty}")`,
    passed: partyFound,
    details: partyFound ? `Party "${testParty}" found in Tally.` : `Party "${testParty}" not found.`,
    durationMs: Date.now() - startParty
  });
  const testItem = config.testItem || "Premium Poplin";
  const startItem = Date.now();
  let itemFound = false;
  try {
    const esc3 = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    const tdl = `<COLLECTION NAME="CzVerifyItem"><TYPE>StockItem</TYPE><FETCH>NAME, BASEUNITS</FETCH><FILTER>CzIFilter</FILTER></COLLECTION><SYSTEM TYPE="Formulae" NAME="CzIFilter">$$ExactMatch:$Name:"${esc3(testItem)}"</SYSTEM>`;
    const xml2 = await tally.post(
      `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>CzVerifyItem</ID></HEADER><BODY><DESC><TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`
    );
    itemFound = xml2.includes(`<NAME>${testItem}</NAME>`) || xml2.includes(`NAME="${testItem}"`);
  } catch {
  }
  items.push({
    name: `Test Stock Item ("${testItem}")`,
    passed: itemFound,
    details: itemFound ? `Stock Item "${testItem}" found in Tally.` : `Stock Item "${testItem}" not found.`,
    durationMs: Date.now() - startItem
  });
  const startLookup = Date.now();
  await tally.lookupVoucher(voucherType, "NON-EXISTENT-VOUCHER-TEST");
  const lookupTiming = Date.now() - startLookup;
  items.push({
    name: "Targeted Single-Voucher Lookup Speed",
    passed: lookupTiming < 1e3,
    details: `Single-voucher TDL lookup completed in ${lookupTiming}ms (target: <1000ms)`,
    durationMs: lookupTiming
  });
  if (isWrite) {
    await runWriteVerificationSuite(tally, config, { mapping, voucherType, testParty, testItem }, items, log2);
  }
  const report = buildReport(openCompany, tallyUrl, isWrite, items);
  const reportPathJson = options.reportPath || (0, import_node_path7.resolve)(process.cwd(), "verify-report.json");
  const reportPathTxt = options.reportPath?.replace(/\.json$/, ".txt") || (0, import_node_path7.resolve)(process.cwd(), "verify-report.txt");
  (0, import_node_fs7.writeFileSync)(reportPathJson, JSON.stringify(report, null, 2), "utf8");
  (0, import_node_fs7.writeFileSync)(reportPathTxt, formatReadableReport(report), "utf8");
  log2.info(`[verify-tally] Saved verification reports to:
  JSON: ${reportPathJson}
  Text: ${reportPathTxt}`);
  return report;
}
function buildReport(company, url, isWrite, items) {
  const passed = items.every((i) => i.passed);
  const total = items.length;
  const passedCount = items.filter((i) => i.passed).length;
  const failedCount = total - passedCount;
  return {
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    companyName: company,
    tallyUrl: url,
    writeMode: isWrite,
    passed,
    items,
    summary: {
      total,
      passed: passedCount,
      failed: failedCount
    }
  };
}
function formatReadableReport(report) {
  const border = "========================================================================";
  const lines2 = [
    border,
    "         CENTUARY TALLY CONNECTOR - PRE-FLIGHT VERIFICATION REPORT      ",
    border,
    ` Timestamp   : ${report.timestamp}`,
    ` Company     : ${report.companyName}`,
    ` Tally URL   : ${report.tallyUrl}`,
    ` Mode        : ${report.writeMode ? "READ + WRITE (--write)" : "READ-ONLY"}`,
    ` Overall     : ${report.passed ? "PASSED (READY FOR SYNC)" : "FAILED (ACTION REQUIRED)"}`,
    ` Summary     : ${report.summary.passed} Passed / ${report.summary.total} Total (${report.summary.failed} Failed)`,
    "------------------------------------------------------------------------",
    " CHECKLIST RESULTS:"
  ];
  for (let idx = 0; idx < report.items.length; idx++) {
    const item = report.items[idx];
    const mark = item.passed ? "[PASS]" : "[FAIL]";
    lines2.push(` ${idx + 1}. ${mark} ${item.name} (${item.durationMs}ms)`, `    Details : ${item.details}`);
    if (item.rawError) {
      lines2.push(`    Error   : ${item.rawError}`);
    }
  }
  lines2.push(border, " Please email this report to your Centuary support team for sign-off.   ", border);
  return lines2.join("\n");
}

// src/multi-tally.ts
var DEFAULT_TALLY_URL = "http://localhost:9000";
var AUTO_SCAN_PORTS = [9e3, 9001, 9002, 9003, 9004, 9005, 9006, 9007, 9008, 9009, 9010];
var normalizeKey = (name) => name.trim().toLowerCase();
function stripSlash(url) {
  return url.trim().replace(/\/+$/, "");
}
function candidateTallyUrls(config, fromPlatform) {
  const explicit = [config.tallyUrl, ...config.tallyUrls ?? [], fromPlatform, DEFAULT_TALLY_URL].map((u) => u ? stripSlash(u) : "").filter(Boolean);
  const seen = new Set(explicit);
  const primary = explicit[0] ?? DEFAULT_TALLY_URL;
  try {
    const parsed = new URL(primary);
    for (const port of AUTO_SCAN_PORTS) {
      seen.add(`${parsed.protocol}//${parsed.hostname}:${port}`);
    }
  } catch {
    for (const port of AUTO_SCAN_PORTS) {
      seen.add(`http://localhost:${port}`);
    }
  }
  return [...seen];
}
async function discoverTallyCompanies(config, fromPlatform, createClient = (url, company = "") => new TallyClient(url, company)) {
  const candidates = candidateTallyUrls(config, fromPlatform);
  const perUrl = await Promise.all(
    candidates.map(async (url) => {
      const client = createClient(url, "");
      const ok = await client.reachable(1200).catch(() => false);
      if (!ok) return { url, ok: false, companies: [] };
      const companies2 = await client.companiesDetailed().catch(() => []);
      return { url, ok: true, companies: companies2 };
    })
  );
  const urls = [];
  const companies = [];
  const urlByCompany = /* @__PURE__ */ new Map();
  for (const entry of perUrl) {
    if (!entry.ok) continue;
    urls.push(entry.url);
    for (const company of entry.companies) {
      const key = normalizeKey(company.name);
      if (!key || urlByCompany.has(key)) continue;
      urlByCompany.set(key, entry.url);
      companies.push(company);
    }
  }
  return { reachable: urls.length > 0, companies, urlByCompany, urls };
}
function tallyUrlForCompany(discovery, companyName, fallbackUrl) {
  return discovery.urlByCompany.get(normalizeKey(companyName)) ?? fallbackUrl;
}

// src/main.ts
var TASK = "Centuary Tally Connector";
var CHECK_IN_MS = 3e4;
var BUSY_CHECK_IN_MS = 5e3;
var BUSY_MS = 3 * 6e4;
var LOCAL_TALLY = "http://localhost:9000";
var xml = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
var agent = `centuary-tally-connector/${package_default.version}`;
function stripTrailingSlash2(url) {
  let end2 = url.length;
  while (end2 > 0 && url.codePointAt(end2 - 1) === 47) {
    end2--;
  }
  return url.slice(0, end2);
}
function runSchtasks(args, stdio = "inherit") {
  const systemRoot = process.env.SystemRoot ?? process.env.windir ?? String.raw`C:\Windows`;
  const schtasksPath = (0, import_node_path8.join)(systemRoot, "System32", "schtasks.exe");
  const safeEnv = {
    ...process.env,
    PATH: `${(0, import_node_path8.join)(systemRoot, "System32")};${systemRoot}`
  };
  return (0, import_node_child_process.execFileSync)(schtasksPath, args, { stdio, env: safeEnv });
}
function log(message) {
  const line = `${(/* @__PURE__ */ new Date()).toISOString()} ${message}`;
  console.log(line);
  try {
    const dir = (0, import_node_path8.join)(home, "logs");
    (0, import_node_fs8.mkdirSync)(dir, { recursive: true });
    (0, import_node_fs8.appendFileSync)((0, import_node_path8.join)(dir, `connector-${line.slice(0, 10)}.log`), `${line}
`);
  } catch {
  }
}
function pruneLogs() {
  const dir = (0, import_node_path8.join)(home, "logs");
  const cutoff = Date.now() - 14 * 864e5;
  try {
    for (const name of (0, import_node_fs8.readdirSync)(dir)) if ((0, import_node_fs8.statSync)((0, import_node_path8.join)(dir, name)).mtimeMs < cutoff) (0, import_node_fs8.rmSync)((0, import_node_path8.join)(dir, name));
  } catch {
  }
}
var tallyFor = (config, fromPlatform, company = "") => new TallyClient(config.tallyUrl || fromPlatform || LOCAL_TALLY, company);
var apiFor = (config) => new ApiClient(config.apiUrl, config.key, agent, config.apiRetryBudgetMs, (0, import_node_path8.join)(resolveDataDir(config), "pending-results.json"));
var MISSING = 'The platform address or connector key is missing; run "centuary-tally-connector setup".';
function configured() {
  const config = loadConfig();
  if (!config.apiUrl || !config.key) throw new Error(MISSING);
  return config;
}
async function checkIn(api, config, platformUrl) {
  const discovery = await discoverTallyCompanies(config, platformUrl);
  const beat = await api.heartbeat({ version: package_default.version, tallyReachable: discovery.reachable, companies: discovery.companies });
  return { beat, discovery };
}
var v2Clients = /* @__PURE__ */ new Map();
async function getV2ApiClient(legacyApi, config, companyId) {
  const existing = v2Clients.get(companyId);
  if (existing && existing.expiresAtMs - Date.now() > 36e5) {
    return existing.api;
  }
  const issued = await legacyApi.issueV2Token(companyId);
  const storagePath = (0, import_node_path8.join)(resolveDataDir(config), `pending-results-${companyId}.json`);
  const client = new ApiClient(config.apiUrl, issued.token, agent, config.apiRetryBudgetMs, storagePath);
  v2Clients.set(companyId, { api: client, expiresAtMs: new Date(issued.expiresAt).getTime() });
  return client;
}
async function syncCompanyV2(api, config, tally, company, v2Log) {
  if (!company.offlineSyncV2) return { ok: true, busy: false };
  try {
    const v2Api = await getV2ApiClient(api, config, company.id);
    const res = await runV2SyncCycle(v2Api, tally, {
      batchSize: config.batchSize || 20,
      expectedCompany: company.tallyName,
      mappingPath: config.mappingPath,
      logger: v2Log
    });
    return { ok: true, busy: res.claimedCount > 0 || res.syncedCount > 0 };
  } catch (err) {
    log(`Company ${company.tallyName} (V2 push): ${err instanceof Error ? err.message : String(err)}`);
    return { ok: false, busy: false };
  }
}
var backfilledCompanies = /* @__PURE__ */ new Set();
async function watchCompanyChanges(api, tally, config, beat, company) {
  const backfilled = backfilledCompanies.has(company.id) ? "quiet" : await backfillDeliveryNotesAndSalesIfNeeded(api, tally, config, company, log);
  if (backfilled === "changed") backfilledCompanies.add(company.id);
  const watched = [backfilled, await watchLedgers(api, tally, company, log)];
  await ["sales_order", "delivery_note", "sales", "receipt"].reduce(
    (chain, kind) => chain.then(async () => {
      watched.push(await watchVouchers(api, tally, config, company, log, kind));
    }),
    Promise.resolve()
  );
  watched.push(await watchItems(api, tally, company, log, beat.itemFields ?? [], labelsFor(beat.itemLabels)));
  return { ok: !watched.includes("failed"), busy: watched.includes("changed") };
}
async function syncOneCompany(api, config, beat, discovery, company, action, v2Log) {
  const tally = new TallyClient(tallyUrlForCompany(discovery, company.tallyName, config.tallyUrl || beat.url || LOCAL_TALLY), company.tallyName);
  const v2Res = await syncCompanyV2(api, config, tally, company, v2Log);
  let ok = v2Res.ok;
  let busy = v2Res.busy;
  if (company.pending > 0) {
    log(`Company ${company.tallyName}: pending = ${company.pending}`);
    busy = true;
    ok = await pushOnce(api, tally, company, log) && ok;
  }
  const mode = action(company);
  if (mode === "pull") {
    busy = true;
    ok = await pullOnce(api, tally, config, company, company.commandId ? "manual" : "auto", log, { itemFields: beat.itemFields ?? [], itemLabels: labelsFor(beat.itemLabels) }) && ok;
  } else if (mode === "watch") {
    const w = await watchCompanyChanges(api, tally, config, beat, company);
    busy = busy || w.busy;
    ok = ok && w.ok;
  }
  return { ok, busy };
}
async function syncCompanies(api, config, beat, discovery, action) {
  let ok = true;
  let busy = false;
  const v2Log = {
    info: (msg) => log(msg),
    warn: (msg) => log(msg),
    error: (msg, err) => {
      let suffix = "";
      if (err instanceof Error) suffix = ` ${err.message}`;
      else if (err !== void 0) suffix = ` ${JSON.stringify(err) ?? ""}`;
      log(`${msg}${suffix}`);
    }
  };
  await beat.companies.reduce(
    (chain, company) => chain.then(async () => {
      const res = await syncOneCompany(api, config, beat, discovery, company, action, v2Log);
      ok = res.ok && ok;
      busy = res.busy || busy;
    }),
    Promise.resolve()
  );
  return { ok, busy };
}
async function setup() {
  const current = loadConfig();
  const prompt = (0, import_promises.createInterface)({ input: process.stdin, output: process.stdout });
  const lines2 = prompt[Symbol.asyncIterator]();
  const ask = async (question, fallback) => {
    const hint = fallback ? ` [${fallback}]` : "";
    prompt.setPrompt(`${question}${hint}: `);
    prompt.prompt();
    const { value } = await lines2.next();
    return String(value ?? "").trim() || fallback;
  };
  console.log("Centuary Tally Connector setup. Press Enter to keep the value in brackets.\n");
  const rawApiUrl = await ask("Centuary platform address (from Centuary, e.g. https://api.centuary.in)", current.apiUrl);
  const rawKey = await ask("Connector key (from the Tally screen of the Centuary platform)", current.key);
  const rawTallyUrl = await ask("TallyPrime address", current.tallyUrl || LOCAL_TALLY);
  const config = {
    ...current,
    apiUrl: stripTrailingSlash2(rawApiUrl),
    key: rawKey,
    tallyUrl: stripTrailingSlash2(rawTallyUrl)
  };
  prompt.close();
  console.log(`
Saved to ${saveConfig(config)}
`);
  return check();
}
async function checkTally(tally, say) {
  if (!await tally.reachable()) {
    say(`FAIL  TallyPrime doesn't answer at ${tally.url}. In TallyPrime: F1 Help > Settings > Connectivity, set "TallyPrime acts as" to Server (or Both) on port 9000, then keep TallyPrime open.`);
    return { ok: false, loaded: [] };
  }
  say(`OK    TallyPrime answers at ${tally.url}`);
  const isEdu3 = await tally.isEducationalMode();
  if (isEdu3) say("NOTE  TallyPrime is running in Educational Mode; voucher dates will be set to 1st of month.");
  try {
    const loaded = await tally.companies();
    say(
      loaded.length ? `OK    Companies loaded in Tally: ${loaded.join(", ")}` : "NOTE  The TallyPrime answering here has no company open. Open every company the platform works with; if one is already open on screen, a second TallyPrime is holding the port: close every TallyPrime window and start it once."
    );
    return { ok: true, loaded };
  } catch (error_) {
    say(`FAIL  Tally answered but couldn't list companies: ${error_.message}`);
    return { ok: false, loaded: [] };
  }
}
async function checkPlatform(config, tally, loaded, say) {
  if (!config.apiUrl || !config.key) {
    say(`FAIL  ${MISSING}`);
    return false;
  }
  try {
    const beat = await checkIn(apiFor(config), tally);
    const syncText = beat.autoSync ? `every ${beat.intervalMinutes} minutes` : "paused";
    say(`OK    Connected to the Centuary platform at ${config.apiUrl} (auto-sync ${syncText})`);
    const synced = new Set(beat.companies.map((c) => c.tallyName));
    for (const name of loaded) {
      say(synced.has(name) ? `OK    ${name}: synced with the platform` : `INFO  ${name}: not switched on in the platform's Companies screen, so it isn't synced`);
    }
    return true;
  } catch (error_) {
    const reason = error_ instanceof ApiError && error_.status === 401 ? "the connector key was not accepted; ask Centuary for the current key" : error_.message;
    say(`FAIL  Couldn't reach the Centuary platform at ${config.apiUrl}: ${reason}`);
    return false;
  }
}
async function check(report = []) {
  const config = loadConfig();
  const say = (line) => {
    report.push(line);
    console.log(line);
  };
  say(`Centuary Tally Connector ${package_default.version} in ${home}`);
  const tally = tallyFor(config);
  const tallyResult = await checkTally(tally, say);
  const platformOk = await checkPlatform(config, tally, tallyResult.loaded, say);
  const ok = tallyResult.ok && platformOk;
  say(ok ? '\nAll good. Start the connector with "centuary-tally-connector install" (as administrator).' : '\nFix the lines marked FAIL, then run "centuary-tally-connector check" again.');
  return ok;
}
async function exportSamples(days) {
  const config = loadConfig();
  const dir = (0, import_node_path8.join)(home, `samples-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 16).replace(/[-:T]/g, "")}`);
  (0, import_node_fs8.mkdirSync)(dir, { recursive: true });
  const report = [];
  await check(report).catch(() => void 0);
  (0, import_node_fs8.writeFileSync)((0, import_node_path8.join)(dir, "check.txt"), `${report.join("\n")}
`);
  const probe = tallyFor(config);
  if (!await probe.reachable()) return log(`Tally isn't answering, so only check.txt was saved in ${dir}`);
  const companyNames = await probe.companies();
  let count = 0;
  await companyNames.reduce(
    (chain, name) => chain.then(async () => {
      const folder = (0, import_node_path8.join)(dir, name.replaceAll(/[^\w .-]+/g, "_"));
      (0, import_node_fs8.mkdirSync)(folder, { recursive: true });
      count += await exportCompany(tallyFor(config, void 0, name), config, folder, days);
    }),
    Promise.resolve()
  );
  log(`Saved ${count} vouchers from the last ${days} days, with masters and stock, in ${dir}. Zip this folder and send it to Centuary.`);
}
var readAll = (nodes, map) => nodes.map((node) => {
  try {
    return map(node);
  } catch (error_) {
    return { unreadable: error_.message };
  }
});
async function exportCompany(tally, config, dir, days) {
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  let count = 0;
  const voucherKinds = [
    ["sales", "invoices", (v) => toInvoice(v, config)],
    ["receipt", "receipts", toReceipt]
  ];
  await voucherKinds.reduce(
    (chain, [kind, file2, map]) => chain.then(async () => {
      const raw = await tally.vouchersXml(kind, 0, since, new Date(Date.now() + 400 * 864e5));
      (0, import_node_fs8.writeFileSync)((0, import_node_path8.join)(dir, `${file2}.xml`), raw);
      const vouchers = vouchersIn(raw);
      count += vouchers.length;
      (0, import_node_fs8.writeFileSync)((0, import_node_path8.join)(dir, `${file2}.json`), JSON.stringify(readAll(vouchers, map), null, 2));
    }),
    Promise.resolve()
  );
  const items = await tally.stockItems();
  const parties = await tally.ledgers(0);
  (0, import_node_fs8.writeFileSync)((0, import_node_path8.join)(dir, "stock.json"), JSON.stringify({ items: readAll(items, toStockMaster), closing: items.map(toStock) }, null, 2));
  (0, import_node_fs8.writeFileSync)((0, import_node_path8.join)(dir, "parties.json"), JSON.stringify(readAll(parties, toLedger), null, 2));
  (0, import_node_fs8.writeFileSync)((0, import_node_path8.join)(dir, "import-dryrun.txt"), dryRun(parties[0], items[0]));
  return count;
}
function dryRun(party, item) {
  if (!party || !item) return "Needs at least one party under Sundry Debtors and one stock item to show an example.\n";
  const ledger = toLedger(party);
  const stock = toStockMaster(item);
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  return [
    "# A party ledger as the platform would alter it",
    ledgerXml("Alter", masterIdentity(party).name, { ...ledger, name: ledger.name, parent: "Sundry Debtors", registrationType: ledger.gstin ? "Regular" : "Unregistered", creditDays: 30 }, "20170701"),
    "# A stock item as the platform would alter it",
    stockItemXml("Alter", stock.name, { name: stock.name, alias: stock.aliases[0] ?? "", partNo: "", sortNo: "", width: "", reorder: "", group: stock.group, category: "", unit: stock.unit, gstRate: stock.gstRate, hsn: "", rate: stock.prices.find((price) => !price.level)?.rate ?? 0, priceLevel: "", batchEnabled: stock.batchEnabled ?? false, description: stock.description }),
    "# A Sales Order as the platform would raise it for an approved order",
    salesOrderXml({
      ref: "ORD-0000",
      date: today,
      dueDate: "",
      party: ledger.name,
      address: ledger.address ?? [],
      state: ledger.state ?? "",
      pin: ledger.pin ?? "",
      gstin: ledger.gstin ?? "",
      narration: "Delivery: Ready Delivery | Transport: Sample Transport Co | Volume discount (2%): Rs. 200",
      transporter: "Sample Transport Co",
      deliveryPlace: "Sample delivery place",
      agent: "Sample Agent",
      lines: [{ item: stock.name, qty: 100, unit: stock.unit || "Mtr", rate: 100, amount: 1e4 }],
      salesLedger: "Sales Order",
      discountLedger: "Trade Discount",
      cgstLedger: "Output CGST",
      sgstLedger: "Output SGST",
      igstLedger: "Output IGST",
      discount: 0,
      cgst: 250,
      sgst: 250,
      igst: 0,
      total: 10500
    }),
    ""
  ].join("\n\n");
}
function newer(candidate, current) {
  const parts = (value) => value.split(".").map((part) => Number.parseInt(part, 10) || 0);
  const [a, b] = [parts(candidate), parts(current)];
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
}
var UPDATE_RETRY_MS = 2 * 6e4;
var lastUpdateTry = 0;
async function updateTo(update, force = false) {
  if (!update || !newer(update.version, package_default.version) || (0, import_node_sea2.isSea)() || !force && Date.now() - lastUpdateTry < UPDATE_RETRY_MS) return;
  const file2 = process.argv[1];
  if (!file2?.endsWith(".cjs") || !update.url.startsWith("https://")) return;
  lastUpdateTry = Date.now();
  try {
    const response = await fetch(update.url, { signal: AbortSignal.timeout(12e4) });
    if (!response.ok) throw new Error(`the download answered ${response.status}`);
    const body = Buffer.from(await response.arrayBuffer());
    const sha256 = (0, import_node_crypto4.createHash)("sha256").update(body).digest("hex");
    if (sha256 !== update.sha256.toLowerCase()) throw new Error(`the download's checksum ${sha256} isn't the platform's ${update.sha256}`);
    (0, import_node_fs8.writeFileSync)(`${file2}.new`, body);
    (0, import_node_fs8.renameSync)(`${file2}.new`, file2);
    log(`Updated to ${update.version}; restarting on it`);
    process.exit(0);
  } catch (error_) {
    (0, import_node_fs8.rmSync)(`${file2}.new`, { force: true });
    log(`Couldn't update to ${update.version}: ${error_ instanceof Error ? error_.message : String(error_)}; staying on ${package_default.version}`);
  }
}
async function runMonitorLoop(api, config, state, shutdown) {
  if (shutdown.isShuttingDown) return;
  pruneLogs();
  try {
    await shutdown.track(async () => {
      if (shutdown.isShuttingDown) return;
      const { beat, discovery } = await checkIn(api, config, state.platformUrl);
      state.platformUrl = beat.url;
      await updateTo(beat.update);
      if (shutdown.isShuttingDown) return;
      const due = beat.autoSync && Date.now() - state.lastSync >= beat.intervalMinutes * 6e4;
      const round = await syncCompanies(api, config, beat, discovery, (company) => {
        if (company.commandId) log(`${company.tallyName}: sync requested from the platform`);
        if (company.commandId || due) return "pull";
        return beat.autoSync ? "watch" : "none";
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
async function run() {
  const config = configured();
  const dataDir = resolveDataDir(config);
  const lock = acquireInstanceLock("connector", dataDir);
  const shutdown = new ShutdownController();
  const handleShutdown = async () => {
    if (shutdown.isShuttingDown) return;
    shutdown.requestShutdown();
    log(`Received shutdown signal (in-flight: ${shutdown.inFlightCount}). Draining before exit...`);
    const drained = await shutdown.waitForIdle();
    lock.release();
    process.exit(drained ? 0 : 1);
  };
  process.once("SIGINT", () => {
    void handleShutdown();
  });
  process.once("SIGTERM", () => {
    void handleShutdown();
  });
  process.once("exit", () => lock.release());
  const api = apiFor(config);
  log(`Connector ${package_default.version} started; checking in with ${config.apiUrl}`);
  try {
    await runMonitorLoop(api, config, { lastSync: 0, busyUntil: 0 }, shutdown);
  } finally {
    lock.release();
  }
}
async function syncNow() {
  const config = configured();
  const dataDir = resolveDataDir(config);
  const lock = acquireInstanceLock("connector", dataDir);
  try {
    const api = apiFor(config);
    const { beat, discovery } = await checkIn(api, config);
    await updateTo(beat.update, true);
    if (!beat.companies.length) log("No company loaded in Tally is switched on in the platform yet.");
    return (await syncCompanies(api, config, beat, discovery, () => "pull")).ok;
  } finally {
    lock.release();
  }
}
function install() {
  if (process.platform !== "win32") throw new Error("install is for the Windows PC that runs TallyPrime.");
  const [command, ...rest] = (0, import_node_sea2.isSea)() ? [process.execPath] : [process.execPath, "--use-system-ca", "--max-old-space-size=4096", process.argv[1]];
  const argumentsXml = xml([...rest.map((a) => `"${a}"`), "run"].join(" "));
  const now = /* @__PURE__ */ new Date();
  const since = new Date(now.getTime() - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 19);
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
  const file2 = (0, import_node_path8.join)((0, import_node_os2.tmpdir)(), "centuary-tally-connector-task.xml");
  (0, import_node_fs8.writeFileSync)(file2, Buffer.concat([Buffer.from([255, 254]), Buffer.from(task, "utf16le")]));
  runSchtasks(["/Create", "/TN", TASK, "/XML", file2, "/F"], "inherit");
  runSchtasks(["/Run", "/TN", TASK], "inherit");
  (0, import_node_fs8.rmSync)(file2, { force: true });
  log(`Installed: "${TASK}" starts with Windows and is running now. Logs are in ${(0, import_node_path8.join)(home, "logs")}.`);
}
function end() {
  try {
    runSchtasks(["/End", "/TN", TASK], "ignore");
  } catch {
  }
}
function uninstall() {
  if (process.platform !== "win32") throw new Error("uninstall is for the Windows PC that runs TallyPrime.");
  end();
  runSchtasks(["/Delete", "/TN", TASK, "/F"], "inherit");
  log(`Removed "${TASK}". Settings and logs stay in ${home}.`);
}
function resolveV2Targets(config) {
  if (!config.apiUrl) {
    throw new Error('[Startup Error] "apiUrl" is required in connector configuration.');
  }
  const targets = config.companies && config.companies.length > 0 ? config.companies : [{ companyId: config.companyId ?? "", key: config.key ?? "", expectedCompany: config.expectedCompany ?? "" }];
  for (const t of targets) {
    if (!t.key) throw new Error('[Startup Error] "key" (connector token) is required in connector configuration.');
    if (!t.companyId) throw new Error('[Startup Error] "companyId" is required in connector configuration for v2 sync.');
    if (!t.expectedCompany) throw new Error('[Startup Error] "expectedCompany" is required in connector configuration for v2 sync.');
  }
  return targets;
}
async function runV2Loop(clients, config, logger, state) {
  if (state.shutdown.isShuttingDown) return;
  state.cycleNum++;
  const cycleNum = state.cycleNum;
  let anyClaimed = false;
  await clients.reduce(
    (chain, client) => chain.then(async () => {
      if (state.shutdown.isShuttingDown) return;
      try {
        const res = await runV2SyncCycle(client.api, client.tally, {
          batchSize: config.batchSize || 20,
          expectedCompany: client.expectedCompany,
          mappingPath: config.mappingPath,
          shutdown: state.shutdown,
          logger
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
            transientFail: res.transientFailureCount
          },
          logger
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        logger.error(`[SyncV2] Error in sync cycle #${cycleNum} (${client.expectedCompany}): ${msg}`);
      }
    }),
    Promise.resolve()
  );
  if (state.shutdown.isShuttingDown) return;
  const busySleepMs = config.pollIntervalMs && config.pollIntervalMs < 2e3 ? config.pollIntervalMs : 2e3;
  const idleSleepMs = config.pollIntervalMs || 1e4;
  await state.shutdown.interruptibleSleep(anyClaimed ? busySleepMs : idleSleepMs);
  return runV2Loop(clients, config, logger, state);
}
async function runV2(customConfigPath) {
  const config = loadConfig(customConfigPath);
  const targets = resolveV2Targets(config);
  const dataDir = resolveDataDir(config);
  const lockKey = targets.length === 1 ? targets[0].companyId : "multi-company";
  const lock = acquireInstanceLock(lockKey, dataDir);
  const logger = new RollingLogger({ logDir: config.logDir || (0, import_node_path8.join)(dataDir, "logs") });
  logger.info(`Starting Centuary Tally Connector v2 (PID ${process.pid}) for ${targets.length} company(s)`);
  const clients = targets.map((t) => {
    checkTokenExpiry(t.key, logger);
    const storagePath = (0, import_node_path8.join)(dataDir, targets.length === 1 ? "pending-results.json" : `pending-results-${t.companyId}.json`);
    return {
      companyId: t.companyId,
      expectedCompany: t.expectedCompany,
      api: new ApiClient(config.apiUrl, t.key, agent, config.apiRetryBudgetMs, storagePath),
      tally: new TallyClient(config.tallyUrl || LOCAL_TALLY, t.expectedCompany)
    };
  });
  const state = { cycleNum: 0, shutdown: new ShutdownController() };
  const handleShutdown = async () => {
    if (state.shutdown.isShuttingDown) return;
    state.shutdown.requestShutdown();
    logger.info(`Received shutdown signal (in-flight: ${state.shutdown.inFlightCount}). Draining before exit...`);
    const drained = await state.shutdown.waitForIdle();
    logger.info(drained ? "Graceful drain complete. Releasing lock and exiting..." : "Shutdown drain timed out. Releasing lock and exiting...");
    lock.release();
    process.exit(drained ? 0 : 1);
  };
  process.once("SIGINT", () => {
    void handleShutdown();
  });
  process.once("SIGTERM", () => {
    void handleShutdown();
  });
  try {
    await runV2Loop(clients, config, logger, state);
  } finally {
    lock.release();
  }
}
var HELP = `Centuary Tally Connector ${package_default.version}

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
  const command = rawArgs[0] || "";
  let configPath;
  const cfgIdx = rawArgs.indexOf("--config");
  if (cfgIdx !== -1 && rawArgs[cfgIdx + 1]) {
    configPath = rawArgs[cfgIdx + 1];
  }
  const done = (ok) => ok ? void 0 : process.exit(1);
  switch (command) {
    case "": {
      const cfg = loadConfig(configPath);
      if (cfg.mode === "v2") return runV2(configPath);
      return cfg.key ? run() : done(await setup());
    }
    case "setup":
      return done(await setup());
    case "check":
      return done(await check());
    case "export-samples":
      return exportSamples(Number(rawArgs[1]) || 7);
    case "sync":
      return done(await syncNow());
    case "run": {
      const cfg = loadConfig(configPath);
      return cfg.mode === "v2" ? runV2(configPath) : run();
    }
    case "run-v2":
      return runV2(configPath);
    case "verify-tally": {
      const cfg = loadConfig(configPath);
      const isWrite = rawArgs.includes("--write");
      const repIdx = rawArgs.indexOf("--report");
      const reportPath = repIdx !== -1 && rawArgs[repIdx + 1] ? rawArgs[repIdx + 1] : void 0;
      const rep = await runVerifyTally(cfg, { write: isWrite, reportPath });
      return done(rep.passed);
    }
    case "install":
      return install();
    case "uninstall":
      return uninstall();
    case "version":
      return console.log(package_default.version);
    default:
      console.log(HELP);
  }
}
main().catch((error_) => {
  log(`Stopped: ${error_ instanceof Error ? error_.message : String(error_)}`);
  process.exit(1);
});
