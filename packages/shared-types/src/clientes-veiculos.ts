import { z } from 'zod';
import { idSchema, isoDateSchema, nullableString } from './ids.js';
import { lgpdConsentSchema } from './users.js';

/**
 * Cliente da oficina (dono do veículo).
 *
 * Importante: clientes têm flag de consentimento LGPD registrada.
 * Veículo tem histórico mesmo após transferência de propriedade
 * (seção 6.5.4 da especificação).
 */
export const clienteSchema = z.object({
  id: idSchema,
  oficinaId: idSchema,
  fullName: z.string().min(2),
  /** CPF ou CNPJ — armazenado em texto simples por enquanto; track be-supabase-bff deve aplicar hash/máscara. */
  document: nullableString,
  email: z.string().email().nullable().optional(),
  phone: z.string().min(8).nullable().optional(),
  whatsapp: z.string().min(8).nullable().optional(),
  address: nullableString,
  notes: nullableString,
  /** Consentimento LGPD por cliente (seção 6.5.3). */
  lgpdConsent: lgpdConsentSchema.nullable().optional(),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});
export type Cliente = z.infer<typeof clienteSchema>;

/** Veículo vinculado a um cliente. */
export const veiculoSchema = z.object({
  id: idSchema,
  oficinaId: idSchema,
  clienteId: idSchema,
  /** Placa no formato Mercosul (LLLNLNN) ou antiga (LLLNNNN). */
  plate: z
    .string()
    .transform((s) => s.toUpperCase())
    .pipe(z.string().regex(/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/, 'Placa inválida')),
  brand: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(1900).max(2100),
  color: nullableString,
  /** Chassi (VIN) — 17 caracteres alfanuméricos. */
  vin: z
    .string()
    .regex(/^[A-HJ-NPR-Z0-9]{17}$/, 'VIN inválido')
    .nullable()
    .optional(),
  /** Quilometragem atual (snapshot mais recente). */
  mileageKm: z.number().int().min(0).nullable().optional(),
  notes: nullableString,
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});
export type Veiculo = z.infer<typeof veiculoSchema>;
