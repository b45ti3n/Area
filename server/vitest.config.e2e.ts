import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Migrates the database named by TEST_DATABASE_URL (see the root .env.example).
    globalSetup: ['./apps/api/test/global-setup.ts'],
    setupFiles: ['./apps/api/test/setup-file.ts'],
    // The files share one database, which each test empties.
    fileParallelism: false,
  },
});
