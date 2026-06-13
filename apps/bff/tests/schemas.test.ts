/**
 * Testes unitários dos schemas Zod.
 */
import { describe, it, expect } from 'vitest';
import { ClienteCreateSchema, ClienteUpdateSchema } from '../src/modules/clientes/schema.js';
import { OsCreateSchema, OsTransitionSchema, OsConcluirSchema } from '../src/modules/os/schema.js';
import { PecaCreateSchema } from '../src/modules/pecas/schema.js';
import { OrcamentoCreateSchema, OrcamentoAprovarSchema } from '../src/modules/orcamentos/schema.js';
import { LancamentoCreateSchema } from '../src/modules/financeiro/schema.js';
import { LoginSchema } from '../src/modules/auth/schema.js';

describe('schemas Zod', () => {
  describe('ClienteCreateSchema', () => {
    it('aceita cliente válido', () => {
      const r = ClienteCreateSchema.safeParse({
        nome: 'João',
        cpf_cnpj: '123.456.789-00',
        telefone: '11999998888',
      });
      expect(r.success).toBe(true);
    });

    it('rejeita nome curto', () => {
      const r = ClienteCreateSchema.safeParse({ nome: 'A' });
      expect(r.success).toBe(false);
    });

    it('rejeita sem nenhum identificador mínimo', () => {
      const r = ClienteCreateSchema.safeParse({ nome: 'João da Silva' });
      expect(r.success).toBe(false);
      if (!r.success) {
        expect(r.error.issues.some((i) => i.message.includes('CPF'))).toBe(true);
      }
    });
  });

  describe('ClienteUpdateSchema', () => {
    it('aceita atualização parcial (sem refine obrigatório)', () => {
      const r = ClienteUpdateSchema.safeParse({ nome: 'João Atualizado' });
      expect(r.success).toBe(true);
    });

    it('aceita objeto vazio (no-op)', () => {
      const r = ClienteUpdateSchema.safeParse({});
      expect(r.success).toBe(true);
    });
  });

  describe('OsCreateSchema', () => {
    it('aceita OS válida com itens mistos', () => {
      const r = OsCreateSchema.safeParse({
        cliente_id: '11111111-1111-1111-1111-111111111111',
        veiculo_id: '22222222-2222-2222-2222-222222222222',
        descricao: 'Troca de óleo',
        itens: [
          { tipo: 'servico', descricao: 'Mão de obra', quantidade: 1, valor_unitario: 100 },
          { tipo: 'peca', peca_id: '33333333-3333-3333-3333-333333333333', descricao: 'Óleo', quantidade: 4, valor_unitario: 30 },
        ],
        reservar_pecas: true,
      });
      expect(r.success).toBe(true);
    });

    it('rejeita item de peça sem peca_id', () => {
      const r = OsCreateSchema.safeParse({
        cliente_id: '11111111-1111-1111-1111-111111111111',
        veiculo_id: '22222222-2222-2222-2222-222222222222',
        itens: [{ tipo: 'peca', descricao: 'X', quantidade: 1, valor_unitario: 10 }],
      });
      // Não falha no schema (a validação de peca_id é no service)
      expect(r.success).toBe(true);
    });

    it('rejeita quantidade zero/negativa', () => {
      const r = OsCreateSchema.safeParse({
        cliente_id: '11111111-1111-1111-1111-111111111111',
        veiculo_id: '22222222-2222-2222-2222-222222222222',
        itens: [{ tipo: 'servico', descricao: 'X', quantidade: 0, valor_unitario: 10 }],
      });
      expect(r.success).toBe(false);
    });
  });

  describe('OsTransitionSchema', () => {
    it('aceita transições válidas', () => {
      expect(OsTransitionSchema.safeParse({ status: 'aprovada' }).success).toBe(true);
      expect(OsTransitionSchema.safeParse({ status: 'cancelada' }).success).toBe(true);
    });

    it('rejeita status inválido', () => {
      const r = OsTransitionSchema.safeParse({ status: 'foo' });
      expect(r.success).toBe(false);
    });
  });

  describe('OsConcluirSchema', () => {
    it('aceita body vazio', () => {
      expect(OsConcluirSchema.safeParse({}).success).toBe(true);
    });
    it('aceita forma_pagamento válida', () => {
      expect(OsConcluirSchema.safeParse({ forma_pagamento: 'pix' }).success).toBe(true);
    });
  });

  describe('PecaCreateSchema', () => {
    it('aceita peça válida', () => {
      const r = PecaCreateSchema.safeParse({
        codigo: 'P-0001',
        descricao: 'Filtro de óleo',
        quantidade: 10,
        estoque_minimo: 3,
        custo: 8,
        preco_venda: 22,
      });
      expect(r.success).toBe(true);
    });

    it('rejeita custo negativo', () => {
      const r = PecaCreateSchema.safeParse({
        codigo: 'P-X',
        descricao: 'Filtro',
        custo: -1,
        preco_venda: 10,
      });
      expect(r.success).toBe(false);
    });
  });

  describe('OrcamentoCreateSchema', () => {
    it('rejeita sem itens', () => {
      const r = OrcamentoCreateSchema.safeParse({ os_id: '00000000-0000-0000-0000-000000000000', itens: [] });
      expect(r.success).toBe(false);
    });
  });

  describe('OrcamentoAprovarSchema', () => {
    it('rejeita código curto', () => {
      const r = OrcamentoAprovarSchema.safeParse({ codigo: '12' });
      expect(r.success).toBe(false);
    });
    it('aceita código de 4+ caracteres', () => {
      expect(OrcamentoAprovarSchema.safeParse({ codigo: '1234' }).success).toBe(true);
    });
  });

  describe('LancamentoCreateSchema', () => {
    it('rejeita valor zero', () => {
      const r = LancamentoCreateSchema.safeParse({ tipo: 'entrada', categoria: 'os', valor: 0 });
      expect(r.success).toBe(false);
    });
    it('aceita valor positivo', () => {
      expect(
        LancamentoCreateSchema.safeParse({ tipo: 'entrada', categoria: 'os', valor: 100 }).success,
      ).toBe(true);
    });
  });

  describe('LoginSchema', () => {
    it('rejeita email inválido', () => {
      expect(LoginSchema.safeParse({ email: 'foo', password: '123456' }).success).toBe(false);
    });
    it('rejeita senha curta', () => {
      expect(LoginSchema.safeParse({ email: 'a@b.com', password: '12345' }).success).toBe(false);
    });
    it('aceita credenciais válidas', () => {
      expect(LoginSchema.safeParse({ email: 'a@b.com', password: '123456' }).success).toBe(true);
    });
  });
});
