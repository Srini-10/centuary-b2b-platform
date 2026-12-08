import { randomBytes } from 'node:crypto';
import { hash } from '@node-rs/argon2';
import { loadEnv } from '../config/env.js';
import { createDb, createPool } from '../database/client.js';
import { staffProfiles, users } from '../database/schema/index.js';

const [email, ...nameParts] = process.argv.slice(2);
const name = nameParts.join(' ').trim();
if (!email || !name) {
  console.error('Usage: pnpm --filter @cz/api admin:create <email> <full name>');
  process.exit(1);
}

const loginId = email.toLowerCase();
const password = `Cz@${randomBytes(6).toString('base64url')}`;
const pool = createPool(loadEnv().DATABASE_URL);
const db = createDb(pool);
await db.transaction(async (tx) => {
  const [user] = await tx
    .insert(users)
    .values({ kind: 'staff', loginId, email: loginId, passwordHash: await hash(password), mustChangePassword: true })
    .returning({ id: users.id });
  await tx.insert(staffProfiles).values({ userId: user!.id, name, role: 'admin' });
});
await pool.end();
console.log(`Admin ${loginId} created. Temporary password: ${password} — it must be changed at first sign-in.`);
