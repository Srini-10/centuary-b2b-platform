import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: [
      'test/access.e2e-spec.ts',
      'test/dashboard-reports.e2e-spec.ts',
      'test/order-flow.e2e-spec.ts',
      'test/present-real-postgres.e2e-spec.ts',
      'test/phase1b-real-services.e2e-spec.ts',
      'test/real-legacy-connector.e2e-spec.ts',
      'test/connector-crash-recovery.e2e-spec.ts',
      'test/connector-secret-leak.e2e-spec.ts',
      'src/**/*.test.ts',
    ],
    env: { LOG_LEVEL: 'silent' },
    setupFiles: ['test/vitest.setup.ts'],
    fileParallelism: false,
    maxWorkers: 1,
    testTimeout: 60000,
  },
});
