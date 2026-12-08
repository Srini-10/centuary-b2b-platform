import { type Role, TOKEN_AUDIENCE, TOKEN_ISSUER } from '@cz/contracts';
import type { StaffRole } from '@cz/domain';
import { importJWK, jwtVerify } from 'jose';

export interface Session {
  id: string;
  role: StaffRole;
  name: string;
  mustChangePassword: boolean;
}

export const SESSION_HEADER = 'x-cz-session';

export const cookieNames = (secure: boolean) => (secure ? { access: '__Host-cz_at', refresh: '__Host-cz_rt' } : { access: 'cz_at', refresh: 'cz_rt' });

let publicKey: ReturnType<typeof importJWK> | undefined;

// Staff sessions only; agent and customer tokens never open the admin portal.
export async function verifyAccess(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  publicKey ??= importJWK(JSON.parse(process.env.JWT_PUBLIC_JWK ?? '{}'), 'EdDSA');
  try {
    const { payload } = await jwtVerify(token, await publicKey, { issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE, algorithms: ['EdDSA'] });
    if (payload.kind !== 'staff') return null;
    return { id: String(payload.sub), role: payload.role as Role as StaffRole, name: String(payload.name), mustChangePassword: payload.mcp === true };
  } catch {
    return null;
  }
}

export function parseSession(header: string | null): Session | null {
  if (!header) return null;
  try {
    return JSON.parse(decodeURIComponent(header)) as Session;
  } catch {
    return null;
  }
}
