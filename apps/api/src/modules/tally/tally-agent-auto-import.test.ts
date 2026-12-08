import { describe, expect, it, vi } from 'vitest';
import { TallyIngestService } from './tally-ingest.service.js';
import { TallyMastersService } from './tally-masters.service.js';

describe('Tally agent auto-import', () => {
  it('TallyMastersService auto-creates an agent when ledger.group is an agent group', async () => {
    const insertedTables: string[] = [];
    const tx = {
      select: () => ({
        from: () => ({
          innerJoin: () => ({
            where: () => ({
              limit: async () => [],
            }),
          }),
        }),
      }),
      insert: (table: unknown) => {
        insertedTables.push(String(table));
        return {
          values: () => ({
            returning: async () => [{ id: 'new-id-1' }],
            onConflictDoNothing: async () => [],
          }),
        };
      },
      update: () => ({
        set: () => ({
          where: async () => [],
        }),
      }),
    };
    const credentials = {
      nextLoginId: vi.fn().mockResolvedValue('AGT-9001'),
      temporaryPassword: vi.fn().mockResolvedValue({ password: 'tmp', passwordHash: 'hash' }),
    };
    const audit = { recordAs: vi.fn().mockResolvedValue(undefined) };
    const svc = new TallyMastersService({} as never, audit as never, {} as never, credentials as never);

    await (svc as unknown as {
      ledger: (t: unknown, runId: string, coId: string, l: Record<string, unknown>, actor: unknown) => Promise<void>;
    }).ledger(
      tx,
      'run-1',
      'co-1',
      {
        guid: 'g-agent-1',
        name: 'Centuary Surat Agent',
        group: 'Commission Agents',
        gstin: '',
        mailingName: 'Centuary Surat Agent',
        address: ['Ring Road'],
        state: 'Gujarat',
        pin: '395002',
        contact: 'Raju',
        mobile: '9876543210',
        email: '',
        alterId: 1,
      },
      { kind: 'connector', id: 'c-1', label: 'Tally' },
    );

    expect(credentials.nextLoginId).toHaveBeenCalledWith(tx, 'agent');
    expect(insertedTables.length).toBe(3); // users, agents, agentCompanies
    expect(audit.recordAs).toHaveBeenCalledTimes(1);
  });

  it('TallyIngestService.agentNamed auto-creates an agent for the company and skips Direct/blank', async () => {
    const credentials = {
      nextLoginId: vi.fn().mockResolvedValue('AGT-9002'),
      temporaryPassword: vi.fn().mockResolvedValue({ password: 'tmp', passwordHash: 'hash' }),
    };
    const tx = {
      select: () => ({
        from: () => ({
          innerJoin: () => ({
            where: () => ({
              limit: async () => [],
            }),
          }),
        }),
      }),
      insert: () => ({
        values: () => ({
          returning: async () => [{ id: 'agent-new-1' }],
          onConflictDoNothing: async () => [],
        }),
      }),
    };
    const svc = new TallyIngestService({} as never, {} as never, credentials as never);
    const agentNamed = (svc as unknown as {
      agentNamed: (t: unknown, coId: string, name: string) => Promise<string | null>;
    }).agentNamed.bind(svc);

    expect(await agentNamed(tx, 'co-1', '')).toBeNull();
    expect(await agentNamed(tx, 'co-1', 'Direct')).toBeNull();
    expect(await agentNamed(tx, 'co-1', 'Centuary Surat Agent')).toBe('agent-new-1');
    expect(credentials.nextLoginId).toHaveBeenCalledTimes(1);
  });
});
