/**
 * Setup global para Vitest.
 * Carrega .env.test (ou usa defaults) e configura env vars mínimas.
 */
import 'dotenv/config';
import { beforeAll, afterAll } from 'vitest';

beforeAll(() => {
  process.env.NODE_ENV = 'test';
  process.env.SUPABASE_URL = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
  process.env.SUPABASE_SERVICE_ROLE_KEY =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.test.test.test.test';
  process.env.SUPABASE_JWT_SECRET = process.env.SUPABASE_JWT_SECRET ?? 'test-secret-with-at-least-32-characters-long';
  process.env.USE_SERVICE_ROLE = 'true';
});

afterAll(() => {
  // No global teardown
});
