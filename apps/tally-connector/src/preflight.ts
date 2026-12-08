import type { TallyClient } from './tally-client.js';

export type PreflightErrorCode = 'VOUCHER_TYPE_MISSING' | 'LEDGER_MISSING' | 'ITEM_MISSING' | 'GODOWN_MISSING';

export type PreflightResult =
  | { valid: true; resolvedGodown?: string }
  | { valid: false; errorCode: PreflightErrorCode; message: string };

export interface PreflightSpec {
  voucherType: string;
  ledgers?: readonly (string | null | undefined)[];
  items?: readonly (string | null | undefined)[];
  godown?: string | null;
  checkGodown?: boolean;
}

export class MasterLookupCache {
  private readonly voucherTypes = new Map<string, boolean>();
  private readonly ledgers = new Map<string, boolean>();
  private readonly items = new Map<string, boolean>();
  private godownList: string[] | null = null;

  async hasVoucherType(tally: TallyClient, name: string): Promise<boolean> {
    const key = name.trim().toLowerCase();
    if (!key) return false;
    if (this.voucherTypes.has(key)) return this.voucherTypes.get(key)!;
    const exists = await tally.hasVoucherType(name.trim());
    this.voucherTypes.set(key, exists);
    return exists;
  }

  async hasMaster(tally: TallyClient, type: 'Ledger' | 'StockItem', name: string): Promise<boolean> {
    const cache = type === 'Ledger' ? this.ledgers : this.items;
    const key = name.trim().toLowerCase();
    if (!key) return false;
    if (cache.has(key)) return cache.get(key)!;
    const found = Boolean(await tally.master(type, { name: name.trim() }));
    cache.set(key, found);
    return found;
  }

  async getGodowns(tally: TallyClient): Promise<string[]> {
    if (this.godownList !== null) return this.godownList;
    this.godownList = await tally.godowns();
    return this.godownList;
  }
}

/** Validates that a voucher's Voucher Type, Ledgers, Stock Items, and Godown exist in Tally before importing XML. */
export async function validateVoucherMasters(
  tally: TallyClient,
  spec: PreflightSpec,
  cache = new MasterLookupCache(),
): Promise<PreflightResult> {
  if (spec.voucherType.trim() && typeof tally.hasVoucherType === 'function') {
    const ok = await cache.hasVoucherType(tally, spec.voucherType);
    if (!ok) {
      return {
        valid: false,
        errorCode: 'VOUCHER_TYPE_MISSING',
        message: `Voucher Type "${spec.voucherType.trim()}" does not exist in Tally`,
      };
    }
  }

  if (typeof tally.master === 'function') {
    const seenLedgers = new Set<string>();
    for (const raw of spec.ledgers ?? []) {
      const name = raw?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seenLedgers.has(key)) continue;
      seenLedgers.add(key);
      if (!(await cache.hasMaster(tally, 'Ledger', name))) {
        return {
          valid: false,
          errorCode: 'LEDGER_MISSING',
          message: `Ledger "${name}" does not exist in Tally`,
        };
      }
    }

    const seenItems = new Set<string>();
    for (const raw of spec.items ?? []) {
      const name = raw?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seenItems.has(key)) continue;
      seenItems.add(key);
      if (!(await cache.hasMaster(tally, 'StockItem', name))) {
        return {
          valid: false,
          errorCode: 'ITEM_MISSING',
          message: `Stock Item "${name}" does not exist in Tally`,
        };
      }
    }
  }

  let resolvedGodown: string | undefined;
  if (spec.checkGodown && typeof tally.godowns === 'function') {
    const list = await cache.getGodowns(tally);
    const requested = spec.godown?.trim();
    if (requested) {
      const match = list.find((g) => g.trim().toLowerCase() === requested.toLowerCase());
      if (!match) {
        return {
          valid: false,
          errorCode: 'GODOWN_MISSING',
          message: `Godown "${requested}" does not exist in Tally`,
        };
      }
      resolvedGodown = match;
    } else {
      resolvedGodown = list.find((g) => g.trim().toLowerCase() === 'main location');
    }
  }

  return { valid: true, ...(resolvedGodown ? { resolvedGodown } : {}) };
}
