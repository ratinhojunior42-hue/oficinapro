import { z } from 'zod';

export const PecaCreateSchema = z.object({
  codigo: z.string().min(1).max(40),
  descricao: z.string().min(2).max(200),
  quantidade: z.coerce.number().int().min(0).default(0),
  estoque_minimo: z.coerce.number().int().min(0).default(0),
  custo: z.coerce.number().nonnegative('Custo deve ser >= 0'),
  preco_venda: z.coerce.number().nonnegative('Preço de venda deve ser >= 0'),
});
export type PecaCreateInput = z.infer<typeof PecaCreateSchema>;

export const PecaUpdateSchema = PecaCreateSchema.partial();
export type PecaUpdateInput = z.infer<typeof PecaUpdateSchema>;

export const PecaIdParam = z.object({ id: z.string().uuid() });
export const PecaListQuery = z.object({
  q: z.string().optional(),
  estoque_baixo: z.coerce.boolean().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type PecaListQueryInput = z.infer<typeof PecaListQuery>;
