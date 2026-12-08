import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { AuthGuard } from '../../common/auth/auth.guard.js';
import { CompanyAccessService } from '../../common/auth/company-access.service.js';
import { ConnectorAuthService, hashConnectorKey } from '../../common/auth/connector-auth.service.js';
import type { ConnectorContext } from '../../common/auth/decorators.js';
import { TokensService } from '../../common/auth/tokens.service.js';
import { ProblemFilter } from '../../common/errors/problem.filter.js';
import { companies, tallyOutbox, tallyRuns, tallySettings } from '../../database/schema/index.js';
import { ConnectorController } from './connector.controller.js';
import { TallyIngestService } from './tally-ingest.service.js';
import { TallyMastersService } from './tally-masters.service.js';
import { TallyPushService } from './tally-push.service.js';
import { TallyService } from './tally.service.js';

const COMPANY_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const COMPANY_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const RUN_A = '11111111-1111-4111-8111-111111111111';
const RUN_B = '22222222-2222-4222-8222-222222222222';

const CONN_A: ConnectorContext = { connectorId: 'pc-company-a', companyId: COMPANY_A };
const CONN_B: ConnectorContext = { connectorId: 'pc-company-b', companyId: COMPANY_B };
const LEGACY: ConnectorContext = { connectorId: 'legacy_connector' };

function extractParams(node: unknown, out: unknown[] = [], seen = new Set<unknown>()): unknown[] {
  if (!node || typeof node !== 'object' || seen.has(node)) return out;
  seen.add(node);
  const rec = node as Record<string, unknown>;
  if ('value' in rec && 'encoder' in rec) out.push(rec.value);
  if (Array.isArray(rec.queryChunks)) {
    for (const chunk of rec.queryChunks) extractParams(chunk, out, seen);
  }
  return out;
}

function makeSelectChain(rows: unknown[]) {
  const result = Promise.resolve(rows) as Promise<unknown[]> & {
    limit: ReturnType<typeof vi.fn>;
    groupBy: ReturnType<typeof vi.fn>;
  };
  result.limit = vi.fn().mockResolvedValue(rows);
  result.groupBy = vi.fn().mockResolvedValue(rows);
  return {
    from: vi.fn().mockReturnValue({
      where: vi.fn().mockReturnValue(result),
    }),
  };
}

