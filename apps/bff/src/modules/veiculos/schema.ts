import { z } from 'zod';

export const VeiculoCreateSchema = z.object({
  cliente_id_atual: z.string().uuid('cliente_id_atual deve ser UUID'),
  placa: z.string().min(7, 'Placa inválida').max(15),
  marca: z.string().max(80).nullable().optional(),
  modelo: z.string().max(80).nullable().optional(),
  ano: z.coerce.number().int().min(1900).max(2100).nullable().optional(),
  cor: z.string().max(40).nullable().optional(),
  chassi: z.string().max(30).nullable().optional(),
  observacoes: z.string().max(2000).nullable().optional(),
});
export type VeiculoCreateInput = z.infer<typeof VeiculoCreateSchema>;

export const VeiculoUpdateSchema = VeiculoCreateSchema.partial();
export type VeiculoUpdateInput = z.infer<typeof VeiculoUpdateSchema>;

export const VeiculoIdParam = z.object({ id: z.string().uuid() });

export const VeiculoListQuery = z.object({
  q: z.string().optional(),
  cliente_id: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type VeiculoListQueryInput = z.infer<typeof VeiculoListQuery>;
