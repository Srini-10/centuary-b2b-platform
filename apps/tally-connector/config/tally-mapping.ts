import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface TallyV2Mapping {
  // Dedicated Voucher Type configured in Tally Prime for app sales orders
  voucherType: string;
  // Action verb on <VOUCHER> element for creation
  createAction: string;
  // Action verb on <VOUCHER> element for alteration
  alterAction: string;
  // Action verb on <VOUCHER> element for cancellation
  cancelAction: string;
  // If true, cancellation adds <ISCANCELLED>Yes</ISCANCELLED> in voucher XML
  useIsCancelledTag: boolean;
  // How Tally matches the voucher during alteration
  matchAlterationBy: 'Voucher Number' | 'GUID';
  // XML element tag names for dispatch and order metadata
  dispatchTags: {
    transporter: string;
    deliveryPlace: string;
    agent: string;
  };
  // Regex mapping for categorizing Tally errors into structured error codes
  errorPatterns: {
    code: 'LOCKED_PERIOD' | 'LEDGER_MISSING' | 'ITEM_MISSING' | 'DUPLICATE_NUMBER';
    pattern: RegExp;
  }[];
}

export const DEFAULT_TALLY_MAPPING: TallyV2Mapping = {
  voucherType: 'App Sales Order',
  createAction: 'Create',
  alterAction: 'Alter',
  cancelAction: 'Cancel',
  useIsCancelledTag: false,
  matchAlterationBy: 'Voucher Number',
  dispatchTags: {
    transporter: 'BASICSHIPPEDBY',
    deliveryPlace: 'BASICFINALDESTINATION',
    agent: 'CMPAGENTNAME',
  },
  errorPatterns: [
    { code: 'LOCKED_PERIOD', pattern: /locked period|books period|date is out of|voucher date is locked/i },
    { code: 'LEDGER_MISSING', pattern: /ledger ['"]?([^'"]+)['"]? does not exist|cannot find ledger|unknown ledger|missing ledger/i },
    { code: 'ITEM_MISSING', pattern: /stock item ['"]?([^'"]+)['"]? does not exist|cannot find stock item|unknown item|missing item/i },
    { code: 'DUPLICATE_NUMBER', pattern: /duplicate voucher number|voucher number already exists|number already exists/i },
  ],
};

export function loadMapping(customPath?: string): TallyV2Mapping {
  if (customPath) {
    const candidatePath = resolve(process.cwd(), customPath);
    if (!existsSync(candidatePath)) {
      throw new Error(`[TallyMapping] Configured mapping file "${candidatePath}" was not found.`);
    }
    let raw: unknown;
    try {
      const content = readFileSync(candidatePath, 'utf8');
      raw = JSON.parse(content);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`[TallyMapping] Failed to parse JSON mapping file at "${candidatePath}": ${msg}`);
    }
    return validateAndBuildMapping(raw, candidatePath);
  }

  const currentDir = typeof __dirname !== 'undefined' ? __dirname : process.cwd();
  const defaultPath = resolve(currentDir, 'tally-mapping.json');
  if (existsSync(defaultPath)) {
    try {
      const content = readFileSync(defaultPath, 'utf8');
      const raw = JSON.parse(content);
      return validateAndBuildMapping(raw, defaultPath);
    } catch {
      // Fall back to built-in defaults if default file is unreadable
    }
  }

  console.log('[TallyMapping] No custom mapping configured, using built-in defaults');
  return DEFAULT_TALLY_MAPPING;
}

function validateAndBuildMapping(rawInput: unknown, candidatePath: string): TallyV2Mapping {
  // Schema validation
  if (!rawInput || typeof rawInput !== 'object') {
    throw new Error(`[TallyMapping] Invalid mapping file at "${candidatePath}": top-level must be a JSON object.`);
  }
  const raw = rawInput as Record<string, unknown>;

  if (raw.voucherType !== undefined && (typeof raw.voucherType !== 'string' || !raw.voucherType.trim())) {
    throw new Error(`[TallyMapping] Invalid "voucherType" in "${candidatePath}": must be a non-empty string.`);
  }

  const udfNames = (raw.udfNames as Record<string, string | undefined> | undefined) ?? {};
  const dispatchTags = (raw.dispatchTags as Record<string, string | undefined> | undefined) ?? {};

  const mapping: TallyV2Mapping = {
    voucherType: typeof raw.voucherType === 'string' && raw.voucherType.trim() ? raw.voucherType.trim() : DEFAULT_TALLY_MAPPING.voucherType,
    createAction: (raw.createAction as string) || DEFAULT_TALLY_MAPPING.createAction,
    alterAction: (raw.alterAction as string) || DEFAULT_TALLY_MAPPING.alterAction,
    cancelAction: (raw.cancelAction as string) || DEFAULT_TALLY_MAPPING.cancelAction,
    useIsCancelledTag: Boolean(raw.useIsCancelledTag ?? DEFAULT_TALLY_MAPPING.useIsCancelledTag),
    matchAlterationBy: raw.matchAlterationBy === 'GUID' ? 'GUID' : 'Voucher Number',
    dispatchTags: {
      transporter: udfNames.transporter || dispatchTags.transporter || DEFAULT_TALLY_MAPPING.dispatchTags.transporter,
      deliveryPlace: udfNames.deliveryPlace || dispatchTags.deliveryPlace || DEFAULT_TALLY_MAPPING.dispatchTags.deliveryPlace,
      agent: udfNames.agent || dispatchTags.agent || DEFAULT_TALLY_MAPPING.dispatchTags.agent,
    },
    errorPatterns: Array.isArray(raw.errorPatterns)
      ? raw.errorPatterns.map((ep: { code?: TallyV2Mapping['errorPatterns'][number]['code']; pattern?: string | RegExp }, index: number) => {
          if (!ep.code || !ep.pattern) {
            throw new Error(`[TallyMapping] errorPatterns[${index}] must have "code" and "pattern" properties`);
          }
          return {
            code: ep.code,
            pattern: typeof ep.pattern === 'string' ? new RegExp(ep.pattern, 'i') : ep.pattern,
          };
        })
      : DEFAULT_TALLY_MAPPING.errorPatterns,
  };

  console.log(`[TallyMapping] Loaded mapping configuration from ${candidatePath}`);
  return mapping;
}
