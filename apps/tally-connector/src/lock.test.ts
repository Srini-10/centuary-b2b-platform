import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { acquireInstanceLock } from './lock.ts';

describe('Connector instance lock hardening', () => {
  it('blocks concurrent acquisition when a live PID owns the lock', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cz-lock-live-'));
    try {
      const lock1 = acquireInstanceLock('company-1', dir);
      assert.throws(
        () => acquireInstanceLock('company-1', dir),
        /Refusing to start: Another connector process/,
      );
      lock1.release();
      assert.equal(existsSync(lock1.lockPath), false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reclaims a stale lock left by a dead PID', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cz-lock-stale-'));
    try {
      const lockPath = join(dir, 'cz-connector-company-2.lock');
      writeFileSync(lockPath, JSON.stringify({ pid: 99999999, token: 'dead-token', startedAt: '2026-01-01T00:00:00Z', companyId: 'company-2' }), 'utf8');
      const lock = acquireInstanceLock('company-2', dir);
      const stored = JSON.parse(readFileSync(lock.lockPath, 'utf8'));
      assert.equal(stored.pid, process.pid);
      lock.release();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('does not unlink a lock file owned by another token on release', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cz-lock-owner-'));
    try {
      const lock = acquireInstanceLock('company-3', dir);
      // Simulate another process/token now owning the lock file
      writeFileSync(lock.lockPath, JSON.stringify({ pid: process.pid, token: 'other-owner-token', startedAt: new Date().toISOString(), companyId: 'company-3' }), 'utf8');
      lock.release();
      assert.equal(existsSync(lock.lockPath), true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
