import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema/index.ts',
  out: '../../supabase/migrations',
  schemaFilter: ['app'],
  entities: { roles: { provider: 'supabase' } },
  migrations: { prefix: 'supabase' },
});
