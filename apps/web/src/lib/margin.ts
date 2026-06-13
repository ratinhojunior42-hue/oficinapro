/**
 * Maquina de estados das OS (7 estados) com transicoes validas.
 *
 * Regra: a implementacao impede transicoes invalidas no back-end
 * (camada service), nao apenas na interface.
 */

export const OS_STATUSES = [
  'orcamento',
  'aprovada',
  'andamento',
  'pecas',
  'retirada',
  'concluida',
  'cancelada',
] as const;

export type OsStatus = (typeof OS_STATUSES)[number];

export const OS_STATUS_LABELS: Record<OsStatus, string> = {
  orcamento: 'Orcamento',
  aprovada: 'Aprovada',
  andamento: 'Em andamento',
  pecas: 'Aguardando pecas',
  retirada: 'Aguardando retirada',
  concluida: 'Concluida',
  cancelada: 'Cancelada',
};

export const OS_STATUS_COLORS: Record<OsStatus, string> = {
  orcamento: 'hsl(40 95% 50%)',
  aprovada: 'hsl(220 80% 55%)',
  andamento: 'hsl(195 80% 45%)',
  pecas: 'hsl(15 85% 55%)',
  retirada: 'hsl(45 90% 50%)',
  concluida: 'hsl(150 65% 40%)',
  cancelada: 'hsl(0 70% 50%)',
};

/**
 * Mapa de transicoes validas. Cada chave e o estado atual;
 * os valores sao os estados que podem ser alcanados a partir dele.
 */
export const OS_TRANSITIONS: Record<OsStatus, ReadonlyArray<OsStatus>> = {
  orcamento: ['aprovada', 'cancelada'],
  aprovada: ['andamento', 'cancelada'],
  andamento: ['pecas', 'retirada', 'cancelada'],
  pecas: ['andamento', 'retirada', 'cancelada'],
  retirada: ['concluida', 'cancelada'],
  concluida: [], // estado final
  cancelada: [], // estado final
};

export function canTransition(from: OsStatus, to: OsStatus): boolean {
  if (from === to) return false;
  return OS_TRANSITIONS[from].includes(to);
}

export function nextPossibleStatuses(from: OsStatus): OsStatus[] {
  return [...OS_TRANSITIONS[from]];
}

export function isFinalState(status: OsStatus): boolean {
  return OS_TRANSITIONS[status].length === 0;
}
