import type { Problem } from '@cz/contracts';
import { companyHeaders } from './company';

export class ApiError extends Error {
  // Status 0: no answer came back (network failure or time limit), so a change that was sent may or may not have been saved.
  constructor(
    readonly status: number,
    readonly problem: Problem | null,
    message?: string,
  ) {
    super(message ?? problem?.detail ?? `Request failed (${status})`);
  }

  get unanswered() {
    return this.status === 0;
  }

  get fieldErrors(): Record<string, string> {
    return Object.fromEntries((this.problem?.errors ?? []).map((e) => [e.path, e.message]));
  }
}

const HEADERS = { 'x-cz-client': 'admin' };
const headers = () => ({ ...HEADERS, ...companyHeaders() });
let refreshing: Promise<boolean> | null = null;

// A request the server never answers would otherwise leave its button waiting for ever; generous, as imports take a while.
const TIMEOUT_MS = 60_000;

// Without an answer a read can simply be retried, but a change may or may not have been made, so it is never reported as saved.
function noAnswer(method: string, timedOut: boolean) {
  if (method !== 'GET') return 'No answer from the server, so this may not have been saved. The screen has been refreshed — check it before trying again.';
  return timedOut ? 'The server took too long to answer — try again.' : "Couldn't reach the server — check the connection and try again.";
}

// Failed calls are logged for support with the API's request id; never bodies, tokens or query strings (which carry searches).
function logFailure(method: string, path: string, outcome: string | number, requestId?: string) {
  const reqSuffix = requestId ? ` (request ${requestId})` : '';
  console.warn(`[api] ${method} ${path.split('?')[0]} → ${outcome}${reqSuffix}`);
}

// One refresh at a time; concurrent 401s wait for the same rotation instead of racing it.
const refresh = () =>
  (refreshing ??= fetch('/api/v1/auth/web/refresh', { method: 'POST', headers: HEADERS })
    .then((response) => response.ok)
    .finally(() => {
      refreshing = null;
    }));

async function request<T>(method: string, path: string, body?: unknown, extra: Record<string, string> = {}, retry = true): Promise<T> {
  const baseHeaders = path.startsWith('/v1/auth/') ? HEADERS : headers();
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      cache: 'no-store',
      headers: body === undefined ? { ...baseHeaders, ...extra } : { ...baseHeaders, ...extra, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error_) {
    const timedOut = error_ instanceof DOMException && error_.name === 'TimeoutError';
    logFailure(method, path, timedOut ? 'no answer in time' : 'network failure');
    throw new ApiError(0, null, noAnswer(method, timedOut));
  }
  if (response.status === 401 && retry && !path.startsWith('/v1/auth/web/') && (await refresh())) return request<T>(method, path, body, extra, false);
  if (!response.ok) {
    const json = response.headers.get('content-type')?.includes('json');
    const problem = json ? ((await response.json().catch(() => null)) as Problem | null) : null;
    logFailure(method, path, response.status, problem?.requestId);
    throw new ApiError(response.status, problem);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const api = {
  // A header can name another company the user may open, for pickers that span companies.
  get: <T>(path: string, headers?: Record<string, string>) => request<T>('GET', path, undefined, headers),
  post: <T>(path: string, body?: unknown, headers?: Record<string, string>) => request<T>('POST', path, body, headers),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: (path: string) => request<void>('DELETE', path),
};

// Builds a query string from filters, leaving out blanks so the API applies its defaults.
export function searchParams(filters: Record<string, string | number | readonly string[] | undefined | null>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    const text = Array.isArray(value) ? value.join(',') : value;
    if (text !== undefined && text !== null && text !== '') params.set(key, String(text));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

async function authorizedGet(path: string) {
  let response = await fetch(`/api${path}`, { headers: headers(), cache: 'no-store' });
  if (response.status === 401 && (await refresh())) response = await fetch(`/api${path}`, { headers: headers(), cache: 'no-store' });
  if (!response.ok) throw new ApiError(response.status, response.headers.get('content-type')?.includes('json') ? ((await response.json()) as Problem) : null);
  return response;
}

// Reads an authenticated page of text, such as a printable document.
export const fetchText = async (path: string) => (await authorizedGet(path)).text();

// Saves an authenticated file response (CSV exports) under the name the API gives it.
export async function download(path: string) {
  const response = await authorizedGet(path);
  const name = /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? 'export.csv';
  const url = URL.createObjectURL(await response.blob());
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  URL.revokeObjectURL(url);
}

// Sends a file straight to storage through a presigned URL from the API.
export async function uploadFile(url: string, file: File) {
  const response = await fetch(url, { method: 'PUT', headers: { 'content-type': file.type }, body: file });
  if (!response.ok) throw new ApiError(response.status, null);
}
