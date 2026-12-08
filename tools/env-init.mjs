// Writes the local env files: apps/api/.env from apps/api/.env.example with a fresh Ed25519 signing key pair, and
// apps/admin/.env.local with the local API URL and the matching public key. Existing files are left alone unless
// --force is passed, so a second run never replaces keys that issued tokens are signed with.
import { generateKeyPairSync } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const apiEnv = join(root, 'apps/api/.env');
const adminEnv = join(root, 'apps/admin/.env.local');
const force = process.argv.includes('--force');

if (!force && (existsSync(apiEnv) || existsSync(adminEnv))) {
  console.log('apps/api/.env or apps/admin/.env.local already exists; nothing written (pass --force to replace both).');
  process.exit(0);
}

const keys = generateKeyPairSync('ed25519');
const jwk = (key) => JSON.stringify({ ...key.export({ format: 'jwk' }), alg: 'EdDSA' });
const publicLine = `JWT_PUBLIC_JWK=${jwk(keys.publicKey)}`;
const example = readFileSync(join(root, 'apps/api/.env.example'), 'utf8')
  .split('\n')
  .filter((line) => !line.includes('JWK'))
  .join('\n')
  .trimEnd();

writeFileSync(apiEnv, `${example}\nJWT_PRIVATE_JWK=${jwk(keys.privateKey)}\n${publicLine}\n`);
writeFileSync(adminEnv, `API_URL=http://localhost:4100\n${publicLine}\n`);
console.log('wrote apps/api/.env and apps/admin/.env.local with a new signing key pair');
