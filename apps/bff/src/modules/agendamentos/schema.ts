import { z } from 'zod';

export const AgendamentoCreateSchema = z.object({
  cliente_id: z.string().uuid(),
  veiculo_id: z.string().uuid().nullable().optional(),
  mecanico_id: z.string().uuid().nullable().optional(),
  servico_descricao: z.string().min(2).max(300),
  data_hora: z.coerce.date(),
  duracao_minutos: z.coerce.number().int().positive().default(60),
  status: z.enum(['agendado', 'confirmado', 'em_andamento', 'concluido', 'cancelado']).default('agendado'),
  observacoes: z.string().max(2000).nullable().optional(),
});
export type AgendamentoCreateInput = z.infer<typeof AgendamentoCreateSchema>;

export const AgendamentoUpdateSchema = AgendamentoCreateSchema.partial();
export type AgendamentoUpdateInput = z.infer<typeof AgendamentoUpdateSchema>;

export const AgendamentoIdParam = z.object({ id: z.string().uuid() });
export const AgendamentoListQuery = z.object({
  cliente_id: z.string().uuid().optional(),
  mecanico_id: z.string().uuid().optional(),
  data_inicio: z.coerce.date().optional(),
  data_fim: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type AgendamentoListQueryInput = z.infer<typeof AgendamentoListQuery>;
