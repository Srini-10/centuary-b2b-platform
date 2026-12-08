import { randomUUID } from 'node:crypto';
import type { AppSession, CompanySummary, SessionUser } from '@cz/contracts';
import { APP_ROLE_LABELS, CAPABILITIES, ROLES, type UserKind } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { and, asc, count, eq, gt, isNull, max, ne, sql } from 'drizzle-orm';
import { ACCESS_TTL_SECONDS, type AuthUser, REFRESH_TTL_SECONDS, TokensService } from '../../common/auth/tokens.service.js';
import { AppError } from '../../common/errors/app-error.js';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { agentCompanies, agents, companies, customerCompanies, customers, loginEvents, refreshTokens, staffProfiles, users } from '../../database/schema/index.js';

export interface ClientMeta {
  ip: string;
  device: string;
}

const BACKOFF_WINDOW_MS = 15 * 60 * 1000;
const FREE_ATTEMPTS = 4;
const REUSE_GRACE_MS = 30 * 1000;

// Four misses are free; after that each miss doubles the wait (1, 2, 4, 8 minutes), capped at the window.
const backoffMs = (failures: number) => (failures <= FREE_ATTEMPTS ? 0 : Math.min(BACKOFF_WINDOW_MS, 60_000 * 2 ** (failures - FREE_ATTEMPTS - 1)));

interface LoadedSession {
  user: SessionUser;
  partyId: string | null;
}

const invalidSession = () => new AppError('unauthorized', 401, 'Your session has expired. Sign in again.');

