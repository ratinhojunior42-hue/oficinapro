/**
 * Testes unitários da máquina de estados das OS (sem DB).
 */
import { describe, it, expect } from 'vitest';
import { canTransition, assertTransition, ALL_STATUSES } from '../src/modules/os/state-machine.js';
import { ConflictError } from '../src/utils/errors.js';
import type { OsStatus } from '../src/db/types.js';

describe('state-machine: transições válidas (spec 6.7)', () => {
  it('orcamento -> aprovada é válida', () => {
    expect(canTransition('orcamento', 'aprovada')).toBe(true);
  });

  it('orcamento -> cancelada é válida', () => {
    expect(canTransition('orcamento', 'cancelada')).toBe(true);
  });

  it('orcamento -> concluida é INVÁLIDA (precisa passar por aprovada/em_andamento)', () => {
    expect(canTransition('orcamento', 'concluida')).toBe(false);
  });

  it('aprovada -> em_andamento é válida', () => {
    expect(canTransition('aprovada', 'em_andamento')).toBe(true);
  });

  it('em_andamento -> aguardando_pecas é válida', () => {
    expect(canTransition('em_andamento', 'aguardando_pecas')).toBe(true);
  });

  it('em_andamento -> aguardando_retirada é válida', () => {
    expect(canTransition('em_andamento', 'aguardando_retirada')).toBe(true);
  });

  it('aguardando_pecas -> em_andamento é válida', () => {
    expect(canTransition('aguardando_pecas', 'em_andamento')).toBe(true);
  });

  it('aguardando_retirada -> concluida é válida', () => {
    expect(canTransition('aguardando_retirada', 'concluida')).toBe(true);
  });

  it('concluida é estado terminal (nenhuma transição sai)', () => {
    for (const next of ALL_STATUSES) {
      expect(canTransition('concluida', next)).toBe(false);
    }
  });

  it('cancelada é estado terminal', () => {
    for (const next of ALL_STATUSES) {
      expect(canTransition('cancelada', next)).toBe(false);
    }
  });

  it('assertTransition lança ConflictError em transição inválida', () => {
    expect(() => assertTransition('orcamento', 'concluida')).toThrowError(ConflictError);
  });

  it('assertTransition NÃO lança em transição válida', () => {
    expect(() => assertTransition('orcamento', 'aprovada')).not.toThrow();
  });

  it('a máquina cobre exatamente 7 estados', () => {
    expect(ALL_STATUSES.length).toBe(7);
    expect(new Set(ALL_STATUSES)).toEqual(new Set<OsStatus>([
      'orcamento', 'aprovada', 'em_andamento', 'aguardando_pecas',
      'aguardando_retirada', 'concluida', 'cancelada',
    ]));
  });
});
