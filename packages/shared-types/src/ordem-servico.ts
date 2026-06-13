import { z } from 'zod';
import { idSchema, isoDateSchema, nullableString } from './ids.js';

/**
 * Máquina de estados da OS (seção 6.7 da especificação).
 *
 * 7 estados + transições válidas controladas pelo back-end.
 */
export const osStatusSchema = z.enum([
  'orcamento', // Orçamento / Aguardando aprovação
  'aprovada', // Aprovada / Aguardando início
  'em_andamento', // Em andamento
  'aguardando_pecas', // Aguardando peças
  'aguardando_retirada', // Aguardando retirada / pagamento
  'concluida', // Concluída — dispara baixa de estoque
  'cancelada', // Cancelada
]);
export type OSStatus = z.infer<typeof osStatusSchema>;

/** Mapa de transições válidas (front-end consulta para habilitar botões; back-end valida). */
export const OS_TRANSITIONS: Readonly<Record<OSStatus, readonly OSStatus[]>> = {
  orcamento: ['aprovada', 'cancelada'],
  aprovada: ['em_andamento', 'cancelada'],
  em_andamento: ['aguardando_pecas', 'aguardando_retirada', 'concluida', 'cancelada'],
  aguardando_pecas: ['em_andamento', 'cancelada'],
  aguardando_retirada: ['concluida', 'em_andamento', 'cancelada'],
  concluida: [], // estado final (saída apenas por processo manual/auditoria)
  cancelada: [], // estado final
};

/** Item que compõe uma OS — pode ser peça (referência) ou serviço avulso. */
export const osItemSchema = z.object({
  id: idSchema,
  osId: idSchema,
  /** Tipo do item. */
  kind: z.enum(['peca', 'servico']),
  /** Referência à peça (obrigatório se kind === 'peca'). */
  pecaId: idSchema.nullable().optional(),
  /** Descrição livre (para serviços ou observações). */
  description: z.string().min(1),
  quantity: z.number().positive(),
  /** Preço unitário (BRL, centavos) — snapshot no momento da inclusão. */
  unitPriceCents: z.number().int().nonnegative(),
  /** Desconto aplicado no item (BRL, centavos). */
  discountCents: z.number().int().nonnegative().default(0),
  /** Subtotal calculado (qty * unitPrice - discount). */
  totalCents: z.number().int().nonnegative(),
});
export type OSItem = z.infer<typeof osItemSchema>;

/** Anexo da OS (foto do veículo, orçamento assinado, etc.). */
export const osAttachmentSchema = z.object({
  id: idSchema,
  osId: idSchema,
  /** URL do storage (Supabase Storage). */
  url: z.string().url(),
  filename: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  uploadedBy: idSchema,
  createdAt: isoDateSchema,
});
export type OSAttachment = z.infer<typeof osAttachmentSchema>;

/** Entrada na timeline de auditoria da OS. */
export const osTimelineEntrySchema = z.object({
  id: idSchema,
  osId: idSchema,
  /** Tipo de evento. */
  event: z.enum([
    'created',
    'status_changed',
    'item_added',
    'item_removed',
    'item_updated',
    'attachment_added',
    'note_added',
    'orcamento_sent',
    'orcamento_approved',
    'completed',
    'cancelled',
  ]),
  /** Texto humano-legível (gerado no momento do evento). */
  description: z.string(),
  authorId: idSchema,
  payload: z.record(z.unknown()).default({}),
  createdAt: isoDateSchema,
});
export type OSTimelineEntry = z.infer<typeof osTimelineEntrySchema>;

/** Ordem de Serviço completa. */
export const ordemServicoSchema = z.object({
  id: idSchema,
  oficinaId: idSchema,
  /** Número sequencial legível (ex.: 2026-000123). */
  number: z.string().regex(/^\d{4}-\d{6}$/, 'Número deve estar no formato YYYY-NNNNNN'),
  clienteId: idSchema,
  veiculoId: idSchema,
  status: osStatusSchema,
  /** Descrição do problema relatado pelo cliente. */
  problem: z.string().min(1),
  /** Diagnóstico / observações internas. */
  diagnosis: nullableString,
  /** Quilometragem no momento da abertura. */
  mileageKm: z.number().int().nonnegative().nullable().optional(),
  /** Itens que compõem a OS. */
  items: z.array(osItemSchema).default([]),
  /** Total geral (BRL, centavos). */
  totalCents: z.number().int().nonnegative().default(0),
  /** Desconto global (BRL, centavos). */
  discountCents: z.number().int().nonnegative().default(0),
  /** Total final após descontos. */
  finalTotalCents: z.number().int().nonnegative().default(0),
  /** Data prevista de entrega. */
  estimatedDeliveryAt: isoDateSchema.nullable().optional(),
  /** Data efetiva de conclusão. */
  completedAt: isoDateSchema.nullable().optional(),
  createdBy: idSchema,
  assignedTo: idSchema.nullable().optional(),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});
export type OrdemServico = z.infer<typeof ordemServicoSchema>;
