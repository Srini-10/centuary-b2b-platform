import { existsSync } from 'node:fs';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4100),
  LOG_LEVEL: z.enum(['silent', 'fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  DATABASE_URL: z.string().min(1),
  JWT_PRIVATE_JWK: z.string().min(1),
  JWT_PUBLIC_JWK: z.string().min(1),
  ADMIN_ORIGIN: z.url(),
  SUPABASE_URL: z.url(),
  STORAGE_ACCESS_KEY_ID: z.string().min(1),
  STORAGE_SECRET_ACCESS_KEY: z.string().min(1),
  STORAGE_REGION: z.string().min(1).default('local'),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

// Read lazily so the DB-less OpenAPI export can import modules without secrets.
export function loadEnv(): Env {
  if (!cached) {
    if (existsSync('.env')) process.loadEnvFile('.env');
    cached = schema.parse(process.env);
  }
  return cached;
}
