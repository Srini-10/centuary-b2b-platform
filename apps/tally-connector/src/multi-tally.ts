import type { TallyCompanyReport } from '@cz/contracts';
import type { ConnectorConfig } from './config.ts';
import { TallyClient } from './tally-client.ts';

const DEFAULT_TALLY_URL = 'http://localhost:9000';
const AUTO_SCAN_PORTS = [9000, 9001, 9002, 9003, 9004, 9005, 9006, 9007, 9008, 9009, 9010] as const;

export interface TallyDiscovery {
  reachable: boolean;
  urls: string[];
  companies: TallyCompanyReport[];
  urlByCompany: Map<string, string>;
}

const normalizeKey = (name: string) => name.trim().toLowerCase();

function stripSlash(url: string) {
  return url.trim().replace(/\/+$/, '');
}

/** Builds deduplicated candidate TallyPrime HTTP URLs, scanning ports 9000-9010 on the primary host. */
export function candidateTallyUrls(config: Pick<ConnectorConfig, 'tallyUrl' | 'tallyUrls'>, fromPlatform?: string): string[] {
  const explicit = [config.tallyUrl, ...(config.tallyUrls ?? []), fromPlatform, DEFAULT_TALLY_URL]
    .map((u) => (u ? stripSlash(u) : ''))
    .filter(Boolean);
  const seen = new Set<string>(explicit);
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

/** Probes all candidate TallyPrime windows in parallel and maps each loaded company to its port URL. */
export async function discoverTallyCompanies(
  config: Pick<ConnectorConfig, 'tallyUrl' | 'tallyUrls'>,
  fromPlatform?: string,
  createClient: (url: string, company?: string) => Pick<TallyClient, 'reachable' | 'companiesDetailed'> = (url, company = '') =>
    new TallyClient(url, company),
): Promise<TallyDiscovery> {
  const candidates = candidateTallyUrls(config, fromPlatform);
  const perUrl = await Promise.all(
    candidates.map(async (url) => {
      const client = createClient(url, '');
      const ok = await client.reachable(1200).catch(() => false);
      if (!ok) return { url, ok: false, companies: [] as TallyCompanyReport[] };
      const companies = await client.companiesDetailed().catch(() => [] as TallyCompanyReport[]);
      return { url, ok: true, companies };
    }),
  );

  const urls: string[] = [];
  const companies: TallyCompanyReport[] = [];
  const urlByCompany = new Map<string, string>();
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

export function tallyUrlForCompany(discovery: TallyDiscovery, companyName: string, fallbackUrl: string): string {
  return discovery.urlByCompany.get(normalizeKey(companyName)) ?? fallbackUrl;
}
