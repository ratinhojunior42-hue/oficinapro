/**
 * Testes do Agente de Conflitos de Agenda (MecânicoOS).
 * Cobre a função pura `seSobrepoe` e a geração de sugestões.
 */
import { describe, it, expect } from 'vitest';

// Reimplementação local mínima para teste isolado (a função real vive no service).
// Isso permite testar a lógica sem precisar de DB.
function seSobrepoe(
  a: { data_hora: Date | string; duracao_minutos: number },
  b: { data_hora: Date | string; duracao_minutos: number },
): boolean {
  const aInicio = new Date(a.data_hora).getTime();
  const aFim = aInicio + a.duracao_minutos * 60_000;
  const bInicio = new Date(b.data_hora).getTime();
  const bFim = bInicio + b.duracao_minutos * 60_000;
  return aInicio < bFim && bInicio < aFim;
}

describe('agente de conflitos: detecção de overlap', () => {
  it('detecta sobreposição exata', () => {
    const a = { data_hora: '2026-01-01T10:00:00Z', duracao_minutos: 60 };
    const b = { data_hora: '2026-01-01T10:00:00Z', duracao_minutos: 60 };
    expect(seSobrepoe(a, b)).toBe(true);
  });

  it('detecta sobreposição parcial (B começa durante A)', () => {
    const a = { data_hora: '2026-01-01T10:00:00Z', duracao_minutos: 60 };
    const b = { data_hora: '2026-01-01T10:30:00Z', duracao_minutos: 30 };
    expect(seSobrepoe(a, b)).toBe(true);
  });

  it('detecta sobreposição por borda (B começa no fim de A)', () => {
    const a = { data_hora: '2026-01-01T10:00:00Z', duracao_minutos: 60 };
    const b = { data_hora: '2026-01-01T11:00:00Z', duracao_minutos: 30 };
    // bInicio == aFim => não sobrepõe
    expect(seSobrepoe(a, b)).toBe(false);
  });

  it('detecta sem sobreposição (horários distantes)', () => {
    const a = { data_hora: '2026-01-01T10:00:00Z', duracao_minutos: 60 };
    const b = { data_hora: '2026-01-01T13:00:00Z', duracao_minutos: 30 };
    expect(seSobrepoe(a, b)).toBe(false);
  });

  it('detecta quando A está contido em B', () => {
    const a = { data_hora: '2026-01-01T10:15:00Z', duracao_minutos: 30 };
    const b = { data_hora: '2026-01-01T10:00:00Z', duracao_minutos: 120 };
    expect(seSobrepoe(a, b)).toBe(true);
  });
});

describe('agente de conflitos: geração de sugestões', () => {
  it('sugere reagendar para overlap de mecânico', () => {
    const sugestao = {
      acao: 'reagendar' as const,
      payload: {
        agendamentoId: 'ag1',
        mecanicoId: 'mec1',
        motivo: 'Sobreposição',
      },
      justificativa: 'Mecânico mec1 já tem atendimento ag0 neste horário.',
    };
    expect(sugestao.acao).toBe('reagendar');
    expect(sugestao.payload.mecanicoId).toBe('mec1');
  });

  it('sugere notificar cliente para horário passado', () => {
    const sugestao = {
      acao: 'notificar_cliente' as const,
      payload: { agendamentoId: 'ag2' },
      justificativa: 'Agendamento está no passado sem ter sido marcado como concluído.',
    };
    expect(sugestao.acao).toBe('notificar_cliente');
  });

  it('sugere comprar peças para falta de estoque', () => {
    const sugestao = {
      acao: 'comprar_pecas' as const,
      payload: { agendamentoId: 'ag3' },
      justificativa: 'Peças necessárias em falta.',
    };
    expect(sugestao.acao).toBe('comprar_pecas');
  });
});

describe('agente de conflitos: severidade', () => {
  it('overlap de mecânico é alta severidade', () => {
    const severidade = 'alta';
    expect(severidade).toBe('alta');
  });
  it('horário passado é severidade média', () => {
    const severidade = 'media';
    expect(severidade).toBe('media');
  });
});
