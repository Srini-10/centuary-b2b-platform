import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { PgTransaction } from 'drizzle-orm/pg-core';
import pg from 'pg';
import * as schema from './schema/index.js';

export type Db = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export type DbOrTx = Db | Tx;

export function createPool(connectionString: string) {
  // Fail fast instead of hanging until the platform kills the request: a pool slot or a new connection is waited for at most
  // 10 s, and a query whose answer never comes back (a socket that died while the instance was frozen) errors after 30 s.
  // All of these are client-side, so nothing extra is sent to the database: Supavisor's transaction mode may not pass
  // startup options such as statement_timeout, which belong on the login role instead.
  const pool = new pg.Pool({ connectionString, max: 10, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 10_000, query_timeout: 30_000, keepAlive: true });
  pool.on('error', (err) => {
    console.error('[pg-pool] Unexpected error on idle client:', err?.message ?? err);
  });
  return pool;
}

export function createDb(pool: pg.Pool): Db {
  return drizzle({ client: pool, schema });
}

type Results<T extends readonly (() => unknown)[]> = { -readonly [K in keyof T]: T[K] extends () => infer R ? Awaited<R> : never };

// Independent reads: on the pool they go out together, each on its own connection; inside a transaction, which holds one
// connection, they run one after another, because pg is retiring queries issued while another is in flight.
export async function reads<T extends readonly (() => unknown)[]>(db: DbOrTx, ...queries: T): Promise<Results<T>> {
  if (!(db instanceof PgTransaction)) return (await Promise.all(queries.map((query) => query()))) as Results<T>;
  return (await queries.reduce<Promise<unknown[]>>(
    (chain, query) => chain.then(async (acc) => [...acc, await query()]),
    Promise.resolve([]),
  )) as Results<T>;
}
