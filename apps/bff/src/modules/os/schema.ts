import { z } from 'zod';

export const OsItemInputSchema = z.object({
  tipo: z.enum(['servico', 'peca']),
  peca_id: z.string().uuid().nullable().optional(),
  descricao: z.string().min(1).max(200),
  quantidade: z.coerce.number().positive().default(1),
  valor_unitario: z.coerce.number().nonnegative(),
});
export type OsItemInput = z.infer<typeof OsItemInputSchema>;

export const OsCreateSchema = z.object({
  cliente_id: z.string().uuid(),
  veiculo_id: z.string().uuid(),
  descricao: z.string().max(2000).nullable().optional(),
  itens: z.array(OsItemInputSchema).default([]),
  // Itens marcados como reserva=true são reservados no estoque
  reservar_pecas: z.boolean().default(true),
});
export type OsCreateInput = z.infer<typeof OsCreateSchema>;

export const OsUpdateSchema = z.object({
  descricao: z.string().max(2000).nullable().optional(),
  desconto: z.coerce.number().nonnegative().optional(),
  desconto_observacao: z.string().max(500).nullable().optional(),
  forma_pagamento: z.enum(['dinheiro', 'pix', 'cartao', 'outro']).nullable().optional(),
  // Para atualizar os itens, deve-se passar a lista completa (substitui)
  itens: z.array(OsItemInputSchema).optional(),
});
export type OsUpdateInput = z.infer<typeof OsUpdateSchema>;

export const OsTransitionSchema = z.object({
  status: z.enum([
    'orcamento', 'aprovada', 'em_andamento', 'aguardando_pecas',
    'aguardando_retirada', 'concluida', 'cancelada',
  ]),
  observacao: z.string().max(500).optional(),
});
export type OsTransitionInput = z.infer<typeof OsTransitionSchema>;

export const OsConcluirSchema = z.object({
  forma_pagamento: z.enum(['dinheiro', 'pix', 'cartao', 'outro']).optional(),
  observacao: z.string().max(500).optional(),
});
export type OsConcluirInput = z.infer<typeof OsConcluirSchema>;

export const OsIdParam = z.object({ id: z.string().uuid() });
export const OsListQuery = z.object({
  status: z.enum([
    'orcamento', 'aprovada', 'em_andamento', 'aguardando_pecas',
    'aguardando_retirada', 'concluida', 'cancelada',
  ]).optional(),
  cliente_id: z.string().uuid().optional(),
  veiculo_id: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type OsListQueryInput = z.infer<typeof OsListQuery>;