describe('CPM-001: Connector authorization and tenant isolation', () => {
  describe('ConnectorAuthService.verify', () => {
    it('rejects JWT claims attempting to spoof legacy_connector or omit companyId', async () => {
      const tokens = {
        verifyConnectorToken: vi
          .fn()
          .mockResolvedValueOnce({ connectorId: 'legacy_connector', companyId: COMPANY_A, jti: 'jti-1' })
          .mockResolvedValueOnce({ connectorId: 'conn-1', companyId: '', jti: 'jti-2' }),
      };
      const db = { select: vi.fn(), update: vi.fn() };
      const auth = new ConnectorAuthService(db as any, tokens as any);

      await expect(auth.verify('Bearer a.b.c')).rejects.toMatchObject({ status: 401 });
      await expect(auth.verify('Bearer a.b.c')).rejects.toMatchObject({ status: 401 });
      expect(db.select).not.toHaveBeenCalled();
    });

    it('returns legacy_connector without companyId for static key and scoped context for valid V2 JWT', async () => {
      const legacyKey = 'cztally_test_legacy_secret';
      const tokens = {
        verifyConnectorToken: vi.fn().mockResolvedValue({
          connectorId: 'pc-company-a',
          companyId: COMPANY_A,
          jti: 'jti-valid',
        }),
      };
      const db = {
        select: vi
          .fn()
          .mockImplementationOnce(() => makeSelectChain([{ keyHash: hashConnectorKey(legacyKey) }]))
          .mockImplementationOnce(() =>
            makeSelectChain([
              {
                id: 'row-1',
                companyId: COMPANY_A,
                connectorId: 'pc-company-a',
                status: 'active',
                tokenId: 'jti-valid',
                previousTokenId: null,
                previousTokenExpiresAt: null,
              },
            ]),
          ),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue(undefined),
          }),
        }),
      };
      const auth = new ConnectorAuthService(db as any, tokens as any);

      await expect(auth.verify(`Bearer ${legacyKey}`)).resolves.toEqual({ connectorId: 'legacy_connector' });
      await expect(auth.verify('Bearer header.payload.sig')).resolves.toEqual({
        connectorId: 'pc-company-a',
        companyId: COMPANY_A,
      });
    });
  });

  describe('ConnectorController + services tenant enforcement', () => {
    function buildHarness(runMap: Record<string, { companyId: string; status: string; direction: string; type: string }>) {
      const db: any = {
        select: vi.fn().mockImplementation((fields?: Record<string, unknown>) => ({
          from: vi.fn().mockImplementation((table: unknown) => ({
            where: vi.fn().mockImplementation((cond: unknown) => {
              if (table === tallyRuns) {
                const params = extractParams(cond);
                const runId = params.find((p): p is string => typeof p === 'string' && p in runMap) ?? '';
                const row = runMap[runId];
                const rows = !row ? [] : [fields && 'status' in fields ? row : { companyId: row.companyId }];
                return Object.assign(Promise.resolve(rows), { limit: vi.fn().mockResolvedValue(rows) });
              }
              if (fields && 'enabled' in fields) {
                return Promise.resolve([{ enabled: true }]);
              }
              return makeSelectChain([{ id: 1, url: 'https://cpm.example', autoSync: true, intervalMinutes: 15, connectorVersion: '1.2.52' }]);
            }),
          })),
        })),
        insert: vi.fn().mockReturnValue({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([{ id: 'new-run-id' }]),
          }),
        }),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue(undefined),
          }),
        }),
        execute: vi.fn().mockResolvedValue({ rows: [] }),
        transaction: vi.fn(),
      };

      const ingest: any = {
        invoices: vi.fn().mockResolvedValue({ accepted: 1, failed: 0 }),
        salesOrders: vi.fn().mockResolvedValue({ accepted: 1, failed: 0 }),
        deliveryNotes: vi.fn().mockResolvedValue({ accepted: 1, failed: 0 }),
        receipts: vi.fn().mockResolvedValue({ accepted: 1, failed: 0 }),
        present: vi.fn().mockResolvedValue({ accepted: 0, failed: 0 }),
        stock: vi.fn().mockResolvedValue({ accepted: 1, failed: 0 }),
        log: vi.fn().mockResolvedValue(undefined),
        retryOpen: vi.fn().mockResolvedValue(undefined),
      };
      const masters: any = {
        ledgers: vi.fn().mockResolvedValue({ accepted: 1, failed: 0 }),
        lists: vi.fn().mockResolvedValue(undefined),
        stockGroups: vi.fn().mockResolvedValue({ accepted: 1, failed: 0 }),
        stockCategories: vi.fn().mockResolvedValue({ accepted: 1, failed: 0 }),
        stockItems: vi.fn().mockResolvedValue({ accepted: 1, failed: 0 }),
        postMasterCache: vi.fn().mockResolvedValue({ ok: true }),
      };

      const tally = new TallyService(db, {} as any, {} as any, {} as any, {} as any, {} as any);
      (tally as any).ingest = ingest;
      const push = new TallyPushService(db, {} as any, ingest, masters);
      (tally as any).push = push;

      const controller = new ConnectorController(tally, ingest, masters, push);
      return { controller, tally, push, ingest, masters, db };
    }

    it('rejects missing or un-scoped non-legacy ConnectorContext with 401', () => {
      const { controller } = buildHarness({});
      expect(() => controller.startSyncRun({ companyId: COMPANY_A } as any, undefined as any)).toThrow(
        'Connector credentials are missing.',
      );
      expect(() =>
        controller.startSyncRun({ companyId: COMPANY_A } as any, { connectorId: 'spoofed-without-company' }),
      ).toThrow('Connector token must be scoped to a company.');
    });

    it('prevents company-scoped V2 JWT from minting auto V2 tokens via v2-token while preserving legacy multi-company exchange', async () => {
      const { controller, tally } = buildHarness({});
      const spy = vi.spyOn(tally, 'issueAutoV2Token').mockResolvedValue({
        token: 'signed-v2-jwt',
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      });

      expect(() => controller.issueAutoV2Token({ companyId: COMPANY_B }, CONN_A)).toThrow(
        'Only the legacy connector key can mint auto V2 tokens.',
      );
      expect(() => controller.issueAutoV2Token({ companyId: COMPANY_A }, CONN_A)).toThrow(
        'Only the legacy connector key can mint auto V2 tokens.',
      );
      expect(spy).not.toHaveBeenCalled();

      await expect(controller.issueAutoV2Token({ companyId: COMPANY_A }, LEGACY)).resolves.toMatchObject({
        token: 'signed-v2-jwt',
      });
      await expect(controller.issueAutoV2Token({ companyId: COMPANY_B }, LEGACY)).resolves.toMatchObject({
        token: 'signed-v2-jwt',
      });
      expect(spy).toHaveBeenCalledTimes(2);
    });

    it('blocks cross-company startRun before touching DB (no company existence disclosure)', async () => {
      const { controller, db } = buildHarness({});

      await expect(
        controller.startSyncRun({ companyId: COMPANY_B, direction: 'pull', type: 'Full sync', trigger: 'auto', commandId: null }, CONN_A),
      ).rejects.toMatchObject({ status: 403 });
      expect(db.select).not.toHaveBeenCalled();

      await expect(
        controller.startSyncRun({ companyId: COMPANY_A, direction: 'pull', type: 'Full sync', trigger: 'auto', commandId: null }, CONN_A),
      ).resolves.toEqual({ id: 'new-run-id' });

      await expect(
        controller.startSyncRun({ companyId: COMPANY_A, direction: 'pull', type: 'Full sync', trigger: 'auto', commandId: null }, LEGACY),
      ).resolves.toEqual({ id: 'new-run-id' });
      await expect(
        controller.startSyncRun({ companyId: COMPANY_B, direction: 'pull', type: 'Full sync', trigger: 'auto', commandId: null }, LEGACY),
      ).resolves.toEqual({ id: 'new-run-id' });
    });

    it('blocks cross-company access across all run-bound legacy/shared routes before leaking run status', async () => {
      const { controller, ingest, masters } = buildHarness({
        [RUN_A]: { companyId: COMPANY_A, status: 'Running', direction: 'pull', type: 'Full sync' },
        [RUN_B]: { companyId: COMPANY_B, status: 'Success', direction: 'pull', type: 'Full sync' },
      });

      await expect(controller.reportSyncProgress({ id: RUN_B }, { pct: 50, step: 'x' }, CONN_A)).rejects.toMatchObject({
        status: 403,
      });
      await expect(
        controller.finishSyncRun({ id: RUN_B }, { status: 'Success', error: '', cursors: {} }, CONN_A),
      ).rejects.toMatchObject({ status: 403 });
      await expect(controller.postTallyInvoices({ runId: RUN_B, vouchers: [] }, CONN_A)).rejects.toMatchObject({
        status: 403,
      });
      await expect(controller.postTallySalesOrders({ runId: RUN_B, vouchers: [] }, CONN_A)).rejects.toMatchObject({
        status: 403,
      });
      await expect(controller.postTallyDeliveryNotes({ runId: RUN_B, vouchers: [] }, CONN_A)).rejects.toMatchObject({
        status: 403,
      });
      await expect(controller.postTallyReceipts({ runId: RUN_B, vouchers: [] }, CONN_A)).rejects.toMatchObject({
        status: 403,
      });
      await expect(
        controller.postTallyPresent({ runId: RUN_B, kind: 'sales', from: '2026-04-01', to: '2026-04-02', guids: [] }, CONN_A),
      ).rejects.toMatchObject({ status: 403 });
      await expect(controller.postTallyStock({ runId: RUN_B, items: [] }, CONN_A)).rejects.toMatchObject({
        status: 403,
      });
      await expect(controller.postTallyLedgers({ runId: RUN_B, ledgers: [] }, CONN_A)).rejects.toMatchObject({
        status: 403,
      });
      await expect(
        controller.postTallyLists({ runId: RUN_B, groups: [], categories: [], items: [] } as any, CONN_A),
      ).rejects.toMatchObject({ status: 403 });
      await expect(controller.postTallyStockGroups({ runId: RUN_B, groups: [] }, CONN_A)).rejects.toMatchObject({
        status: 403,
      });
      await expect(
        controller.postTallyStockCategories({ runId: RUN_B, categories: [] }, CONN_A),
      ).rejects.toMatchObject({ status: 403 });
      await expect(controller.postTallyStockItems({ runId: RUN_B, items: [] }, CONN_A)).rejects.toMatchObject({
        status: 403,
      });

      expect(ingest.invoices).not.toHaveBeenCalled();
      expect(masters.ledgers).not.toHaveBeenCalled();

      await expect(controller.postTallyInvoices({ runId: RUN_A, vouchers: [] }, CONN_A)).resolves.toEqual({
        accepted: 1,
        failed: 0,
      });
      expect(ingest.invoices).toHaveBeenCalledWith(RUN_A, COMPANY_A, []);
    });

    it('blocks cross-company pick/ack/errors and scopes null-runId connector errors to caller company', async () => {
      const { controller, push, ingest } = buildHarness({
        [RUN_A]: { companyId: COMPANY_A, status: 'Running', direction: 'push', type: 'Changes to Tally' },
        [RUN_B]: { companyId: COMPANY_B, status: 'Failed', direction: 'pull', type: 'Changes to Tally' },
      });

      await expect(controller.pickTallyChanges({ runId: RUN_B, limit: 10 }, CONN_A)).rejects.toMatchObject({
        status: 403,
      });
      await expect(controller.ackTallyChanges({ runId: RUN_B, results: [] }, CONN_A)).rejects.toMatchObject({
        status: 403,
      });
      await expect(
        controller.reportConnectorError({ runId: RUN_B, ref: 'ERR', message: 'msg' }, CONN_A),
      ).rejects.toMatchObject({ status: 403 });

      await controller.reportConnectorError({ runId: null, ref: 'LOCAL', message: 'disk full' }, CONN_A);
      expect(ingest.log).toHaveBeenCalledWith(null, COMPANY_A, 'connector', 'LOCAL', 'disk full');

      const pickSpy = vi.spyOn(push, 'pick').mockResolvedValue({ items: [] });
      await controller.pickTallyChanges({ runId: RUN_A, limit: 10 }, LEGACY);
      expect(pickSpy).toHaveBeenCalledWith(RUN_A, 10, undefined);

      await controller.pickTallyChanges({ runId: RUN_A, limit: 10 }, CONN_A);
      expect(pickSpy).toHaveBeenCalledWith(RUN_A, 10, COMPANY_A);
    });

    it('restricts heartbeat with a scoped V2 JWT so it never accesses other companies or global settings', async () => {
      const companyA = {
        id: COMPANY_A,
        tallyName: 'Mill A',
        tallyGuid: 'GUID-A',
        enabled: true,
        offlineSyncV2: true,
        cursors: {},
        historySyncedAt: new Date(),
      };
      const companyB = {
        id: COMPANY_B,
        tallyName: 'Mill B',
        tallyGuid: 'GUID-B',
        enabled: true,
        offlineSyncV2: false,
        cursors: {},
        historySyncedAt: new Date(),
      };
      const updatedTables: unknown[] = [];
      const companyUpdates: string[] = [];

      const db: any = {
        select: vi.fn().mockImplementation((fields?: Record<string, unknown>) => ({
          from: vi.fn().mockImplementation((table: unknown) => {
            if (table === tallyOutbox) {
              return {
                where: vi.fn().mockReturnValue({
                  groupBy: vi.fn().mockResolvedValue([]),
                }),
              };
            }
            if (table === companies && fields === undefined) {
              return {
                where: vi.fn().mockImplementation((cond: unknown) => {
                  const params = extractParams(cond);
                  if (params.includes(COMPANY_A) || params.includes('GUID-A')) return Promise.resolve([companyA]);
                  if (params.includes(COMPANY_B) || params.includes('GUID-B')) return Promise.resolve([companyB]);
                  return Promise.resolve([]);
                }),
              };
            }
            return {
              where: vi.fn().mockResolvedValue([{ at: new Date() }]),
            };
          }),
        })),
        update: vi.fn().mockImplementation((table: unknown) => {
          updatedTables.push(table);
          return {
            set: vi.fn().mockReturnValue({
              where: vi.fn().mockImplementation((cond: unknown) => {
                if (table === companies) {
                  const params = extractParams(cond);
                  const target = params.includes(COMPANY_A) ? companyA : companyB;
                  companyUpdates.push(target.id);
                  return { returning: vi.fn().mockResolvedValue([target]) };
                }
                return Promise.resolve(undefined);
              }),
            }),
          };
        }),
        execute: vi.fn().mockResolvedValue({ rows: [] }),
      };

      const tally = new TallyService(db, {} as any, {} as any, {} as any, {} as any, {} as any);
      const push = { requeueFailed: vi.fn(), release: vi.fn() };
      (tally as any).push = push;
      vi.spyOn(tally as any, 'settings').mockResolvedValue({
        id: 1,
        url: 'https://cpm.example',
        autoSync: true,
        intervalMinutes: 15,
        connectorVersion: '1.2.0',
      });

      const controller = new ConnectorController(tally, {} as any, {} as any, push as any);
      const reports = [
        { name: 'Mill A', guid: 'GUID-A', formalName: '', mailingName: '', address: [], state: '', pin: '', gstin: '' },
        { name: 'Mill B', guid: 'GUID-B', formalName: '', mailingName: '', address: [], state: '', pin: '', gstin: '' },
      ];

      // Scoped token for Company A only sees and updates Company A, skips tallySettings and global requeue/release
      const scopedBeat = await controller.connectorHeartbeat(
        { version: '1.2.52', tallyReachable: true, companies: reports },
        CONN_A,
      );
      expect(scopedBeat.companies.map((c) => c.id)).toEqual([COMPANY_A]);
      expect(companyUpdates).toEqual([COMPANY_A]);
      expect(updatedTables).not.toContain(tallySettings);
      expect(push.requeueFailed).not.toHaveBeenCalled();
      expect(push.release).not.toHaveBeenCalled();

      // Legacy connector preserves multi-company loop
      companyUpdates.length = 0;
      updatedTables.length = 0;
      const legacyBeat = await controller.connectorHeartbeat(
        { version: '1.2.52', tallyReachable: true, companies: reports },
        LEGACY,
      );
      expect(legacyBeat.companies.map((c) => c.id)).toEqual([COMPANY_A, COMPANY_B]);
      expect(companyUpdates).toEqual([COMPANY_A, COMPANY_B]);
      expect(updatedTables).toContain(tallySettings);
      expect(push.requeueFailed).toHaveBeenCalledTimes(1);
      expect(push.release).toHaveBeenCalledTimes(1);

      expect(CONN_B.companyId).toBe(COMPANY_B);
    });
  });

  describe('HTTP pipeline (AuthGuard + ConnectorController + ProblemFilter)', () => {
    it('returns sanitized 403 RFC 9457 error responses for cross-tenant requests and allows legacy multi-company calls', async () => {
      const verifyMock = vi.fn(async (header?: string) => {
        if (header === 'Bearer token-a') return CONN_A;
        if (header === 'Bearer legacy-secret') return LEGACY;
        return Promise.reject(new Error('unexpected auth'));
      });

      const tallyStub: Partial<TallyService> = {
        startRun: vi.fn(async (input, expectedCompanyId) => {
          if (expectedCompanyId && input.companyId !== expectedCompanyId) {
            const { AppError } = await import('../../common/errors/app-error.js');
            throw new AppError('forbidden', 403, 'Connector token is not authorized for this company.');
          }
          return { id: RUN_A };
        }),
        issueAutoV2Token: vi.fn(async () => ({
          token: 'minted-v2',
          expiresAt: '2027-01-01T00:00:00.000Z',
        })),
      };

      const moduleRef = await Test.createTestingModule({
        controllers: [ConnectorController],
        providers: [
          { provide: APP_GUARD, useClass: AuthGuard },
          { provide: APP_FILTER, useClass: ProblemFilter },
          { provide: TokensService, useValue: {} },
          { provide: CompanyAccessService, useValue: {} },
          { provide: ConnectorAuthService, useValue: { verify: verifyMock } },
          { provide: TallyService, useValue: tallyStub },
          { provide: TallyIngestService, useValue: {} },
          { provide: TallyMastersService, useValue: {} },
          { provide: TallyPushService, useValue: {} },
        ],
      }).compile();

      const app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
      app.setGlobalPrefix('v1');
      await app.init();

      try {
        // Cross-tenant V2 token on /v1/connector/tally/v2-token -> 403 without sensitive payload
        const v2TokenRes = await app.inject({
          method: 'POST',
          url: '/v1/connector/tally/v2-token',
          headers: { authorization: 'Bearer token-a' },
          payload: { companyId: COMPANY_B },
        });
        expect(v2TokenRes.statusCode).toBe(403);
        expect(v2TokenRes.body).not.toContain(COMPANY_B);
        expect(v2TokenRes.body).not.toContain('minted-v2');

        // Cross-tenant V2 token on /v1/connector/tally/runs -> 403 without company details
        const runRes = await app.inject({
          method: 'POST',
          url: '/v1/connector/tally/runs',
          headers: { authorization: 'Bearer token-a' },
          payload: { companyId: COMPANY_B, direction: 'pull', type: 'Full sync', trigger: 'auto' },
        });
        expect(runRes.statusCode).toBe(403);
        expect(runRes.body).not.toContain(COMPANY_B);

        // Legacy static key on /v1/connector/tally/v2-token for Company B -> 200
        const legacyRes = await app.inject({
          method: 'POST',
          url: '/v1/connector/tally/v2-token',
          headers: { authorization: 'Bearer legacy-secret' },
          payload: { companyId: COMPANY_B },
        });
        expect(legacyRes.statusCode).toBe(200);
        expect(legacyRes.json()).toMatchObject({ token: 'minted-v2' });
      } finally {
        await app.close();
      }
    });
  });
});
