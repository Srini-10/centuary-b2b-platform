import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import type pg from 'pg';
import { loadEnv } from '../config/env.js';
import { createDb, createPool } from './client.js';

export const PG_POOL = Symbol('PG_POOL');
export const DB = Symbol('DB');

@Global()
@Module({
  providers: [
    { provide: PG_POOL, useFactory: () => createPool(loadEnv().DATABASE_URL) },
    { provide: DB, useFactory: (pool: pg.Pool) => createDb(pool), inject: [PG_POOL] },
  ],
  exports: [DB],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async onApplicationShutdown() {
    await this.pool.end();
  }
}
