/**
 * Teste de INTEGRAÇÃO — fluxo completo de uma OS:
 *   criar -> aprovar -> em_andamento -> aguardando_retirada -> concluir
 *
 * Skip automático se INTEGRATION_DATABASE_URL não estiver setado.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import type { Database } from '../src/db/types.js';
import { osService } from '../src/modules/os/service.js';

const SHOULD_RUN = !!process.env.INTEGRATION_DATABASE_URL;
const d = SHOULD_RUN ? describe : describe.skip;

d('OS full state machine flow (integration)', () => {
  let testDb: Kysely<Database>;
  let oficinaId: string;
  let userId: string;
  let clienteId: string;
  let veiculoId: string;
  let pecaId: string;

  beforeAll(async () => {
    const { Pool } = pg;
    const pool = new Pool({ connectionString: process.env.INTEGRATION_DATABASE_URL });
    testDb = new Kysely<Database>({ dialect: new PostgresDialect({ pool }) });

    oficinaId = (await testDb.insertInto('oficinas').values({ nome: 'OSM Teste' }).returning('id').executeTakeFirstOrThrow()).id;
    userId = (await testDb.insertInto('profiles').values({ oficina_id: oficinaId, full_name: 'Admin', role: 'admin' }).returning('id').executeTakeFirstOrThrow()).id;
    clienteId = (await testDb.insertInto('clientes').values({ oficina_id: oficinaId, nome: 'Cli', cpf_cnpj: '111.111.111-11' }).returning('id').executeTakeFirstOrThrow()).id;
    veiculoId = (await testDb.insertInto('veiculos').values({ oficina_id: oficinaId, cliente_id_atual: clienteId, placa: `OSM${Date.now() % 1000000}` }).returning('id').executeTakeFirstOrThrow()).id;
    pecaId = (await testDb.insertInto('pecas').values({ oficina_id: oficinaId, codigo: `OSM-${Date.now()}`, descricao: 'P', quantidade: 10, estoque_minimo: 0, custo: '5', preco_venda: '10' }).returning('id').executeTakeFirstOrThrow()).id;
  });

  afterAll(async () => {
    if (testDb) {
      await testDb.deleteFrom('financeiro_lancamentos').where('oficina_id', '=', oficinaId).execute();
      await testDb.deleteFrom('reservas_estoque').where('os_id', 'in', testDb.selectFrom('ordens_servico').select('id').where('oficina_id', '=', oficinaId)).execute();
      await testDb.deleteFrom('os_timeline').where('os_id', 'in', testDb.selectFrom('ordens_servico').select('id').where('oficina_id', '=', oficinaId)).execute();
      await testDb.deleteFrom('os_itens').where('os_id', 'in', testDb.selectFrom('ordens_servico').select('id').where('oficina_id', '=', oficinaId)).execute();
      await testDb.deleteFrom('ordens_servico').where('oficina_id', '=', oficinaId).execute();
      await testDb.deleteFrom('pecas').where('oficina_id', '=', oficinaId).execute();
      await testDb.deleteFrom('veiculos').where('oficina_id', '=', oficinaId).execute();
      await testDb.deleteFrom('clientes').where('oficina_id', '=', oficinaId).execute();
      await testDb.deleteFrom('profiles').where('oficina_id', '=', oficinaId).execute();
      await testDb.deleteFrom('oficinas').where('id', '=', oficinaId).execute();
      await testDb.destroy();
    }
  });

  it('cria → aprova → inicia → aguarda retirada → conclui (com baixa de estoque + lançamento)', async () => {
    // 1) Cria
    const os = await osService.create(oficinaId, userId, {
      cliente_id: clienteId,
      veiculo_id: veiculoId,
      descricao: 'OS fluxo completo',
      reservar_pecas: true,
      itens: [
        { tipo: 'peca', peca_id: pecaId, descricao: 'P', quantidade: 2, valor_unitario: 10 },
        { tipo: 'servico', descricao: 'Mão de obra', quantidade: 1, valor_unitario: 100 },
      ],
    });
    expect(os.status).toBe('orcamento');
    expect(os.valor_total).toBeTruthy();

    // 2) Aprova
    const ap = await osService.transition(oficinaId, os.id, { status: 'aprovada' });
    expect(ap.status).toBe('aprovada');
    expect(ap.data_aprovacao).toBeTruthy();

    // 3) Inicia
    const ini = await osService.transition(oficinaId, os.id, { status: 'em_andamento' });
    expect(ini.status).toBe('em_andamento');

    // 4) Aguardando retirada
    const ret = await osService.transition(oficinaId, os.id, { status: 'aguardando_retirada' });
    expect(ret.status).toBe('aguardando_retirada');

    // 5) Conclui
    const conc = await osService.concluir(oficinaId, userId, os.id, { forma_pagamento: 'pix' });
    expect(conc.status).toBe('concluida');
    expect(conc.data_conclusao).toBeTruthy();

    // Estoque da peça deve ter caído de 10 para 8
    const peca = await testDb.selectFrom('pecas').select('quantidade').where('id', '=', pecaId).executeTakeFirstOrThrow();
    expect(peca.quantidade).toBe(8);

    // Deve haver lançamento financeiro de entrada
    const lancamentos = await testDb.selectFrom('financeiro_lancamentos').selectAll()
      .where('os_id', '=', os.id).execute();
    expect(lancamentos.length).toBe(1);
    expect(lancamentos[0]!.tipo).toBe('entrada');
    expect(Number(lancamentos[0]!.valor)).toBe(120); // 2*10 + 100, sem desconto

    // Reservas devem estar confirmadas
    const reservas = await testDb.selectFrom('reservas_estoque').selectAll().where('os_id', '=', os.id).execute();
    expect(reservas.every((r) => r.status === 'confirmada')).toBe(true);
  });
});
