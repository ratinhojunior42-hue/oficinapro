/**
 * Carregamento e validação de variáveis de ambiente.
 * Centraliza a leitura via Zod e dispara erro descritivo cedo se algo faltar.
 */
import 'dotenv/config';
import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  BFF_HOST: z.string().default('0.0.0.0'),
  BFF_PORT: z.coerce.number().int().positive().default(3001),
  BFF_LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  SUPABASE_ANON_KEY: z.string().min(20).optional(),
  SUPABASE_JWT_SECRET: z.string().min(16),
  SUPABASE_DB_URL: z.string().optional(),

  USE_SERVICE_ROLE: z
    .union([z.string(), z.boolean()])
    .transform((v) => v === true || v === 'true' || v === '1')
    .default(true),

  CORS_ORIGIN: z.string().default('*'),

  // Anthropic (MecânicoOS)
  ANTHROPIC_API_KEY: z.string().optional(),

  // Evolution API (WhatsApp)
  EVOLUTION_API_URL: z.string().url().optional(),
  EVOLUTION_API_KEY: z.string().optional(),
  EVOLUTION_INSTANCE: z.string().optional(),
});

export type AppEnv = z.infer<typeof EnvSchema>;

let cached: AppEnv | undefined;

export function loadEnv(): AppEnv {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    // eslint-disable-next-line no-console
    console.error('❌ Variáveis de ambiente inválidas:', parsed.error.flatten().fieldErrors);
    throw new Error('Configuração de ambiente inválida — verifique o .env');
  }
  cached = parsed.data;
  return cached;
}

export const env: AppEnv = loadEnv();
