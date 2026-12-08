import { randomInt } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { hash } from '@node-rs/argon2';
import { and, eq, isNull, sql } from 'drizzle-orm';
import type { DbOrTx } from '../../database/client.js';
import { refreshTokens, users } from '../../database/schema/index.js';

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const PREFIX = { agent: 'Agt', customer: 'Cust', staff: 'Cz' } as const;

@Injectable()
export class CredentialsService {
  async nextLoginId(db: DbOrTx, kind: 'agent' | 'customer') {
    const next = kind === 'agent' ? sql`nextval('app.agent_login_seq')` : sql`nextval('app.customer_login_seq')`;
    const { rows } = await db.execute<{ n: string }>(sql`select ${next} as n`);
    return `${kind === 'agent' ? 'AGT' : 'CUST'}-${rows[0]!.n}`;
  }

  // The prototype's "Agt@4821" shape with eight random characters, so a new login can't be guessed before first sign-in.
  async temporaryPassword(kind: keyof typeof PREFIX) {
    let body = '';
    while (!/\d/.test(body)) body = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
    const password = `${PREFIX[kind]}@${body}`;
    return { password, passwordHash: await hash(password) };
  }

  async resetPassword(db: DbOrTx, userId: string, kind: keyof typeof PREFIX) {
    const { password, passwordHash } = await this.temporaryPassword(kind);
    await db.update(users).set({ passwordHash, mustChangePassword: true }).where(eq(users.id, userId));
    await this.revokeSessions(db, userId);
    return password;
  }

  async setActive(db: DbOrTx, userId: string, active: boolean) {
    await db.update(users).set({ status: active ? 'active' : 'inactive' }).where(eq(users.id, userId));
    if (!active) await this.revokeSessions(db, userId);
  }

  revokeSessions(db: DbOrTx, userId: string) {
    return db.update(refreshTokens).set({ revokedAt: new Date() }).where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
  }
}
