import { describe, it, expect } from 'vitest';
import {
  clienteSchema,
  veiculoSchema,
  pecaSchema,
  ordemServicoSchema,
  orcamentoSchema,
  financeiroLancamentoSchema,
  agendamentoSchema,
  oficinaSchema,
  userSchema,
  osStatusSchema,
  OS_TRANSITIONS,
} from '../index.js';

const isoNow = new Date().toISOString();

describe('@oficinapro/shared-types — schemas básicos', () => {
  it('osStatusSchema aceita todos os 7 estados', () => {
    const estados = [
      'orcamento',
      'aprovada',
      'em_andamento',
      'aguardando_pecas',
      'aguardando_retirada',
      'concluida',
      'cancelada',
    ];
    for (const e of estados) {
      expect(osStatusSchema.parse(e)).toBe(e);
    }
  });

  it('OS_TRANSITIONS — concluida é estado final', () => {
    expect(OS_TRANSITIONS.concluida).toEqual([]);
    expect(OS_TRANSITIONS.cancelada).toEqual([]);
  });

  it('oficinaSchema valida slug', () => {
    expect(() =>
      oficinaSchema.parse({
        id: '00000000-0000-0000-0000-000000000000',
        slug: 'Acme Oficinas',
        legalName: 'Acme LTDA',
        tradeName: 'Acme',
        createdAt: isoNow,
        updatedAt: isoNow,
      }),
    ).toThrow();
  });

  it('userSchema aceita admin e operacional', () => {
    const base = {
      id: '00000000-0000-0000-0000-000000000000',
      oficinaId: '00000000-0000-0000-0000-000000000001',
      email: 'x@x.com',
      fullName: 'Fulano',
      createdAt: isoNow,
      updatedAt: isoNow,
    };
    expect(userSchema.parse({ ...base, role: 'admin' }).role).toBe('admin');
    expect(userSchema.parse({ ...base, role: 'operacional' }).role).toBe('operacional');
  });

  it('veiculoSchema normaliza placa para maiúsculas', () => {
    const v = veiculoSchema.parse({
      id: '00000000-0000-0000-0000-000000000000',
      oficinaId: '00000000-0000-0000-0000-000000000001',
      clienteId: '00000000-0000-0000-0000-000000000002',
      plate: 'abc1d23',
      brand: 'Fiat',
      model: 'Mobi',
      year: 2023,
      createdAt: isoNow,
      updatedAt: isoNow,
    });
    expect(v.plate).toBe('ABC1D23');
  });

  it('clienteSchema exige nome completo com 2+ caracteres', () => {
    expect(() =>
      clienteSchema.parse({
        id: '00000000-0000-0000-0000-000000000000',
        oficinaId: '00000000-0000-0000-0000-000000000001',
        fullName: 'A',
        createdAt: isoNow,
        updatedAt: isoNow,
      }),
    ).toThrow();
  });

  it('pecaSchema tem defaults seguros (stockQty=0, minStockQty=0, unit=UN)', () => {
    const p = pecaSchema.parse({
      id: '00000000-0000-0000-0000-000000000000',
      oficinaId: '00000000-0000-0000-0000-000000000001',
      sku: 'FLT-001',
      name: 'Filtro de óleo',
      costCents: 1500,
      priceCents: 3500,
      createdAt: isoNow,
      updatedAt: isoNow,
    });
    expect(p.stockQty).toBe(0);
    expect(p.minStockQty).toBe(0);
    expect(p.unit).toBe('UN');
  });

  it('ordemServicoSchema exige número no formato YYYY-NNNNNN', () => {
    expect(() =>
      ordemServicoSchema.parse({
        id: '00000000-0000-0000-0000-000000000000',
        oficinaId: '00000000-0000-0000-0000-000000000001',
        number: '123',
        clienteId: '00000000-0000-0000-0000-000000000002',
        veiculoId: '00000000-0000-0000-0000-000000000003',
        status: 'orcamento',
        problem: 'Barulho no motor',
        createdBy: '00000000-0000-0000-0000-000000000004',
        createdAt: isoNow,
        updatedAt: isoNow,
      }),
    ).toThrow();
  });

  it('orcamentoSchema tem version default = 1', () => {
    const o = orcamentoSchema.parse({
      id: '00000000-0000-0000-0000-000000000000',
      oficinaId: '00000000-0000-0000-0000-000000000001',
      number: 'ORC-2026-000001',
      clienteId: '00000000-0000-0000-0000-000000000002',
      veiculoId: '00000000-0000-0000-0000-000000000003',
      status: 'rascunho',
      createdBy: '00000000-0000-0000-0000-000000000004',
      createdAt: isoNow,
      updatedAt: isoNow,
    });
    expect(o.version).toBe(1);
    expect(o.validadeDias).toBe(15);
  });

  it('financeiroLancamentoSchema exige amountCents não-negativo', () => {
    expect(() =>
      financeiroLancamentoSchema.parse({
        id: '00000000-0000-0000-0000-000000000000',
        oficinaId: '00000000-0000-0000-0000-000000000001',
        tipo: 'entrada',
        categoria: 'servico',
        description: 'Troca de óleo',
        amountCents: -100,
        competenceDate: isoNow,
        createdBy: '00000000-0000-0000-0000-000000000002',
        createdAt: isoNow,
        updatedAt: isoNow,
      }),
    ).toThrow();
  });

  it('agendamentoSchema aceita reservas de peças vazias', () => {
    const a = agendamentoSchema.parse({
      id: '00000000-0000-0000-0000-000000000000',
      oficinaId: '00000000-0000-0000-0000-000000000001',
      clienteId: '00000000-0000-0000-0000-000000000002',
      veiculoId: '00000000-0000-0000-0000-000000000003',
      startAt: isoNow,
      endAt: isoNow,
      status: 'agendado',
      description: 'Troca de óleo',
      createdBy: '00000000-0000-0000-0000-000000000004',
      createdAt: isoNow,
      updatedAt: isoNow,
    });
    expect(a.pecasReservadas).toEqual([]);
  });
});
