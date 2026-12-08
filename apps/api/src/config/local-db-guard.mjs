/**
 * Shared local-only database guard for all e2e tests, seeds, and local scripts.
 * Refuses any non-local host and any host containing "supabase".
 */
export function assertLocalDatabase(url, label = 'DATABASE_URL') {
  if (!url || typeof url !== 'string') {
    throw new Error(`[SAFETY REFUSAL] ${label} is missing. Refusing to run against an unknown database.`);
  }
  const normalized = url.toLowerCase();
  if (normalized.includes('supabase') || normalized.includes('aws-0')) {
    throw new Error(
      `[SAFETY REFUSAL] Refusing to run against non-local/supabase database (${url.split('@').pop()}).`,
    );
  }
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^\[|\]$/g, '');
  } catch {
    throw new Error(`[SAFETY REFUSAL] Invalid ${label} URL.`);
  }
  if (!['127.0.0.1', 'localhost', '::1'].includes(host)) {
    throw new Error(
      `[SAFETY REFUSAL] Refusing to run against non-local database host "${host}". ${label} must point to localhost or 127.0.0.1.`,
    );
  }
}
