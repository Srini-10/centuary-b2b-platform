export function assertSafeTestDatabase(urlStr: string): void {
  if (!urlStr || typeof urlStr !== 'string') {
    throw new Error('[SAFETY] Refusing to run tests: database URL is missing or empty.');
  }
  let parsed: URL;
  try {
    parsed = new URL(urlStr);
  } catch (err) {
    throw new Error(`[SAFETY] Refusing to run tests: invalid database URL "${urlStr}".`);
  }
  const host = parsed.hostname;
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  if (!isLocal) {
    throw new Error(
      `[SAFETY] Refusing to run destructive tests against non-local host "${host}". Host must be localhost or 127.0.0.1.`,
    );
  }
  const dbName = parsed.pathname.replace(/^\//, '');
  if (!dbName.toLowerCase().includes('test')) {
    throw new Error(
      `[SAFETY] Refusing to run destructive tests against database "${dbName}". Database name must contain "test".`,
    );
  }
}
