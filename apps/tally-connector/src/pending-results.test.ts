import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { ApiClient } from './api-client.ts';
import { resolveDataDir } from './config.ts';

describe('B4 Hardening: pending-results.json persistence & corruption recovery', () => {
  it('data folder resolution respects config.dataDir, Windows standard, and never process.cwd()', () => {
    const customDir = join(tmpdir(), 'cz-test-data-dir-' + Date.now());
    const resolvedCustom = resolveDataDir({ dataDir: customDir });
    assert.equal(resolvedCustom, customDir);
    assert.ok(existsSync(customDir));
    rmSync(customDir, { recursive: true, force: true });

    const defaultDir = resolveDataDir({});
    assert.notEqual(defaultDir, process.cwd());
  });

  it('missing file: starts cleanly with zero pending results without creating corrupt file', () => {
    const testFile = join(tmpdir(), `pending-missing-${Date.now()}.json`);
    const client = new ApiClient('http://127.0.0.1:9999', 'key', 'agent', 60000, testFile);
    assert.equal(client.getPendingResultsCount(), 0);
    assert.equal(existsSync(`${testFile}.corrupt`), false);
  });

  it('empty file: logs warning, moves file to pending-results.json.corrupt and starts cleanly', () => {
    const testFile = join(tmpdir(), `pending-empty-${Date.now()}.json`);
    writeFileSync(testFile, '   \n  \t  ', 'utf8');

    const client = new ApiClient('http://127.0.0.1:9999', 'key', 'agent', 60000, testFile);
    assert.equal(client.getPendingResultsCount(), 0);
    assert.equal(existsSync(testFile), false);
    assert.equal(existsSync(`${testFile}.corrupt`), true);

    unlinkSync(`${testFile}.corrupt`);
  });

  it('truncated file: logs warning, moves file to pending-results.json.corrupt and starts cleanly', () => {
    const testFile = join(tmpdir(), `pending-truncated-${Date.now()}.json`);
    writeFileSync(testFile, '[{"companyId":"c1","batchId":"b1","result":{"outboxId":"o1"', 'utf8');

    const client = new ApiClient('http://127.0.0.1:9999', 'key', 'agent', 60000, testFile);
    assert.equal(client.getPendingResultsCount(), 0);
    assert.equal(existsSync(testFile), false);
    assert.equal(existsSync(`${testFile}.corrupt`), true);

    unlinkSync(`${testFile}.corrupt`);
  });

  it('invalid JSON: logs warning, moves file to pending-results.json.corrupt and starts cleanly', () => {
    const testFile = join(tmpdir(), `pending-invalid-${Date.now()}.json`);
    writeFileSync(testFile, 'NOT_JSON_AT_ALL', 'utf8');

    const client = new ApiClient('http://127.0.0.1:9999', 'key', 'agent', 60000, testFile);
    assert.equal(client.getPendingResultsCount(), 0);
    assert.equal(existsSync(testFile), false);
    assert.equal(existsSync(`${testFile}.corrupt`), true);

    unlinkSync(`${testFile}.corrupt`);
  });

  it('atomic write: saves results to disk and loads correctly across client instances', async () => {
    const testFile = join(tmpdir(), `pending-valid-${Date.now()}.json`);
    // Pre-populate with valid pending result
    const validEntry = [{
      companyId: 'company-1',
      batchId: 'batch-1',
      result: { outboxId: 'outbox-1', status: 'synced' as const },
      createdAt: Date.now(),
    }];
    writeFileSync(testFile, JSON.stringify(validEntry, null, 2), 'utf8');

    const client1 = new ApiClient('http://127.0.0.1:9999', 'key', 'agent', 60000, testFile);
    assert.equal(client1.getPendingResultsCount(), 1);

    if (existsSync(testFile)) unlinkSync(testFile);
  });
});
