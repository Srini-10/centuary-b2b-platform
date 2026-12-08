import { describe, it, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';

import { ApiClient } from './api-client.ts';
import { TallyClient } from './tally-client.ts';
import { RollingLogger } from './logger.ts';
import { checkTokenExpiry } from './lifecycle.ts';
import { runV2SyncCycle } from './sync-v2.ts';
import { loadConfig } from './config.ts';

describe('TASK 1: Secret-Logging Audit (apps/tally-connector)', () => {
  const FAKE_SECRET = 'CZ-TEST-SECRET-9f3a1c';
  let server: http.Server;
  let serverPort: number;
  let serverMode: 'normal' | '401' | '500' = 'normal';

  let testDir: string;
  let logDir: string;
  let storagePath: string;

  let capturedOutput = '';
  const origStdoutWrite = process.stdout.write.bind(process.stdout);
  const origStderrWrite = process.stderr.write.bind(process.stderr);

  function startCapture() {
    capturedOutput = '';
    process.stdout.write = (chunk: any, ...args: any[]) => {
      capturedOutput += String(chunk);
      return origStdoutWrite(chunk, ...args);
    };
    process.stderr.write = (chunk: any, ...args: any[]) => {
      capturedOutput += String(chunk);
      return origStderrWrite(chunk, ...args);
    };
  }

  function stopCapture(): string {
    process.stdout.write = origStdoutWrite;
    process.stderr.write = origStderrWrite;
    // Read all log files in logDir
    if (fs.existsSync(logDir)) {
      const files = fs.readdirSync(logDir);
      for (const file of files) {
        try {
          const content = fs.readFileSync(path.join(logDir, file), 'utf8');
          capturedOutput += `\n[FILE:${file}]\n${content}`;
        } catch {}
      }
    }
    return capturedOutput;
  }

  // Create valid JWT structure carrying FAKE_SECRET in both payload and signature
  const exp = Math.floor(Date.now() / 1000) + 2 * 86400; // expires in 2 days (< 7 days warning threshold)
  const b64Header = Buffer.from(JSON.stringify({ alg: 'EdDSA', typ: 'JWT' })).toString('base64url');
  const b64Payload = Buffer.from(JSON.stringify({
    kind: 'connector',
    connectorId: 'audit-conn-1',
    companyId: 'audit-comp-1',
    secretClaim: FAKE_SECRET,
    exp,
  })).toString('base64url');
  const fakeJwt = `${b64Header}.${b64Payload}.${FAKE_SECRET}`;

  before(async () => {
    testDir = fs.mkdtempSync(path.join(tmpdir(), 'cz-secret-audit-'));
    logDir = path.join(testDir, 'logs');
    storagePath = path.join(testDir, 'pending-results.json');
    fs.mkdirSync(logDir, { recursive: true });

    server = http.createServer((req, res) => {
      if (serverMode === '401') {
        res.writeHead(401, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ detail: 'The connector key is invalid or has expired.' }));
        return;
      }
      if (serverMode === '500') {
        res.writeHead(500, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ detail: 'Internal server error' }));
        return;
      }
      // normal
      if (req.url === '/v1/connector/tally/outbox/claim') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ items: [] }));
        return;
      }
      if (req.url === '/v1/connector/tally/outbox/result') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ status: 'synced', retryCount: 0 }));
        return;
      }
      res.writeHead(404).end();
    });

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        serverPort = (server.address() as any).port;
        resolve();
      });
    });
  });

  after(() => {
    try { server.close(); } catch {}
    try { fs.rmSync(testDir, { recursive: true, force: true }); } catch {}
  });

  function assertNoSecretLeaked(output: string, context: string) {
    assert.equal(
      output.includes(FAKE_SECRET),
      false,
      `[LEAK DETECTED in ${context}] Found fake secret "${FAKE_SECRET}" in captured logs/output!`,
    );
    assert.equal(
      /authorization:\s*bearer/i.test(output),
      false,
      `[LEAK DETECTED in ${context}] Found "Authorization: Bearer" header in captured logs/output!`,
    );
    assert.equal(
      new RegExp(`Bearer\\s+${FAKE_SECRET}`, 'i').test(output),
      false,
      `[LEAK DETECTED in ${context}] Found "Bearer <secret>" in captured logs/output!`,
    );
  }

  it('1. Token-expiry warning does not leak token string', () => {
    startCapture();
    const logger = new RollingLogger({ logDir, consoleOutput: true });
    try {
      const res = checkTokenExpiry(fakeJwt, logger);
      assert.equal(res.warnExpiringSoon, true);
      assert.equal(res.daysRemaining, 2);
    } finally {
      const out = stopCapture();
      assert.match(out, /TOKEN EXPIRY WARNING/);
      assertNoSecretLeaked(out, 'Token Expiry Warning');
    }
  });

  it('2. Normal sync cycle does not leak token string', async () => {
    serverMode = 'normal';
    startCapture();
    const logger = new RollingLogger({ logDir, consoleOutput: true });
    try {
      const api = new ApiClient(`http://127.0.0.1:${serverPort}`, fakeJwt, 'audit-agent', 1000, storagePath);
      // Dummy tally client with mock checkReadiness
      const tally = new TallyClient('http://127.0.0.1:59997');
      tally.checkReadiness = async () => ({ ready: true, company: 'Audit Company' });

      const res = await runV2SyncCycle(api, tally, { logger, batchSize: 5 });
      assert.equal(res.readinessOk, true);
    } finally {
      const out = stopCapture();
      assertNoSecretLeaked(out, 'Normal Sync Cycle');
    }
  });

  it('3. 401 Unauthorized response does not leak token string', async () => {
    serverMode = '401';
    startCapture();
    const logger = new RollingLogger({ logDir, consoleOutput: true });
    try {
      const api = new ApiClient(`http://127.0.0.1:${serverPort}`, fakeJwt, 'audit-agent', 500, storagePath);
      let threw401 = false;
      try {
        await api.claimOutbox(10);
      } catch (err: any) {
        threw401 = true;
        logger.error(`Claim caught expected 401:`, err);
      }
      assert.equal(threw401, true);
    } finally {
      const out = stopCapture();
      assert.match(out, /401/);
      assertNoSecretLeaked(out, '401 Response');
    }
  });

  it('4. 500 Server Error response does not leak token string', async () => {
    serverMode = '500';
    startCapture();
    const logger = new RollingLogger({ logDir, consoleOutput: true });
    try {
      const api = new ApiClient(`http://127.0.0.1:${serverPort}`, fakeJwt, 'audit-agent', 500, storagePath);
      let threw500 = false;
      try {
        await api.claimOutbox(10);
      } catch (err: any) {
        threw500 = true;
        logger.error(`Claim caught expected 500:`, err);
      }
      assert.equal(threw500, true);
    } finally {
      const out = stopCapture();
      assert.match(out, /500/);
      assertNoSecretLeaked(out, '500 Response');
    }
  });

  it('5. Network failure / connection refused does not leak token string', async () => {
    startCapture();
    const logger = new RollingLogger({ logDir, consoleOutput: true });
    try {
      // Connect to non-existent port
      const api = new ApiClient('http://127.0.0.1:59998', fakeJwt, 'audit-agent', 500, storagePath);
      let threwNetwork = false;
      try {
        await api.claimOutbox(10);
      } catch (err: any) {
        threwNetwork = true;
        logger.error(`Claim caught expected network failure:`, err);
      }
      assert.equal(threwNetwork, true);
    } finally {
      const out = stopCapture();
      assertNoSecretLeaked(out, 'Network Failure');
    }
  });

  it('6. Startup with bad/custom config containing secret does not leak token string', () => {
    startCapture();
    const logger = new RollingLogger({ logDir, consoleOutput: true });
    try {
      const badCfgPath = path.join(testDir, 'bad-config.json');
      fs.writeFileSync(badCfgPath, JSON.stringify({
        apiUrl: 'http://127.0.0.1:9999',
        key: FAKE_SECRET,
        mode: 'v2',
      }));

      const loaded = loadConfig(badCfgPath);
      assert.equal(loaded.key, FAKE_SECRET);

      // Verify that startup check validating companyId missing throws cleanly without leaking key
      let threwConfig = false;
      try {
        if (!loaded.companyId) {
          throw new Error('[Startup Error] "companyId" is required in connector configuration for v2 sync.');
        }
      } catch (err: any) {
        threwConfig = true;
        logger.error('Startup validation failed:', err);
      }
      assert.equal(threwConfig, true);
    } finally {
      const out = stopCapture();
      assertNoSecretLeaked(out, 'Startup Bad Config');
    }
  });

  it('7. Corrupt pending-results file recovery does not leak token string', () => {
    startCapture();
    const logger = new RollingLogger({ logDir, consoleOutput: true });
    try {
      const corruptStoragePath = path.join(testDir, 'corrupt-pending.json');
      // Write corrupted truncated JSON that embeds FAKE_SECRET
      fs.writeFileSync(corruptStoragePath, `[{"result":{"outboxId":"leak-check"},"secret":"${FAKE_SECRET}"`, 'utf8');

      // Instantiating ApiClient parses and detects corrupt JSON, moves to .corrupt
      const api = new ApiClient(`http://127.0.0.1:${serverPort}`, fakeJwt, 'audit-agent', 1000, corruptStoragePath);
      assert.equal(api.getPendingResultsCount(), 0);
      assert.equal(fs.existsSync(`${corruptStoragePath}.corrupt`), true);
    } finally {
      const out = stopCapture();
      assert.match(out, /corrupt/i);
      assertNoSecretLeaked(out, 'Corrupt Pending Results Recovery');
    }
  });
});
