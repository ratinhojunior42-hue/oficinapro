import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts'],
    testTimeout: 20_000,
    // Testes de integração são auto-pulados quando INTEGRATION_DATABASE_URL
    // não está setado (via describe.skip no próprio teste).
    reporters: 'verbose',
    env: {
      NODE_ENV: 'test',
      SUPABASE_URL: 'http://127.0.0.1:54321',
      SUPABASE_SERVICE_ROLE_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.test.test.test.test',
      SUPABASE_JWT_SECRET: 'test-secret-with-at-least-32-characters-long',
      USE_SERVICE_ROLE: 'true',
    },
  },
});
