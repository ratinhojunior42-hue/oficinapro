import { z } from 'zod';
import { idSchema, isoDateSchema, nullableString } from './ids.js';

/**
 * Papéis disponíveis na oficina.
 *
 * - `admin`: acesso completo (financeiro, configurações, relatórios, usuários).
 * - `operacional`: mecânico/atendente — restrito ao operacional do dia a dia.
 *
 * Definido conforme seção 6.5.10 da especificação.
 */
export const roleSchema = z.enum(['admin', 'operacional']);
export type Role = z.infer<typeof roleSchema>;

/** Flags de consentimento LGPD — armazenadas no cadastro do usuário. */
export const lgpdConsentSchema = z.object({
  marketing: z.boolean().default(false),
  dataSharing: z.boolean().default(false),
  /** ISO date em que o consentimento foi concedido/negado. */
  consentedAt: isoDateSchema,
});
export type LgpdConsent = z.infer<typeof lgpdConsentSchema>;

/** Schema do usuário da oficina (membro do time, NÃO cliente). */
export const userSchema = z.object({
  id: idSchema,
  oficinaId: idSchema,
  email: z.string().email(),
  fullName: z.string().min(2),
  role: roleSchema,
  phone: nullableString,
  avatarUrl: nullableString,
  isActive: z.boolean().default(true),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});
export type User = z.infer<typeof userSchema>;

/** Schema da oficina (multi-tenant). */
export const oficinaSchema = z.object({
  id: idSchema,
  /** Slug único (usado em subdomínios futuros, ex.: acme.oficinapro.app). */
  slug: z
    .string()
    .min(3)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Use letras minúsculas, números e hífens.'),
  legalName: z.string().min(2),
  tradeName: z.string().min(2),
  cnpj: z
    .string()
    .regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/, 'CNPJ inválido')
    .nullable()
    .optional(),
  phone: nullableString,
  address: nullableString,
  /** Configurações chave/valor da oficina. */
  settings: z.record(z.unknown()).default({}),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});
export type Oficina = z.infer<typeof oficinaSchema>;
