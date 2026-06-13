/**
 * Cliente Supabase Admin (service-role) usado para:
 *   - Autenticação (login, refresh, logout) — proxy
 *   - Operações administrativas que precisam bypass de RLS (não usado nos
 *     services, que usam Kysely direto)
 *
 * NUNCA exponha este cliente ao front-end.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

let _admin: SupabaseClient | null = null;
let _anon: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient {
  if (!_admin) {
    _admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return _admin;
}

export function supabaseAnon(): SupabaseClient | null {
  if (!env.SUPABASE_ANON_KEY) return null;
  if (!_anon) {
    _anon = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return _anon;
}