@Injectable()
export class AuthService {
  private readonly timingGuard = hash('centuary-timing-guard');

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly tokens: TokensService,
  ) {}

  async login(kind: UserKind, loginId: string, password: string, meta: ClientMeta): Promise<AppSession> {
    const sameLogin = and(sql`lower(${loginEvents.loginId}) = lower(${loginId})`, eq(loginEvents.ip, meta.ip));
    const [lastOk] = await this.db.select({ at: max(loginEvents.at) }).from(loginEvents).where(and(sameLogin, eq(loginEvents.ok, true)));
    const since = new Date(Math.max(Date.now() - BACKOFF_WINDOW_MS, lastOk?.at?.getTime() ?? 0));
    const [recent] = await this.db
      .select({ failures: count(), last: max(loginEvents.at) })
      .from(loginEvents)
      .where(and(sameLogin, eq(loginEvents.ok, false), gt(loginEvents.at, since)));
    const failures = recent?.failures ?? 0;
    const waitMs = (recent?.last?.getTime() ?? 0) + backoffMs(failures) - Date.now();
    if (waitMs > 0) {
      const minutes = Math.ceil(waitMs / 60_000);
      throw new AppError('rate_limited', 429, `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`);
    }

    const [user] = await this.db
      .select()
      .from(users)
      .where(and(sql`lower(${users.loginId}) = lower(${loginId})`, eq(users.kind, kind)))
      .limit(1);
    // Unknown IDs still pay for a hash check so response time doesn't reveal which IDs exist.
    const passwordOk = await verify(user?.passwordHash ?? (await this.timingGuard), password);
    if (!user || !passwordOk) {
      const attempts = failures + 1;
      await this.recordLogin(loginId, meta, false, user?.id ?? null, attempts >= 3 ? `Failed sign-in — ${attempts} attempts` : null);
      throw new AppError('invalid_credentials', 401, 'Login ID or password is incorrect.');
    }
    if (user.status !== 'active') {
      await this.recordLogin(loginId, meta, false, user.id, 'Account inactive');
      throw new AppError('account_inactive', 403, 'This account is inactive. Contact the Centuary office.');
    }

    const session = await this.loadSession(user.id);
    await this.db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
    await this.recordLogin(loginId, meta, true, user.id, null, session.user);
    return this.issue(session, meta.device, randomUUID());
  }

  async refresh(token: string, device: string): Promise<AppSession> {
    const [row] = await this.db.select().from(refreshTokens).where(eq(refreshTokens.tokenHash, this.tokens.hash(token))).limit(1);
    if (!row || row.expiresAt.getTime() < Date.now()) throw invalidSession();
    const [claimed] = await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.id, row.id), isNull(refreshTokens.revokedAt)))
      .returning({ id: refreshTokens.id });
    if (!claimed) {
      // A replay outside the multi-tab grace window means the token leaked; end that whole session.
      if (row.revokedAt && Date.now() - row.revokedAt.getTime() > REUSE_GRACE_MS) await this.revokeFamily(row.familyId);
      throw invalidSession();
    }
    const [user] = await this.db.select({ status: users.status }).from(users).where(eq(users.id, row.userId)).limit(1);
    if (user?.status !== 'active') {
      await this.revokeFamily(row.familyId);
      throw new AppError('account_inactive', 403, 'This account is inactive. Contact the Centuary office.');
    }
    return this.issue(await this.loadSession(row.userId), device || row.device || '', row.familyId);
  }

  async logout(token: string) {
    const [row] = await this.db
      .select({ familyId: refreshTokens.familyId })
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, this.tokens.hash(token)))
      .limit(1);
    if (row) await this.revokeFamily(row.familyId);
  }

  async changePassword(user: AuthUser, currentPassword: string, newPassword: string) {
    const [row] = await this.db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id)).limit(1);
    if (!row || !(await verify(row.passwordHash, currentPassword)))
      throw new AppError('validation_failed', 400, 'Current password is incorrect.', [
        { path: 'currentPassword', message: 'Current password is incorrect' },
      ]);
    if (currentPassword === newPassword)
      throw new AppError('validation_failed', 400, 'Choose a new password.', [
        { path: 'newPassword', message: 'Choose a password different from the current one' },
      ]);
    await this.db.update(users).set({ passwordHash: await hash(newPassword), mustChangePassword: false }).where(eq(users.id, user.id));
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.userId, user.id), ne(refreshTokens.familyId, user.sessionId), isNull(refreshTokens.revokedAt)));
  }

  async sessionUser(userId: string): Promise<SessionUser> {
    return (await this.loadSession(userId)).user;
  }

  private async loadSession(userId: string): Promise<LoadedSession> {
    const [row] = await this.db
      .select({
        id: users.id,
        kind: users.kind,
        loginId: users.loginId,
        mustChangePassword: users.mustChangePassword,
        staffName: staffProfiles.name,
        staffRole: staffProfiles.role,
        agentId: agents.id,
        agentName: agents.name,
        customerId: customers.id,
        business: customers.business,
      })
      .from(users)
      .leftJoin(staffProfiles, eq(staffProfiles.userId, users.id))
      .leftJoin(agents, eq(agents.userId, users.id))
      .leftJoin(customers, eq(customers.userId, users.id))
      .where(eq(users.id, userId))
      .limit(1);
    if (!row) throw invalidSession();
    if (row.kind === 'staff' && row.staffRole) {
      const role = ROLES[row.staffRole];
      const base = { id: row.id, kind: row.kind, loginId: row.loginId, mustChangePassword: row.mustChangePassword, ...(await this.companiesFor('staff', null)) };
      const user = { ...base, role: role.key, roleLabel: role.label, name: row.staffName ?? '', nav: [...role.nav], can: CAPABILITIES.filter((c) => role.can[c]) };
      return { user, partyId: null };
    }
    const appRole = row.kind === 'agent' ? 'agent' : 'customer';
    const name = appRole === 'agent' ? row.agentName : row.business;
    const partyId = (appRole === 'agent' ? row.agentId : row.customerId) ?? null;
    const base = { id: row.id, kind: row.kind, loginId: row.loginId, mustChangePassword: row.mustChangePassword, ...(await this.companiesFor(appRole, partyId)) };
    return { user: { ...base, role: appRole, roleLabel: APP_ROLE_LABELS[appRole], name: name ?? '', nav: [], can: [] }, partyId };
  }

  private async queryUserCompanies(kind: UserKind, partyId: string | null) {
    const fields = { id: companies.id, name: companies.tallyName, isDefault: companies.isDefault };
    const order = [asc(companies.sort), asc(companies.createdAt)];
    if (kind === 'staff') {
      return this.db.select(fields).from(companies).where(eq(companies.enabled, true)).orderBy(...order);
    }
    if (kind === 'agent') {
      return this.db
        .select(fields)
        .from(companies)
        .innerJoin(agentCompanies, eq(agentCompanies.companyId, companies.id))
        .where(and(eq(agentCompanies.agentId, partyId ?? ''), eq(companies.enabled, true)))
        .orderBy(...order);
    }
    return this.db
      .select(fields)
      .from(companies)
      .innerJoin(customerCompanies, eq(customerCompanies.companyId, companies.id))
      .where(and(eq(customerCompanies.customerId, partyId ?? ''), isNull(customerCompanies.removedAt), eq(companies.enabled, true)))
      .orderBy(...order);
  }

  // The companies a user may work in, for the switcher: every enabled one for staff, the assigned ones for app users.
  private async companiesFor(kind: UserKind, partyId: string | null): Promise<{ companies: CompanySummary[]; defaultCompanyId: string | null }> {
    const rows = await this.queryUserCompanies(kind, partyId);
    return { companies: rows.map(({ id, name }) => ({ id, name })), defaultCompanyId: (rows.find((row) => row.isDefault) ?? rows[0])?.id ?? null };
  }

  private async issue({ user, partyId }: LoadedSession, device: string, familyId: string): Promise<AppSession> {
    const refresh = this.tokens.newRefreshToken();
    await this.db.insert(refreshTokens).values({
      userId: user.id,
      familyId,
      tokenHash: refresh.hash,
      device,
      expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
    });
    const accessToken = await this.tokens.signAccess({
      id: user.id,
      kind: user.kind,
      role: user.role,
      name: user.name,
      sessionId: familyId,
      mustChangePassword: user.mustChangePassword,
      partyId,
    });
    return { user, accessToken, refreshToken: refresh.token, expiresIn: ACCESS_TTL_SECONDS };
  }

  private async revokeFamily(familyId: string) {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)));
  }

  private async recordLogin(loginId: string, meta: ClientMeta, ok: boolean, userId: string | null, flag: string | null, session?: SessionUser) {
    await this.db.insert(loginEvents).values({
      loginId,
      userId,
      ok,
      flag,
      ip: meta.ip,
      device: meta.device,
      userName: session?.name ?? null,
      role: session?.roleLabel ?? null,
    });
  }
}
