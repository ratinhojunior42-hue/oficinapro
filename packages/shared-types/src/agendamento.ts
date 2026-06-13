import { z } from 'zod';
import { idSchema, isoDateSchema, nullableString } from './ids.js';

/**
 * Agendamento de serviço (calendário da oficina).
 *
 * Base para o Agente de Conflitos do MecânicoOS (seção 7.6).
 * Garante reservas atômicas de estoque vinculadas à agenda.
 */
export const agendamentoStatusSchema = z.enum([
  'agendado',
  'confirmado',
  'em_atendimento',
  'concluido',
  'no_show',
  'cancelado',
]);
export type AgendamentoStatus = z.infer<typeof agendamentoStatusSchema>;

export const agendamentoSchema = z.object({
  id: idSchema,
  oficinaId: idSchema,
  clienteId: idSchema,
  veiculoId: idSchema,
  /** Slot inicial. */
  startAt: isoDateSchema,
  /** Slot final. */
  endAt: isoDateSchema,
  /** OS vinculada (criada quando o atendimento começa). */
  osId: idSchema.nullable().optional(),
  /** ID do mecânico responsável. */
  mecanicoId: idSchema.nullable().optional(),
  status: agendamentoStatusSchema,
  description: z.string().min(1),
  notes: nullableString,
  /** Reservas de estoque vinculadas (atomicidade — seção 6.6.3). */
  pecasReservadas: z
    .array(
      z.object({
        pecaId: idSchema,
        quantity: z.number().int().positive(),
      }),
    )
    .default([]),
  createdBy: idSchema,
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});
export type Agendamento = z.infer<typeof agendamentoSchema>;
