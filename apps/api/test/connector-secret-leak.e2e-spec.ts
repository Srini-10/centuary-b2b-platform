import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { TokensService } from '../src/common/auth/tokens.service.js';
import { assertSafeTestDatabase } from './assert-safe-db.js';
import { assertLocalDatabase } from '../src/config/local-db-guard.mjs';

if (fs.existsSync('.env')) {
  process.loadEnvFile('.env');
}

assertLocalDatabase(process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL);

describe('API Secret-Logging Audit (apps/api/test/connector-secret-leak.e2e-spec.ts)', () => {
  let app: NestFastifyApplication;
  let directClient: Client;
  let tokensService: TokensService;

  const testCompanyId = randomUUID();
  const testConnectorId = `conn_audit_${randomUUID().slice(0, 8)}`;
  const FAKE_FAIL_SECRET = 'API-SECRET-FAILED-AUTH-9a1b2c';
  const FAKE_REVOKED_SECRET = 'API-SECRET-REVOKED-TOKEN-8d7e6f';

  let capturedLogs = '';
  const origStdout = process.stdout.write.bind(process.stdout);
  const origStderr = process.stderr.write.bind(process.stderr);
  const origConsoleLog = console.log.bind(console);
  const origConsoleError = console.error.bind(console);
  const origConsoleWarn = console.warn.bind(console);

  function startCapture() {
    capturedLogs = '';
    process.stdout.write = (chunk: any, ...args: any[]) => {
      capturedLogs += String(chunk);
      return origStdout(chunk, ...args);
    };
    process.stderr.write = (chunk: any, ...args: any[]) => {
      capturedLogs += String(chunk);
      return origStderr(chunk, ...args);
    };
    console.log = (...args: any[]) => {
      capturedLogs += args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ') + '\n';
      return origConsoleLog(...args);
    };
    console.error = (...args: any[]) => {
      capturedLogs += args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ') + '\n';
      return origConsoleError(...args);
    };
    console.warn = (...args: any[]) => {
      capturedLogs += args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ') + '\n';
      return origConsoleWarn(...args);
    };
  }

  function stopCapture(): string {
    process.stdout.write = origStdout;
    process.stderr.write = origStderr;
    console.log = origConsoleLog;
    console.error = origConsoleError;
    console.warn = origConsoleWarn;
    return capturedLogs;
  }

  beforeAll(async () => {
    const connStr = process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
    assertSafeTestDatabase(connStr);
    directClient = new Client({ connectionString: connStr });
    await directClient.connect();

    // Isolated cleanup of test company
    await directClient.query(`
      DELETE FROM app.connectors WHERE company_id = '${testCompanyId}';
      DELETE FROM app.companies WHERE id = '${testCompanyId}';
      INSERT INTO app.companies (id, name, tally_name, enabled, is_default, offline_sync_v2)
      VALUES ('${testCompanyId}', 'Isolated Secret Audit Co', 'Isolated Secret Audit Co', true, false, false);
    `);

    // Start NestJS application
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    tokensService = moduleRef.get(TokensService);
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await configureApp(app);
    await app.init();
    await app.listen(0, '127.0.0.1');
  });

  afterAll(async () => {
    if (app) await app.close();
    if (directClient) {
      try {
        await directClient.query(`
          DELETE FROM app.connectors WHERE company_id = '${testCompanyId}';
          DELETE FROM app.companies WHERE id = '${testCompanyId}';
        `);
      } catch { /* ignore cleanup error */ }
      await directClient.end();
    }
  });

  it('1. Failed connector authentication does not leak token into logs', async () => {
    startCapture();
    try {
      const invalidToken = `eyJhbGciOiJFZERTQSJ9.eyJraW5kIjoiY29ubmVjdG9yIiwic2VjcmV0Ijoi${FAKE_FAIL_SECRET}"}.${FAKE_FAIL_SECRET}`;
      const res = await app.inject({
        method: 'POST',
        url: '/v1/connector/tally/outbox/claim',
        headers: {
          authorization: `Bearer ${invalidToken}`,
        },
        payload: { batchSize: 10 },
      });

      expect(res.statusCode).toBe(401);
    } finally {
      const logs = stopCapture();
      expect(logs).not.toContain(FAKE_FAIL_SECRET);
      expect(logs.toLowerCase()).not.toContain(`bearer ${FAKE_FAIL_SECRET.toLowerCase()}`);
      expect(logs.toLowerCase()).not.toContain('authorization: bearer');
    }
  });

  it('2. Revoked connector token request does not leak token into logs', async () => {
    const tokenId = randomUUID();
    const revokedToken = await tokensService.signConnectorToken(testConnectorId, testCompanyId, tokenId);

    await directClient.query(`
      INSERT INTO app.connectors (id, company_id, connector_id, name, token_id, status)
      VALUES ($1, $2, $3, 'Test Audit Connector', $4, 'revoked')
      ON CONFLICT (company_id, connector_id) DO UPDATE SET status = 'revoked', token_id = $4;
    `, [randomUUID(), testCompanyId, testConnectorId, tokenId]);

    startCapture();
    try {
      const res = await app.inject({
        method: 'POST',
        url: '/v1/connector/tally/outbox/claim',
        headers: {
          authorization: `Bearer ${revokedToken}`,
          'x-test-secret': FAKE_REVOKED_SECRET,
        },
        payload: { batchSize: 10 },
      });

      expect(res.statusCode).toBe(401);
      const body = JSON.parse(res.body);
      expect(body.detail || body.title || body.message).toMatch(/revoked|inactive/i);
    } finally {
      const logs = stopCapture();
      expect(logs).not.toContain(FAKE_REVOKED_SECRET);
      expect(logs).not.toContain(revokedToken);
      expect(logs.toLowerCase()).not.toContain('authorization: bearer');
    }
  });
});
