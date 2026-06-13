/**
 * Cliente Supabase direto (browser) para o OficinaPRO.
 * Substitui o BFF para operações CRUD — funciona sem deploy de back-end.
 *
 * O BFF ainda é necessário para:
 *  - Agente de Orçamentos (Claude API precisa de servidor)
 *  - Agentes MecânicoOS (server-side, fila de aprovações)
 *  - OpenAPI / Swagger
 *
 * Quando o BFF estiver deployado, setar VITE_BFF_URL e api-client.ts assume.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = (import.meta as { env?: Record<string, string> }).env?.VITE_SUPABASE_URL ?? '';
const ANON_KEY = (import.meta as { env?: Record<string, string> }).env?.VITE_SUPABASE_ANON_KEY ?? '';

let _client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!_client) {
    if (!SUPABASE_URL || !ANON_KEY) {
      throw new Error('Supabase não configurado — defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY');
    }
    _client = createClient(SUPABASE_URL, ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  }
  return _client;
}

export const supabaseConfig = {
  url: SUPABASE_URL,
  hasKey: Boolean(ANON_KEY),
};
