/**
 * Máquina de estados das OS (spec seção 6.7).
 * Transições válidas:
 *   orcamento         -> aprovada | cancelada
 *   aprovada          -> em_andamento | cancelada
 *   em_andamento      -> aguardando_pecas | aguardando_retirada | cancelada
 *   aguardando_pecas  -> em_andamento | cancelada
 *   aguardando_retirada -> concluida | cancelada
 *   concluida         -> (estado terminal)
 *   cancelada         -> (estado terminal)
 */
import { ConflictError } from '../../utils/errors.js';
import type { OsStatus } from '../../db/types.js';

const TRANSITIONS: Record<OsStatus, ReadonlySet<OsStatus>> = {
  orcamento: new Set(['aprovada', 'cancelada']),
  aprovada: new Set(['em_andamento', 'cancelada']),
  em_andamento: new Set(['aguardando_pecas', 'aguardando_retirada', 'cancelada']),
  aguardando_pecas: new Set(['em_andamento', 'cancelada']),
  aguardando_retirada: new Set(['concluida', 'cancelada']),
  concluida: new Set([]),
  cancelada: new Set([]),
};

export function canTransition(from: OsStatus, to: OsStatus): boolean {
  return TRANSITIONS[from]?.has(to) ?? false;
}

export function assertTransition(from: OsStatus, to: OsStatus): void {
  if (!canTransition(from, to)) {
    throw new ConflictError(
      `Transição inválida: ${from} → ${to}`,
      { from, to, allowed: Array.from(TRANSITIONS[from] ?? []) },
    );
  }
}

export const ALL_STATUSES: readonly OsStatus[] = [
  'orcamento', 'aprovada', 'em_andamento', 'aguardando_pecas',
  'aguardando_retirada', 'concluida', 'cancelada',
];
