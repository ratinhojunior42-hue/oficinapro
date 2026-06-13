import { z } from 'zod';
import { idSchema, isoDateSchema, nullableString } from './ids.js';

/**
 * Orçamentos — pré-OS.
 *
 * Regras de negócio (seção 6.6 e 6.8):
 * - Campos de desconto só ficam disponíveis para pagamento em dinheiro (à vista).
 * - Avisos de estoque não-bloqueantes.
 * - Edição pós-envio com versionamento automático.
 * - Aprovação legal via IP + timestamp + código SMS/WhatsApp.
 */
export const orcamentoItemSchema = z.object({
  id: idSchema,
  orcamentoId: idSchema,
  kind: z.enum(['peca', 'servico']),
  pecaId: idSchema.nullable().optional(),
  description: z.string().min(1),
  quantity: z.number().positive(),
  unitPriceCents: z.number().int().nonnegative(),
  discountCents: z.number().int().nonnegative().default(0),
  totalCents: z.number().int().nonnegative(),
});
export type OrcamentoItem = z.infer<typeof orcamentoItemSchema>;

/** Forma de pagamento — controla se desconto é permitido. */
export const formaPagamentoSchema = z.enum(['dinheiro', 'pix', 'cartao_credito', 'cartao_debito', 'boleto', 'transferencia']);
export type FormaPagamento = z.infer<typeof formaPagamentoSchema>;

/** Status do orçamento. */
export const orcamentoStatusSchema = z.enum([
  'rascunho',
  'enviado',
  'aprovado',
  'rejeitado',
  'expirado',
  'convertido_os', // virou uma OS
]);
export type OrcamentoStatus = z.infer<typeof orcamentoStatusSchema>;

/** Registro de aprovação legal do orçamento. */
export const orcamentoAprovacaoSchema = z.object({
  /** IP do cliente que aprovou. */
  ip: z.string().ip(),
  /** Timestamp da aprovação. */
  approvedAt: isoDateSchema,
  /** Código de 6 dígitos enviado por SMS/WhatsApp. */
  code: z.string().regex(/^\d{6}$/, 'Código deve ter 6 dígitos'),
  /** User-agent do navegador. */
  userAgent: nullableString,
});
export type OrcamentoAprovacao = z.infer<typeof orcamentoAprovacaoSchema>;

/** Orçamento completo. */
export const orcamentoSchema = z.object({
  id: idSchema,
  oficinaId: idSchema,
  /** Número legível (ex.: ORC-2026-000123). */
  number: z.string().regex(/^ORC-\d{4}-\d{6}$/),
  /** Versão do orçamento (incrementa em edições pós-envio — seção 6.6.5). */
  version: z.number().int().min(1).default(1),
  /** Referência à versão anterior (auto-referência). */
  parentVersionId: idSchema.nullable().optional(),
  clienteId: idSchema,
  veiculoId: idSchema,
  status: orcamentoStatusSchema,
  formaPagamento: formaPagamentoSchema.nullable().optional(),
  /** Se true, pode aplicar desconto (regra: somente dinheiro, seção 6.8). */
  allowsDiscount: z.boolean().default(false),
  discountCents: z.number().int().nonnegative().default(0),
  items: z.array(orcamentoItemSchema).default([]),
  totalCents: z.number().int().nonnegative().default(0),
  finalTotalCents: z.number().int().nonnegative().default(0),
  notes: nullableString,
  validadeDias: z.number().int().min(1).max(365).default(15),
  /** Aprovação legal preenchida quando o cliente aceita. */
  approval: orcamentoAprovacaoSchema.nullable().optional(),
  createdBy: idSchema,
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
  /** Quando o orçamento expirar (calculado a partir de validadeDias). */
  expiresAt: isoDateSchema.nullable().optional(),
});
export type Orcamento = z.infer<typeof orcamentoSchema>;
