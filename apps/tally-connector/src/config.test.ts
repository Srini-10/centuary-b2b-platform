import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, loadConfig } from './config.ts';
import { writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('Connector Configuration & Legacy Mode Default', () => {
  it('DEFAULTS has mode set to legacy', () => {
    assert.equal(DEFAULTS.mode, 'legacy');
  });

  it('with no mode set in config file, loadConfig returns mode: "legacy"', () => {
    const tmpConfig = join(tmpdir(), `test-connector-${Date.now()}.json`);
    try {
      writeFileSync(tmpConfig, JSON.stringify({
        apiUrl: 'https://api.centuary.com',
        key: 'test-legacy-key',
      }));

      const loaded = loadConfig(tmpConfig);
      assert.equal(loaded.mode, 'legacy');
      assert.equal(loaded.apiUrl, 'https://api.centuary.com');
      assert.equal(loaded.key, 'test-legacy-key');
    } finally {
      try { unlinkSync(tmpConfig); } catch {}
    }
  });

  it('with mode explicitly set to v2, loadConfig returns mode: "v2"', () => {
    const tmpConfig = join(tmpdir(), `test-connector-v2-${Date.now()}.json`);
    try {
      writeFileSync(tmpConfig, JSON.stringify({
        apiUrl: 'https://api.centuary.com',
        key: 'test-v2-token',
        mode: 'v2',
        companyId: '00000000-0000-4000-8000-000000000001',
      }));

      const loaded = loadConfig(tmpConfig);
      assert.equal(loaded.mode, 'v2');
      assert.equal(loaded.companyId, '00000000-0000-4000-8000-000000000001');
    } finally {
      try { unlinkSync(tmpConfig); } catch {}
    }
  });
});
