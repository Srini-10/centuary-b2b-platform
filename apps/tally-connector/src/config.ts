import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { isSea } from 'node:sea';

// Settings live beside the executable (or this script while developing), so a copied folder carries its own.
export const home = process.env.CZ_CONNECTOR_HOME ?? dirname(isSea() ? process.execPath : (process.argv[1] ?? process.cwd()));
const file = join(home, 'connector.json');
const backupFile = join(home, 'connector.backup.json');

/**
 * Resolves the directory for connector runtime data (e.g. pending-results.json, state files).
 * Precedence:
 * 1. config.dataDir (explicit setting in connector.json)
 * 2. process.env.CZ_CONNECTOR_DATA_DIR or process.env.CZ_CONNECTOR_HOME
 * 3. Windows Service standard: %ProgramData%\Centuary (C:\ProgramData\Centuary)
 * 4. Fallback: installation directory beside executable (home)
 * Note: Never defaults to process.cwd(), which is typically C:\Windows\System32 under Windows services.
 */
export function resolveDataDir(config?: Partial<ConnectorConfig>): string {
  if (config?.dataDir) {
    if (!existsSync(config.dataDir)) mkdirSync(config.dataDir, { recursive: true });
    return config.dataDir;
  }
  const envDir = process.env.CZ_CONNECTOR_DATA_DIR || process.env.CZ_CONNECTOR_HOME;
  if (envDir) {
    if (!existsSync(envDir)) mkdirSync(envDir, { recursive: true });
    return envDir;
  }
  if (process.platform === 'win32') {
    const programData = process.env.ProgramData || process.env.ALLUSERSPROFILE || String.raw`C:\ProgramData`;
    const winDataDir = join(programData, 'Centuary');
    try {
      if (!existsSync(winDataDir)) mkdirSync(winDataDir, { recursive: true });
      return winDataDir;
    } catch {
      // If ProgramData is not writable, fall through to home
    }
  }
  if (!existsSync(home)) {
    try {
      mkdirSync(home, { recursive: true });
    } catch {
      // ignore
    }
  }
  return home;
}


// Persistent machine-wide locations on Windows so extracting a new release or moving folders never loses the address or key.
function fallbackFiles(): string[] {
  const paths: string[] = [backupFile];
  if (process.platform === 'win32') {
    const programData = process.env.ProgramData || process.env.ALLUSERSPROFILE || String.raw`C:\ProgramData`;
    paths.push(join(programData, 'Centuary', 'connector.json'));
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) paths.push(join(localAppData, 'Centuary', 'connector.json'));
    const appData = process.env.APPDATA;
    if (appData) paths.push(join(appData, 'Centuary', 'connector.json'));
  }
  return paths;
}

export interface ConnectorConfig {
  // The Centuary platform's address, for example https://api.centuary.in.
  apiUrl: string;
  // Issued on the platform's Tally screen; only the platform can issue a new one.
  key: string;
  // Where TallyPrime answers; blank uses the URL saved on the platform's Tally screen.
  tallyUrl: string;
  // Optional extra TallyPrime URLs (e.g. multiple Tally windows on ports 9001, 9002).
  tallyUrls?: string[];
  // How ledger names are recognised on an invoice, as regular expressions.
  ledgers: { cgst: string; sgst: string; igst: string; discount: string; roundOff: string };
  // Our order numbers as the office writes them in Tally.
  orderRef: string;
  // Path to custom tally-mapping.json configuration file.
  mappingPath?: string;
  // Mode selection: 'legacy' (default) or 'v2'
  mode?: 'legacy' | 'v2';
  // Company ID in CPM application (required for v2 single-company)
  companyId?: string;
  // Expected company name in Tally Prime (for readiness verification)
  expectedCompany?: string;
  // Optional multi-company targets for v2 (one connector process handles all companies)
  companies?: { companyId: string; key: string; expectedCompany: string }[];
  // Batch size for outbox claim
  batchSize?: number;
  // Polling interval in ms
  pollIntervalMs?: number;
  // Custom directory for rolling logs
  logDir?: string;
  // Custom directory for persistent runtime data (default: ProgramData\Centuary on Windows, or install dir)
  dataDir?: string;
  // Time budget in ms for retrying transient API failures when reporting results (default: 60000)
  apiRetryBudgetMs?: number;
  // Verification mode settings for verify-tally
  verifyMode?: boolean;
  testCompanyName?: string;
  testParty?: string;
  testItem?: string;
}

