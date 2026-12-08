import type { COMPANY_HEADER as CONTRACT_COMPANY_HEADER } from '@cz/contracts';

// Spelled out here because a value import from @cz/contracts pulls zod and every schema into each route, the login page too.
// The type check keeps it in step with the contract.
export const COMPANY_HEADER: typeof CONTRACT_COMPANY_HEADER = 'x-cz-company';

export const COMPANY_COOKIE = 'cz_company';

// The company the office works in is remembered per browser, like the theme, and named on every API call.
export function readCompany() {
  if (typeof document === 'undefined') return null;
  return new RegExp(`(?:^|; )${COMPANY_COOKIE}=([^;]+)`).exec(document.cookie)?.[1] ?? null;
}

export function rememberCompany(id: string) {
  if (typeof document === 'undefined') return;
  document.cookie = `${COMPANY_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
}

let current: string | null = null;

// Called by the portal shell as it renders, so a screen's first request already names the company it shows.
export function workIn(id: string) {
  if (current === id) return;
  current = id;
  rememberCompany(id);
}

export function companyHeaders(): Record<string, string> {
  const id = current ?? readCompany();
  return id ? { [COMPANY_HEADER]: id } : {};
}
