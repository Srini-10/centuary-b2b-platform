import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, isLocalHost } from '../../../scripts/preflight-enable-v2.cjs';

const scriptPath = path.resolve(fileURLToPath(import.meta.url), '../../../../scripts/preflight-enable-v2.cjs');

describe('TASK 3: Preflight Enable V2 Script Tests (scripts/preflight-enable-v2.cjs)', () => {
  it('1. parseArgs correctly extracts positional companyId and flags', () => {
    const res1 = parseArgs(['node', 'script.js', '00000000-0000-0000-0000-000000000001']);
    assert.deepEqual(res1, { companyId: '00000000-0000-0000-0000-000000000001', allowRemote: false });

    const res2 = parseArgs(['node', 'script.js', '--company-id', '00000000-0000-0000-0000-000000000002', '--allow-remote']);
    assert.deepEqual(res2, { companyId: '00000000-0000-0000-0000-000000000002', allowRemote: true });
  });

  it('2. isLocalHost accurately classifies local vs remote hosts', () => {
    assert.equal(isLocalHost('localhost'), true);
    assert.equal(isLocalHost('127.0.0.1'), true);
    assert.equal(isLocalHost('::1'), true);
    assert.equal(isLocalHost('aws-0-ap-south-1.pooler.supabase.com'), false);
    assert.equal(isLocalHost('192.168.1.100'), false);
  });

  it('3. Refuses to run if company ID argument is missing', () => {
    let output = '';
    let exitCode = 0;
    try {
      execFileSync(process.execPath, [scriptPath], {
        encoding: 'utf8',
        stdio: 'pipe',
        env: { ...process.env, PREFLIGHT_DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres' },
      });
    } catch (err: any) {
      exitCode = err.status;
      output = err.stderr || err.stdout;
    }
    assert.equal(exitCode, 1);
    assert.match(output, /Missing company ID/i);
  });

  it('4. Refuses to run if PREFLIGHT_DATABASE_URL is missing', () => {
    let output = '';
    let exitCode = 0;
    try {
      execFileSync(process.execPath, [scriptPath, '00000000-0000-0000-0000-000000000001'], {
        encoding: 'utf8',
        stdio: 'pipe',
        env: { ...process.env, PREFLIGHT_DATABASE_URL: '' },
      });
    } catch (err: any) {
      exitCode = err.status;
      output = err.stderr || err.stdout;
    }
    assert.equal(exitCode, 1);
    assert.match(output, /PREFLIGHT_DATABASE_URL environment variable is required/i);
  });

  it('5. Refuses to run against non-local host unless --allow-remote is passed', () => {
    let output = '';
    let exitCode = 0;
    try {
      execFileSync(process.execPath, [scriptPath, '00000000-0000-0000-0000-000000000001'], {
        encoding: 'utf8',
        stdio: 'pipe',
        env: { ...process.env, PREFLIGHT_DATABASE_URL: 'postgresql://postgres:secret@db.remote.supabase.co:5432/postgres' },
      });
    } catch (err: any) {
      exitCode = err.status;
      output = err.stderr || err.stdout;
    }
    assert.equal(exitCode, 1);
    assert.match(output, /non-local host \(db\.remote\.supabase\.co\)/i);
    assert.match(output, /--allow-remote/i);
  });
});