export const DEFAULTS: ConnectorConfig = {
  apiUrl: '',
  key: '',
  tallyUrl: '',
  ledgers: { cgst: 'cgst', sgst: 'sgst|utgst', igst: 'igst', discount: 'discount|rebate|scheme|cash\\s*less', roundOff: 'round' },
  orderRef: String.raw`(?:\b\d+\/\d{2}-\d{2}\b|ORD-?\d+)`,
  mode: 'legacy',
};

function stripTrailingSlash(url: string): string {
  let end = url.length;
  while (end > 0 && url[end - 1] === '/') {
    end--;
  }
  return url.slice(0, end);
}

function readJsonFile(path: string): (Partial<ConnectorConfig> & { company?: string }) | null {
  try {
    if (existsSync(path)) {
      const content = readFileSync(path, 'utf8').trim();
      if (content) return JSON.parse(content);
    }
  } catch {
    // Corrupted or unreadable file
  }
  return null;
}

function restoreSavedFromFallbacks(saved: Partial<ConnectorConfig> | null): Partial<ConnectorConfig> | null {
  for (const fallback of fallbackFiles()) {
    const candidate = readJsonFile(fallback);
    if (candidate && (candidate.apiUrl || candidate.key)) {
      const merged = { ...candidate, ...saved };
      try {
        mkdirSync(home, { recursive: true });
        writeFileSync(file, `${JSON.stringify(merged, null, 2)}\n`);
      } catch {
        // Ignore write failure in read-only folder
      }
      return merged;
    }
  }
  return saved;
}

// The file, then fallback persistent locations, then the environment on top, so a service can be pointed elsewhere without editing it.
export function loadConfig(customPath?: string): ConnectorConfig {
  const targetFile = customPath || process.env.CONNECTOR_CONFIG || file;
  let saved = readJsonFile(targetFile);

  // If local connector.json is missing or lacks apiUrl/key, search persistent fallback locations (only when not explicit path)
  if (!customPath && !saved?.apiUrl && !saved?.key) {
    saved = restoreSavedFromFallbacks(saved);
  }

  const cleanSaved = saved ? { ...saved } : undefined;
  if (cleanSaved) delete cleanSaved.company;
  const ledgers = cleanSaved?.ledgers
    ? { ...DEFAULTS.ledgers, ...cleanSaved.ledgers }
    : { ...DEFAULTS.ledgers };
  const savedRef = typeof cleanSaved?.orderRef === 'string' ? cleanSaved.orderRef.trim() : '';
  const orderRef = savedRef?.includes('/') ? savedRef : DEFAULTS.orderRef;
  const config: ConnectorConfig = {
    ...DEFAULTS,
    ...cleanSaved,
    ledgers,
    orderRef,
  };
  return {
    ...config,
    apiUrl: stripTrailingSlash(process.env.CZ_API_URL ?? config.apiUrl),
    key: process.env.CZ_CONNECTOR_KEY ?? config.key,
    tallyUrl: stripTrailingSlash(process.env.TALLY_URL ?? config.tallyUrl),
  };
}

export function saveConfig(config: ConnectorConfig) {
  mkdirSync(home, { recursive: true });
  const payload = `${JSON.stringify(config, null, 2)}\n`;
  writeFileSync(file, payload);

  // Maintain an immediate backup in the same directory
  try {
    writeFileSync(backupFile, payload);
  } catch {
    // Ignore backup failure
  }

  // Also persist to Windows machine/app directories so config survives folder moves or updates
  if (process.platform === 'win32') {
    for (const fallback of fallbackFiles().slice(1)) {
      try {
        mkdirSync(dirname(fallback), { recursive: true });
        writeFileSync(fallback, payload);
      } catch {
        // Non-critical if machine directory write fails
      }
    }
  }

  return file;
}
