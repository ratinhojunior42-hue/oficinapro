import { z } from 'zod';

const ClienteBaseSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').max(200),
  cpf_cnpj: z.string().max(20).nullable().optional(),
  telefone: z.string().max(20).nullable().optional(),
  whatsapp: z.string().max(20).nullable().optional(),
  email: z.string().email('E-mail inválido').nullable().optional().or(z.literal('')),
  endereco: z.string().max(300).nullable().optional(),
  lgpd_consentimento: z.boolean().default(false),
  lgpd_consentimento_data: z.coerce.date().nullable().optional(),
  observacoes: z.string().max(2000).nullable().optional(),
});

export const ClienteCreateSchema = ClienteBaseSchema.refine(
  (d) => !!d.cpf_cnpj || !!d.telefone || !!d.email,
  { message: 'Informe pelo menos um: CPF/CNPJ, telefone ou e-mail' },
);
export type ClienteCreateInput = z.infer<typeof ClienteCreateSchema>;

export const ClienteUpdateSchema = ClienteBaseSchema.partial();
export type ClienteUpdateInput = z.infer<typeof ClienteUpdateSchema>;

export const ClienteIdParam = z.object({ id: z.string().uuid('ID inválido') });

export const ClienteListQuery = z.object({
  q: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type ClienteListQueryInput = z.infer<typeof ClienteListQuery>;

export const ClienteSchema = z.object({
  id: z.string().uuid(),
  oficina_id: z.string().uuid(),
  nome: z.string(),
  cpf_cnpj: z.string().nullable(),
  telefone: z.string().nullable(),
  whatsapp: z.string().nullable(),
  email: z.string().nullable(),
  endereco: z.string().nullable(),
  lgpd_consentimento: z.boolean(),
  lgpd_consentimento_data: z.coerce.date().nullable(),
  observacoes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});
