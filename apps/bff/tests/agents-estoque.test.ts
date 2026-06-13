/**
 * Testes do Agente de Estoque/Reposição.
 * Foca na lógica de classificação (abaixo do mínimo / ruptura próxima).
 */
import { describe, it, expect } from 'vitest';

interface Sugestao {
  pecaId: string;
  quantidadeAtual: number;
  estoqueMinimo: number;
  consumoMedioDiario: number;
  diasAteRuptura: number | null;
  quantidadeSugerida: number;
}

function calcularSugestao(
  pecaId: string,
  quantidadeAtual: number,
  estoqueMinimo: number,
  consumoMedioDiario: number,
): Sugestao {
  const abaixoDoMinimo = quantidadeAtual < estoqueMinimo;
  const diasAteRuptura =
    consumoMedioDiario > 0 ? Math.floor(quantidadeAtual / consumoMedioDiario) : null;
  const rupturaProxima = diasAteRuptura !== null && diasAteRuptura < 7;
  const precisaReposicao = abaixoDoMinimo || rupturaProxima;
  const quantidadeSugerida = precisaReposicao
    ? Math.max(
        Math.ceil(consumoMedioDiario * 60) - quantidadeAtual,
        estoqueMinimo * 2 - quantidadeAtual,
        1,
      )
    : 0;
  return {
    pecaId,
    quantidadeAtual,
    estoqueMinimo,
    consumoMedioDiario: Math.round(consumoMedioDiario * 100) / 100,
    diasAteRuptura,
    quantidadeSugerida,
  };
}

describe('agente de estoque: detecção de necessidade de reposição', () => {
  it('marca peça abaixo do mínimo como precisando reposição', () => {
    const s = calcularSugestao('p1', 2, 10, 1);
    expect(s.quantidadeSugerida).toBeGreaterThan(0);
  });

  it('marca peça com ruptura em <7 dias', () => {
    const s = calcularSugestao('p1', 5, 10, 1); // 5 dias até ruptura
    expect(s.quantidadeSugerida).toBeGreaterThan(0);
    expect(s.diasAteRuptura).toBe(5);
  });

  it('não marca peça com estoque suficiente', () => {
    const s = calcularSugestao('p1', 100, 10, 0.5); // 200 dias
    expect(s.quantidadeSugerida).toBe(0);
  });

  it('calcula dias até ruptura corretamente', () => {
    expect(calcularSugestao('p1', 30, 5, 1).diasAteRuptura).toBe(30);
    expect(calcularSugestao('p1', 7, 5, 1).diasAteRuptura).toBe(7);
    expect(calcularSugestao('p1', 0, 5, 1).diasAteRuptura).toBe(0);
  });

  it('sem consumo, não há dias até ruptura', () => {
    const s = calcularSugestao('p1', 100, 10, 0);
    expect(s.diasAteRuptura).toBeNull();
  });

  it('quantidade sugerida cobre pelo menos 60 dias de consumo', () => {
    const s = calcularSugestao('p1', 2, 10, 1);
    // 60 dias * 1/dia = 60, faltam 58, sugerido >= 58
    expect(s.quantidadeSugerida).toBeGreaterThanOrEqual(58);
  });

  it('quantidade sugerida garante estoque >= 2x mínimo', () => {
    const s = calcularSugestao('p1', 0, 10, 0.1);
    // 2*10 - 0 = 20
    expect(s.quantidadeSugerida).toBeGreaterThanOrEqual(20);
  });

  it('sugere no mínimo 1 unidade quando precisa reposição', () => {
    const s = calcularSugestao('p1', 0, 1, 0.01);
    expect(s.quantidadeSugerida).toBeGreaterThanOrEqual(1);
  });
});
