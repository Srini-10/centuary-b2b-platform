import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';

export interface InstanceLock {
  lockPath: string;
  release: () => void;
}

interface LockMeta {
  pid: number;
  token: string;
  startedAt: string;
  companyId: string;
}

export function isProcessRunning(pid: number): boolean {
  try {
    // Sending signal 0 checks if process exists without killing it
    process.kill(pid, 0);
    return true;
  } catch (e: unknown) {
    return (e as { code?: string })?.code === 'EPERM'; // Exists but belongs to another user
  }
}

function parseLockMeta(raw: string): { pid: number; token?: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) return { pid: Number(trimmed) };
  try {
    const parsed = JSON.parse(trimmed) as Partial<LockMeta>;
    if (typeof parsed.pid === 'number' && parsed.pid > 0) {
      return { pid: parsed.pid, token: typeof parsed.token === 'string' ? parsed.token : undefined };
    }
  } catch {
    return null;
  }
  return null;
}

export function acquireInstanceLock(companyId: string, customDir?: string): InstanceLock {
  const dir = customDir ? resolve(process.cwd(), customDir) : tmpdir();
  const safeId = companyId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const lockPath = resolve(dir, `cz-connector-${safeId}.lock`);
  const token = randomUUID();
  const payload = JSON.stringify({
    pid: process.pid,
    token,
    startedAt: new Date().toISOString(),
    companyId,
  } satisfies LockMeta);

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      // Exclusive atomic creation prevents two processes from overwriting each other's lock.
      writeFileSync(lockPath, payload, { encoding: 'utf8', flag: 'wx' });
      break;
    } catch (err: unknown) {
      if ((err as { code?: string })?.code !== 'EEXIST') throw err;
      const existing = existsSync(lockPath) ? parseLockMeta(readFileSync(lockPath, 'utf8')) : null;
      if (existing && isProcessRunning(existing.pid)) {
        throw new Error(
          `[SingleInstanceLock] Refusing to start: Another connector process (PID ${existing.pid}) is already running for company "${companyId}".`,
        );
      }
      // Stale lock from a terminated process: unlink and retry exclusive create.
      try {
        unlinkSync(lockPath);
      } catch {
        // Another starter may have just unlinked/replaced it; next iteration will see EEXIST with live PID.
      }
      if (attempt === 2) {
        writeFileSync(lockPath, payload, { encoding: 'utf8', flag: 'wx' });
      }
    }
  }

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    try {
      if (!existsSync(lockPath)) return;
      const current = parseLockMeta(readFileSync(lockPath, 'utf8'));
      // Only unlink if this exact process+token still owns the lock.
      if (current && current.pid === process.pid && (!current.token || current.token === token)) {
        unlinkSync(lockPath);
      }
    } catch {
      /* ignore */
    }
  };

  return { lockPath, release };
}
