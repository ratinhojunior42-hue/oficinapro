import { z } from 'zod';

export const LancamentoCreateSchema = z.object({
  tipo: z.enum(['entrada', 'saida']),
  categoria: z.string().min(1).max(80),
  descricao: z.string().max(500).nullable().optional(),
  valor: z.coerce.number().positive('Valor deve ser positivo'),
  data: z.coerce.date().optional(),
  os_id: z.string().uuid().nullable().optional(),
});
export type LancamentoCreateInput = z.infer<typeof LancamentoCreateSchema>;

export const LancamentoIdParam = z.object({ id: z.string().uuid() });
export const LancamentoListQuery = z.object({
  tipo: z.enum(['entrada', 'saida']).optional(),
  os_id: z.string().uuid().optional(),
  data_inicio: z.coerce.date().optional(),
  data_fim: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type LancamentoListQueryInput = z.infer<typeof LancamentoListQuery>;
