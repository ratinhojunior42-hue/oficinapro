import { z } from 'zod';

export const OrcamentoItemSchema = z.object({
  descricao: z.string().min(1).max(200),
  quantidade: z.coerce.number().positive().default(1),
  valor_unitario: z.coerce.number().nonnegative(),
});
export type OrcamentoItemInput = z.infer<typeof OrcamentoItemSchema>;

export const OrcamentoCreateSchema = z.object({
  os_id: z.string().uuid(),
  itens: z.array(OrcamentoItemSchema).min(1, 'Orçamento precisa de pelo menos um item'),
});
export type OrcamentoCreateInput = z.infer<typeof OrcamentoCreateSchema>;

export const OrcamentoAprovarSchema = z.object({
  codigo: z.string().min(4).max(10),
  ip: z.string().optional(),
});
export type OrcamentoAprovarInput = z.infer<typeof OrcamentoAprovarSchema>;

export const OrcamentoIdParam = z.object({ id: z.string().uuid() });
