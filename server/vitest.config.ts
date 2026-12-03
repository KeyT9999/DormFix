import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['./tests/global-setup.ts'],
    fileParallelism: false,
    env: {
      DATABASE_URL: 'file:./test.db',
      AUTH_SECRET: 'test-only-auth-secret-minimum-32-characters',
      NODE_ENV: 'test',
    },
  },
});
