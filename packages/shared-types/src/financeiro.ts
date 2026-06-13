import { z } from 'zod';
import { idSchema, isoDateSchema, nullableString } from './ids.js';

/**
 * Lançamento financeiro (entrada ou saída).
 *
 * Vinculado opcionalmente a uma OS ou Orçamento.
 * O MecânicoOS (Agente de Cobrança) consulta esta tabela para sugerir ações.
 */
export const financeiroTipoSchema = z.enum(['entrada', 'saida']);
export type FinanceiroTipo = z.infer<typeof financeiroTipoSchema>;

export const financeiroCategoriaSchema = z.enum([
  'servico',
  'peca',
  'mensalidade',
  'aluguel',
  'salario',
  'energia',
  'agua',
  'internet',
  'imposto',
  'fornecedor',
  'outro',
]);
export type FinanceiroCategoria = z.infer<typeof financeiroCategoriaSchema>;

export const financeiroStatusSchema = z.enum(['previsto', 'confirmado', 'cancelado', 'pago']);
export type FinanceiroStatus = z.infer<typeof financeiroStatusSchema>;

export const financeiroLancamentoSchema = z.object({
  id: idSchema,
  oficinaId: idSchema,
  tipo: financeiroTipoSchema,
  categoria: financeiroCategoriaSchema,
  status: financeiroStatusSchema.default('previsto'),
  description: z.string().min(1),
  /** Valor em centavos (sempre positivo — `tipo` indica o sinal). */
  amountCents: z.number().int().nonnegative(),
  /** Data de competência (em que o evento econômico ocorreu). */
  competenceDate: isoDateSchema,
  /** Data de pagamento/Recebimento efetivo. */
  paidAt: isoDateSchema.nullable().optional(),
  /** Vínculos opcionais. */
  osId: idSchema.nullable().optional(),
  orcamentoId: idSchema.nullable().optional(),
  clienteId: idSchema.nullable().optional(),
  /** Identificador externo (id de transação do banco, NF, etc.). */
  externalRef: nullableString,
  notes: nullableString,
  createdBy: idSchema,
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});
export type FinanceiroLancamento = z.infer<typeof financeiroLancamentoSchema>;
