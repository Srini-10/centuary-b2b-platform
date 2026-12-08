import { createHash, randomBytes } from 'node:crypto';
import { type Role, TOKEN_AUDIENCE, TOKEN_ISSUER } from '@cz/contracts';
import { APP_ROLE_LABELS, ROLES, type StaffRole, type UserKind } from '@cz/domain';
import { Injectable } from '@nestjs/common';
import { eq, inArray, type SQL, sql } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';
import { importJWK, jwtVerify, SignJWT } from 'jose';
import { loadEnv } from '../../config/env.js';
import { AppError } from '../errors/app-error.js';

export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;

export interface AuthUser {
  id: string;
  kind: UserKind;
  role: Role;
  name: string;
  sessionId: string;
  mustChangePassword: boolean;
  // The agent or customer record behind an app user, so scoped queries need no lookup.
  partyId: string | null;
  // The company this request works in (from the x-cz-company header) and every company the user may work in.
  companyId: string | null;
  companyIds: string[];
}

// What the token carries; the companies are resolved per request, never signed into it.
export type TokenUser = Omit<AuthUser, 'companyId' | 'companyIds'>;

export const roleLabel = (user: Pick<AuthUser, 'kind' | 'role'>) =>
  user.kind === 'staff' ? ROLES[user.role as StaffRole].label : APP_ROLE_LABELS[user.role as 'agent' | 'customer'];

// The agent or customer an app user acts for; every scoped query filters on it.
export const partyOf = (user: AuthUser) => {
  if (!user.partyId) throw new AppError('forbidden', 403, 'Sign in again to continue.');
  return user.partyId;
};

// The one company a staff or agent request works in; a request that named none is refused rather than served a default.
export const companyOf = (user: AuthUser) => {
  if (!user.companyId) throw new AppError('validation_failed', 400, 'Choose a company to continue.');
  return user.companyId;
};

// The companies a read may span: a customer's every assigned company, otherwise the one the request works in.
export const companiesOf = (user: AuthUser) => (user.kind === 'customer' ? user.companyIds : [companyOf(user)]);

export const readScope = (user: AuthUser, column: PgColumn): SQL => {
  const ids = companiesOf(user);
  if (user.kind !== 'customer') return eq(column, ids[0]!);
  return ids.length ? inArray(column, ids) : sql`false`;
};

@Injectable()
export class TokensService {
  private readonly env = loadEnv();
  private readonly keys = Promise.all([
    importJWK(JSON.parse(this.env.JWT_PRIVATE_JWK), 'EdDSA'),
    importJWK(JSON.parse(this.env.JWT_PUBLIC_JWK), 'EdDSA'),
  ]);

  // https admin origins get __Host- cookies (Secure, host-only); plain-http local dev uses unprefixed names.
  readonly secureCookies = this.env.ADMIN_ORIGIN.startsWith('https://');
  readonly cookies = this.secureCookies
    ? { access: '__Host-cz_at', refresh: '__Host-cz_rt' }
    : { access: 'cz_at', refresh: 'cz_rt' };

  async signAccess(user: TokenUser): Promise<string> {
    const [privateKey] = await this.keys;
    return new SignJWT({ kind: user.kind, role: user.role, name: user.name, sid: user.sessionId, mcp: user.mustChangePassword, pid: user.partyId })
      .setProtectedHeader({ alg: 'EdDSA' })
      .setSubject(user.id)
      .setIssuer(TOKEN_ISSUER)
      .setAudience(TOKEN_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
      .sign(privateKey);
  }

  async verifyAccess(token: string): Promise<TokenUser> {
    const [, publicKey] = await this.keys;
    const { payload } = await jwtVerify(token, publicKey, { issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE, algorithms: ['EdDSA'] });
    if (payload.kind === 'connector') {
      throw new AppError('unauthorized', 401, 'Connector token cannot be used as user session.');
    }
    return {
      id: String(payload.sub),
      kind: payload.kind as UserKind,
      role: payload.role as Role,
      name: String(payload.name),
      sessionId: String(payload.sid),
      mustChangePassword: payload.mcp === true,
      partyId: typeof payload.pid === 'string' ? payload.pid : null,
    };
  }

  async signConnectorToken(connectorId: string, companyId: string, tokenId?: string): Promise<string> {
    const [privateKey] = await this.keys;
    const jwt = new SignJWT({ kind: 'connector', connectorId, companyId })
      .setProtectedHeader({ alg: 'EdDSA' })
      .setSubject(connectorId)
      .setIssuer(TOKEN_ISSUER)
      .setAudience('cpm:connector')
      .setIssuedAt()
      .setExpirationTime('30d');
    if (tokenId) {
      jwt.setJti(tokenId);
    }
    return jwt.sign(privateKey);
  }

  async verifyConnectorToken(token: string): Promise<{ connectorId: string; companyId: string; jti?: string }> {
    const [, publicKey] = await this.keys;
    const { payload } = await jwtVerify(token, publicKey, { issuer: TOKEN_ISSUER, audience: 'cpm:connector', algorithms: ['EdDSA'] });
    if (payload.kind !== 'connector') {
      throw new AppError('unauthorized', 401, 'Invalid connector token.');
    }
    const rawId = payload.connectorId ?? payload.sub;
    const rawCompanyId = payload.companyId;
    return {
      connectorId: typeof rawId === 'string' ? rawId : '',
      companyId: typeof rawCompanyId === 'string' ? rawCompanyId : '',
      jti: payload.jti ? String(payload.jti) : undefined,
    };
  }

  newRefreshToken() {
    const token = randomBytes(32).toString('base64url');
    return { token, hash: this.hash(token) };
  }

  hash(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }
}
