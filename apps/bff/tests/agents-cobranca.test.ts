/**
 * Testes do Agente de Cobrança (MecânicoOS).
 * Cobre a lógica de classificação de severidade e seleção de ação.
 */
import { describe, it, expect } from 'vitest';

function classificarInadimplencia(diasAtraso: number): {
  severidade: 'baixa' | 'media' | 'alta';
  acao: 'enviar_lembrete' | 'marcar_inadimplente';
} {
  if (diasAtraso > 30) return { severidade: 'alta', acao: 'marcar_inadimplente' };
  if (diasAtraso > 14) return { severidade: 'media', acao: 'enviar_lembrete' };
  return { severidade: 'baixa', acao: 'enviar_lembrete' };
}

describe('agente de cobrança: classificação por dias de atraso', () => {
  it('atraso de 1 dia = lembrete (baixa)', () => {
    const r = classificarInadimplencia(1);
    expect(r.severidade).toBe('baixa');
    expect(r.acao).toBe('enviar_lembrete');
  });

  it('atraso de 14 dias = lembrete (baixa)', () => {
    const r = classificarInadimplencia(14);
    expect(r.severidade).toBe('baixa');
    expect(r.acao).toBe('enviar_lembrete');
  });

  it('atraso de 15 dias = lembrete (média)', () => {
    const r = classificarInadimplencia(15);
    expect(r.severidade).toBe('media');
  });

  it('atraso de 31 dias = marcar como inadimplente (alta)', () => {
    const r = classificarInadimplencia(31);
    expect(r.severidade).toBe('alta');
    expect(r.acao).toBe('marcar_inadimplente');
  });

  it('atraso de 60 dias = inadimplente (alta)', () => {
    const r = classificarInadimplencia(60);
    expect(r.severidade).toBe('alta');
  });

  it('atraso de 90 dias = inadimplente (alta)', () => {
    const r = classificarInadimplencia(90);
    expect(r.severidade).toBe('alta');
  });
});
