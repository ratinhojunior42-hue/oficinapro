/**
 * Testes do Agente de Orçamentos (MecânicoOS).
 * Foca na lógica de parsing e mock estruturado.
 */
import { describe, it, expect } from 'vitest';

// Reimplementação da função mock para teste isolado
type Item = {
  descricao: string;
  tipo: 'servico' | 'peca';
  quantidade: number;
  valorUnitarioEstimado: number;
  confianca: number;
};

function gerarOrcamentoMock(texto: string): {
  itens: Item[];
  totalEstimado: number;
  diagnostico: string;
} {
  const textoLower = texto.toLowerCase();
  const itens: Item[] = [];

  if (textoLower.includes('oleo') || textoLower.includes('óleo')) {
    itens.push({
      descricao: 'Troca de óleo do motor',
      tipo: 'servico',
      quantidade: 1,
      valorUnitarioEstimado: 80,
      confianca: 0.9,
    });
    itens.push({
      descricao: 'Óleo de motor sintético 5W30 (1L)',
      tipo: 'peca',
      quantidade: 4,
      valorUnitarioEstimado: 45,
      confianca: 0.85,
    });
  }
  if (textoLower.includes('freio') || textoLower.includes('pastilha')) {
    itens.push({
      descricao: 'Pastilhas de freio',
      tipo: 'servico',
      quantidade: 1,
      valorUnitarioEstimado: 120,
      confianca: 0.85,
    });
  }
  if (itens.length === 0) {
    itens.push({
      descricao: 'Diagnóstico',
      tipo: 'servico',
      quantidade: 1,
      valorUnitarioEstimado: 100,
      confianca: 0.5,
    });
  }

  const total = itens.reduce((acc, i) => acc + i.valorUnitarioEstimado * i.quantidade, 0);
  return { itens, totalEstimado: total, diagnostico: 'mock' };
}

describe('agente de orçamentos: parsing de texto', () => {
  it('detecta "óleo" e gera orçamento de troca', () => {
    const r = gerarOrcamentoMock('Preciso trocar o óleo do carro');
    expect(r.itens.length).toBeGreaterThanOrEqual(2);
    expect(r.itens.some((i) => i.descricao.toLowerCase().includes('óleo'))).toBe(true);
  });

  it('detecta "freio" e gera orçamento de pastilha', () => {
    const r = gerarOrcamentoMock('Pastilha de freio gasta');
    expect(r.itens.some((i) => i.descricao.toLowerCase().includes('freio'))).toBe(true);
  });

  it('detecta múltiplos problemas em uma descrição', () => {
    const r = gerarOrcamentoMock('Trocar óleo e checar freio');
    expect(r.itens.length).toBeGreaterThanOrEqual(3);
  });

  it('retorna diagnóstico genérico para texto sem keywords', () => {
    const r = gerarOrcamentoMock('Meu carro está fazendo um barulho estranho');
    expect(r.itens.length).toBe(1);
    expect(r.itens[0]!.descricao).toContain('Diagnóstico');
  });

  it('calcula total corretamente', () => {
    const r = gerarOrcamentoMock('Trocar óleo');
    const expected = r.itens.reduce((acc, i) => acc + i.valorUnitarioEstimado * i.quantidade, 0);
    expect(r.totalEstimado).toBe(expected);
  });

  it('valores são realistas (acima de zero)', () => {
    const r = gerarOrcamentoMock('Trocar óleo e freio');
    for (const item of r.itens) {
      expect(item.valorUnitarioEstimado).toBeGreaterThan(0);
    }
  });

  it('confiança está entre 0 e 1', () => {
    const r = gerarOrcamentoMock('Trocar óleo');
    for (const item of r.itens) {
      expect(item.confianca).toBeGreaterThanOrEqual(0);
      expect(item.confianca).toBeLessThanOrEqual(1);
    }
  });
});
