/**
 * Cliente Kysely — conexão direta com Postgres.
 *
 * O BFF usa a service_role_key do Supabase, que por convenção bypassa RLS
 * via PostgREST/GoTrue. Como aqui conectamos direto no Postgres via
 * Kysely (não via PostgREST), o BFF é responsável por IMPOR o usuário
 * autenticado e propagar o contexto multi-tenant nas queries.
 *
 * Para manter a equivalência com RLS, cada request carrega `auth.uid()`
 * e `oficina_id` derivados do JWT; os services usam `oficina_id` para
 * filtrar todas as queries (defense in depth).
 */
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import type { Database } from './types.js';

const { Pool } = pg;

function getDatabaseUrl(): string {
  // 1. Prioridade: SUPABASE_DB_URL (formato correto do Supabase Cloud)
  if (env.SUPABASE_DB_URL && !env.SUPABASE_DB_URL.includes('[YOUR-PASSWORD]')) {
    return env.SUPABASE_DB_URL;
  }
  // 2. DATABASE_URL genérico
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  // 3. Fallback: derivar de SUPABASE_URL (Supabase local)
  try {
    const u = new URL(env.SUPABASE_URL);
    const port = u.port === '54321' ? '54322' : u.port;
    return `postgres://postgres:postgres@${u.hostname}:${port}/postgres`;
  } catch {
    return 'postgres://postgres:postgres@127.0.0.1:54322/postgres';
  }
}

const pool = new Pool({
  connectionString: getDatabaseUrl(),
  max: 10,
  idleTimeoutMillis: 30_000,
});

pool.on('error', (err) => {
  logger.error({ err }, 'Erro inesperado no pool do Postgres');
});

export const db = new Kysely<Database>({
  dialect: new PostgresDialect({ pool }),
});

/** Encerra o pool (usado em testes e shutdown). */
export async function closeDb(): Promise<void> {
  await db.destroy();
}
