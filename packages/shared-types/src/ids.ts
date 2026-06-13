import { z } from 'zod';

/**
 * Helpers de IDs — formato UUID v4.
 * Usado em todas as entidades de domínio para garantir unicidade.
 */
export const idSchema = z.string().uuid();
export type Id = z.infer<typeof idSchema>;

/** ISO 8601 — usado para timestamps em toda a aplicação. */
export const isoDateSchema = z.string().datetime({ offset: true });
export type IsoDate = z.infer<typeof isoDateSchema>;

/** Helper para campos opcionais nullable — comum em retornos do Supabase. */
export const nullableString = z.string().nullable().optional();
