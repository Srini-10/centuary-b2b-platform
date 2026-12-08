import { describe, expect, it } from 'vitest';
import { TallyService } from './tally.service.js';

function makeService(tallyLedgers: Record<string, string>) {
  const settingsRow = {
    id: 1,
    url: 'http://127.0.0.1:9000',
    syncUser: 'sync',
    autoSync: true,
    intervalMinutes: 15,
    keyHint: 'abcd',
    keyIssuedAt: new Date('2026-12-01T00:00:00Z'),
    seenAt: new Date('2026-12-06T00:00:00Z'),
    tallyReachable: true,
    connectorVersion: '1.2.62',
  };
  const companyRow = {
    id: '00000000-0000-4000-8000-000000000001',
    tallyName: 'Test Mill',
    loadedAt: new Date('2026-12-06T00:00:00Z'),
    lastSyncAt: new Date('2026-12-06T00:00:00Z'),
    tallyLedgers,
  };
  let call = 0;
  const rowsByCall = [
    [settingsRow],
    [companyRow],
    [],
    [],
    [],
    [{ n: 0 }],
  ];
  const makeChain = (rows: unknown[]) => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      where: () => chain,
      orderBy: () => chain,
      limit: () => Promise.resolve(rows),
      then: (resolve: (v: unknown[]) => void) => resolve(rows),
    };
    return chain;
  };
  const db = {
    select: () => makeChain(rowsByCall[call++] ?? []),
  };
  return new TallyService(db as never, {} as never, {} as never, {} as never);
}

describe('TallyService.view salesLedgerConfigured', () => {
  const viewer = {
    id: '00000000-0000-4000-8000-000000000099',
    role: 'admin',
    app: 'admin',
    companyId: '00000000-0000-4000-8000-000000000001',
    companyIds: ['00000000-0000-4000-8000-000000000001'],
  } as never;

  it('returns salesLedgerConfigured = false when sales ledger is missing or blank', async () => {
    const empty = await makeService({}).view(viewer);
    expect(empty.salesLedgerConfigured).toBe(false);

    const blank = await makeService({ sales: '   ' }).view(viewer);
    expect(blank.salesLedgerConfigured).toBe(false);
  });

  it('returns salesLedgerConfigured = true when sales ledger is set', async () => {
    const configured = await makeService({ sales: 'Domestic Sales' }).view(viewer);
    expect(configured.salesLedgerConfigured).toBe(true);
  });
});
