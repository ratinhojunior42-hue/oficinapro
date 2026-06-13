import { z } from 'zod';

export const ApprovalCreateSchema = z.object({
  agente: z.string().min(1).max(80),
  acao: z.string().min(1).max(160),
  payload: z.record(z.string(), z.unknown()).default({}),
});
export type ApprovalCreateInput = z.infer<typeof ApprovalCreateSchema>;

export const ApprovalDecisionSchema = z.object({
  decisao: z.enum(['aprovar', 'rejeitar']),
  observacao: z.string().max(500).optional(),
});

export const ApprovalIdParam = z.object({ id: z.string().uuid() });
export const ApprovalListQuery = z.object({
  status: z.enum(['pendente', 'aprovado', 'rejeitado', 'expirado']).optional(),
  agente: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type ApprovalListQueryInput = z.infer<typeof ApprovalListQuery>;
