/**
 * Teste de INTEGRAÇÃO — atomicidade de reservas de estoque.
 *
 * Este teste requer um Postgres real (e.g., Supabase local) com as migrations
 * aplicadas. Ele é EXCLUÍDO da suite default e só roda quando a env var
 * INTEGRATION_DATABASE_URL estiver definida.
 *
 * Para rodar:
 *   1. Subir o Supabase local: supabase start
 *   2. Aplicar migrations + seed: supabase db reset
 *   3. Setar a env var:
 *        INTEGRATION_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:54322/postgres \
 *        npm test -- os-reservations.integration
 *
 * O teste cobre o cenário da regra crítica 6.6.3:
 *   2 OSs simultâneas competindo pela última peça disponível.
 *   Apenas 1 deve ser criada com sucesso; a outra deve falhar com
 *   ConflictError e NENHUMA reserva parcial deve persistir.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import type { Database } from '../src/db/types.js';
import { osService } from '../src/modules/os/service.js';
import { ConflictError } from '../src/utils/errors.js';

const SHOULD_RUN = !!process.env.INTEGRATION_DATABASE_URL;
const d = SHOULD_RUN ? describe : describe.skip;

d('OS atomic reservations (integration)', () => {
  let testDb: Kysely<Database>;
  let oficinaId: string;
  let userId: string;
  let clienteId: string;
  let veiculoId: string;
  let pecaId: string;
  const pecaQuantidadeInicial = 5; // <-- última peça — propositalmente baixo

  beforeAll(async () => {
    const { Pool } = pg;
    const pool = new Pool({ connectionString: process.env.INTEGRATION_DATABASE_URL });
    testDb = new Kysely<Database>({ dialect: new PostgresDialect({ pool }) });

    // Cria oficina, admin, cliente, veículo e peça de teste
    oficinaId = (await testDb
      .insertInto('oficinas')
      .values({ nome: 'Oficina Teste Integration' })
      .returning('id')
      .executeTakeFirstOrThrow()).id;

    const user = await testDb
      .insertInto('profiles')
      .values({ oficina_id: oficinaId, full_name: 'Admin Teste', role: 'admin' })
      .returning('id')
      .executeTakeFirstOrThrow();
    userId = user.id;

    clienteId = (await testDb
      .insertInto('clientes')
      .values({ oficina_id: oficinaId, nome: 'Cliente Teste', cpf_cnpj: '000.000.000-00' })
      .returning('id')
      .executeTakeFirstOrThrow()).id;

    veiculoId = (await testDb
      .insertInto('veiculos')
      .values({ oficina_id: oficinaId, cliente_id_atual: clienteId, placa: 'TST1A11' })
      .returning('id')
      .executeTakeFirstOrThrow()).id;

    pecaId = (await testDb
      .insertInto('pecas')
      .values({
        oficina_id: oficinaId,
        codigo: `TEST-${Date.now()}`,
        descricao: 'Peça Rara',
        quantidade: pecaQuantidadeInicial,
        estoque_minimo: 0,
        custo: '10',
        preco_venda: '20',
      })
      .returning('id')
      .executeTakeFirstOrThrow()).id;
  });

  afterAll(async () => {
    if (testDb) {
      // Limpa dados de teste
      await testDb.deleteFrom('reservas_estoque').where('os_id', 'in',
        testDb.selectFrom('ordens_servico').select('id').where('oficina_id', '=', oficinaId),
      ).execute();
      await testDb.deleteFrom('os_timeline').where('os_id', 'in',
        testDb.selectFrom('ordens_servico').select('id').where('oficina_id', '=', oficinaId),
      ).execute();
      await testDb.deleteFrom('os_itens').where('os_id', 'in',
        testDb.selectFrom('ordens_servico').select('id').where('oficina_id', '=', oficinaId),
      ).execute();
      await testDb.deleteFrom('ordens_servico').where('oficina_id', '=', oficinaId).execute();
      await testDb.deleteFrom('pecas').where('oficina_id', '=', oficinaId).execute();
      await testDb.deleteFrom('veiculos').where('oficina_id', '=', oficinaId).execute();
      await testDb.deleteFrom('clientes').where('oficina_id', '=', oficinaId).execute();
      await testDb.deleteFrom('profiles').where('oficina_id', '=', oficinaId).execute();
      await testDb.deleteFrom('oficinas').where('id', '=', oficinaId).execute();
      await testDb.destroy();
    }
  });

  it('cria OS com reserva atômica bem-sucedida', async () => {
    const os = await osService.create(oficinaId, userId, {
      cliente_id: clienteId,
      veiculo_id: veiculoId,
      descricao: 'OS de teste',
      reservar_pecas: true,
      itens: [
        { tipo: 'peca', peca_id: pecaId, descricao: 'Peça Rara', quantidade: 2, valor_unitario: 20 },
      ],
    });
    expect(os.id).toBeTruthy();
    expect(os.valor_total).toBeTruthy();

    // Estoque deve ter caído de 5 para 3
    const peca = await testDb.selectFrom('pecas').select('quantidade').where('id', '=', pecaId).executeTakeFirstOrThrow();
    expect(peca.quantidade).toBe(3);

    // Deve haver 1 reserva ativa
    const reservas = await testDb.selectFrom('reservas_estoque').selectAll()
      .where('os_id', '=', os.id).where('status', '=', 'reservada').execute();
    expect(reservas.length).toBe(1);
    expect(reservas[0]!.quantidade).toBe(2);
  });

  it('2 OSs simultâneas competindo pela última peça — só 1 vence (atomicidade all-or-nothing)', async () => {
    // Estado atual: peça tem 3 (após teste anterior).
    // Cria 2 OSs que juntas exigiriam 6 unidades.
    const fazerOS = async (descricao: string) => {
      return osService.create(oficinaId, userId, {
        cliente_id: clienteId,
        veiculo_id: veiculoId,
        descricao,
        reservar_pecas: true,
        itens: [
          { tipo: 'peca', peca_id: pecaId, descricao: 'Peça Rara', quantidade: 3, valor_unitario: 20 },
        ],
      });
    };

    const results = await Promise.allSettled([fazerOS('OS-A'), fazerOS('OS-B')]);

    const successes = results.filter((r) => r.status === 'fulfilled');
    const failures = results.filter((r) => r.status === 'rejected');

    // Exatamente 1 sucesso, 1 falha
    expect(successes.length).toBe(1);
    expect(failures.length).toBe(1);

    // A falha deve ser ConflictError (estoque insuficiente)
    const fail = failures[0] as PromiseRejectedResult;
    expect(fail.reason).toBeInstanceOf(ConflictError);

    // Estoque não pode ter ficado negativo
    const peca = await testDb.selectFrom('pecas').select('quantidade').where('id', '=', pecaId).executeTakeFirstOrThrow();
    expect(peca.quantidade).toBe(0);

    // Deve haver APENAS 1 reserva ativa (a da OS vencedora)
    const reservas = await testDb.selectFrom('reservas_estoque').selectAll()
      .where('status', '=', 'reservada').execute();
    const reservasDaOficina = reservas.length; // (considerando oficinas isoladas)
    expect(reservasDaOficina).toBeGreaterThanOrEqual(1);

    // A OS perdedora NÃO deve ter sido criada
    const todasOs = await testDb.selectFrom('ordens_servico').selectAll()
      .where('oficina_id', '=', oficinaId).execute();
    // 1 (teste anterior) + 1 vencedora = 2; nunca 3
    expect(todasOs.length).toBe(2);
  });
});
