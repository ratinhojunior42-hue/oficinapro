/**
 * Service de Ordens de Serviço.
 *
 * Implementa a regra CRÍTICA 6.6.3 (atomicidade de reservas):
 *  - Ao criar OS com itens do tipo 'peca' e reservar_pecas=true, todas as
 *    reservas são feitas em UMA ÚNICA transação Postgres. Se QUALQUER peça
 *    falhar (quantidade insuficiente, peça inexistente, etc.), NENHUMA
 *    reserva é feita (rollback all-or-nothing).
 *  - Ao transicionar para 'concluida', o estoque é decrementado (também em
 *    transação) e um lançamento financeiro é gerado.
 */
import { db } from '../../db/kysely.js';
import { NotFoundError, ConflictError, ValidationError } from '../../utils/errors.js';
import { assertTransition } from './state-machine.js';
import type {
  OsCreateInput,
  OsUpdateInput,
  OsTransitionInput,
  OsConcluirInput,
  OsListQueryInput,
  OsItemInput,
} from './schema.js';
import type { OsStatus } from '../../db/types.js';
import type { Transaction } from 'kysely';

export const osService = {
  async list(oficinaId: string, query: OsListQueryInput) {
    let q = db
      .selectFrom('ordens_servico as os')
      .innerJoin('clientes as c', 'c.id', 'os.cliente_id')
      .innerJoin('veiculos as v', 'v.id', 'os.veiculo_id')
      .select([
        'os.id',
        'os.oficina_id',
        'os.cliente_id',
        'os.veiculo_id',
        'os.status',
        'os.descricao',
        'os.data_abertura',
        'os.data_aprovacao',
        'os.data_conclusao',
        'os.valor_total',
        'os.desconto',
        'os.desconto_observacao',
        'os.forma_pagamento',
        'os.created_by',
        'os.created_at',
        'os.updated_at',
        'c.nome as cliente_nome',
        'v.placa as veiculo_placa',
        'v.marca as veiculo_marca',
        'v.modelo as veiculo_modelo',
      ])
      .where('os.oficina_id', '=', oficinaId)
      .orderBy('os.data_abertura', 'desc')
      .limit(query.limit)
      .offset(query.offset);

    if (query.status) q = q.where('os.status', '=', query.status);
    if (query.cliente_id) q = q.where('os.cliente_id', '=', query.cliente_id);
    if (query.veiculo_id) q = q.where('os.veiculo_id', '=', query.veiculo_id);

    return q.execute();
  },

  async getById(oficinaId: string, id: string) {
    const os = await db
      .selectFrom('ordens_servico as os')
      .innerJoin('clientes as c', 'c.id', 'os.cliente_id')
      .innerJoin('veiculos as v', 'v.id', 'os.veiculo_id')
      .select([
        'os.id',
        'os.oficina_id',
        'os.cliente_id',
        'os.veiculo_id',
        'os.status',
        'os.descricao',
        'os.data_abertura',
        'os.data_aprovacao',
        'os.data_conclusao',
        'os.valor_total',
        'os.desconto',
        'os.desconto_observacao',
        'os.forma_pagamento',
        'os.created_by',
        'os.created_at',
        'os.updated_at',
        'c.nome as cliente_nome',
        'v.placa as veiculo_placa',
        'v.marca as veiculo_marca',
        'v.modelo as veiculo_modelo',
      ])
      .where('os.id', '=', id)
      .where('os.oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!os) throw new NotFoundError('Ordem de serviço não encontrada');

    const [itens, timeline, reservas] = await Promise.all([
      db.selectFrom('os_itens').selectAll().where('os_id', '=', id).orderBy('created_at' as never, 'asc').execute().catch(() => []),
      db.selectFrom('os_timeline').selectAll().where('os_id', '=', id).orderBy('created_at', 'desc').execute(),
      db.selectFrom('reservas_estoque').selectAll().where('os_id', '=', id).execute(),
    ]);
    return { ...os, itens, timeline, reservas };
  },

  /**
   * Cria uma OS. Se `reservar_pecas=true`, faz a reserva atômica de TODAS
   * as peças em uma transação.
   */
  async create(oficinaId: string, userId: string, input: OsCreateInput) {
    // 1) Validar que cliente/veículo pertencem à oficina
    const [cliente, veiculo] = await Promise.all([
      db.selectFrom('clientes').select('id')
        .where('id', '=', input.cliente_id)
        .where('oficina_id', '=', oficinaId).executeTakeFirst(),
      db.selectFrom('veiculos').select(['id', 'cliente_id_atual'])
        .where('id', '=', input.veiculo_id)
        .where('oficina_id', '=', oficinaId).executeTakeFirst(),
    ]);
    if (!cliente) throw new NotFoundError('Cliente não pertence à sua oficina');
    if (!veiculo) throw new NotFoundError('Veículo não pertence à sua oficina');

    // 2) Validar itens de peça
    const pecaItens = (input.itens ?? []).filter((i) => i.tipo === 'peca');
    for (const it of pecaItens) {
      if (!it.peca_id) {
        throw new ValidationError('Item do tipo peca precisa de peca_id', { item: it });
      }
    }

    // 3) Iniciar transação: cria OS, itens, e (se aplicável) reservas atômicas
    return db.transaction().execute(async (trx) => {
      const valorTotal = (input.itens ?? []).reduce(
        (acc, it) => acc + Number(it.quantidade) * Number(it.valor_unitario),
        0,
      );

      const os = await trx
        .insertInto('ordens_servico')
        .values({
          oficina_id: oficinaId,
          cliente_id: input.cliente_id,
          veiculo_id: input.veiculo_id,
          status: 'orcamento',
          descricao: input.descricao || null,
          valor_total: String(valorTotal),
          created_by: userId,
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      // Insere os itens
      for (const it of input.itens ?? []) {
        await trx
          .insertInto('os_itens')
          .values({
            os_id: os.id,
            tipo: it.tipo,
            peca_id: it.tipo === 'peca' ? (it.peca_id as string) : null,
            descricao: it.descricao,
            quantidade: String(it.quantidade),
            valor_unitario: String(it.valor_unitario),
          })
          .execute();
      }

      // 4) Reservas atômicas (se houver peças)
      if (input.reservar_pecas && pecaItens.length > 0) {
        await reservePecasAtomically(trx, oficinaId, os.id, pecaItens);
      }

      return os.id;
    }).then(async (id) => this.getById(oficinaId, id));
  },

  async update(oficinaId: string, id: string, input: OsUpdateInput) {
    const os = await this.getById(oficinaId, id);
    if (['concluida', 'cancelada'].includes(os.status)) {
      throw new ConflictError(`Não é possível editar uma OS ${os.status}`);
    }

    return db.transaction().execute(async (trx) => {
      const payload: Record<string, unknown> = {};
      if (input.descricao !== undefined) payload.descricao = input.descricao;
      if (input.desconto !== undefined) payload.desconto = String(input.desconto);
      if (input.desconto_observacao !== undefined) payload.desconto_observacao = input.desconto_observacao;
      if (input.forma_pagamento !== undefined) payload.forma_pagamento = input.forma_pagamento;

      if (input.itens !== undefined) {
        // Substitui os itens: remove antigos, recria
        await trx.deleteFrom('os_itens').where('os_id', '=', id).execute();
        for (const it of input.itens) {
          await trx.insertInto('os_itens').values({
            os_id: id,
            tipo: it.tipo,
            peca_id: it.tipo === 'peca' ? (it.peca_id as string) : null,
            descricao: it.descricao,
            quantidade: String(it.quantidade),
            valor_unitario: String(it.valor_unitario),
          }).execute();
        }
        const valorTotal = input.itens.reduce(
          (acc, it) => acc + Number(it.quantidade) * Number(it.valor_unitario),
          0,
        );
        payload.valor_total = String(valorTotal);
      }

      if (Object.keys(payload).length > 0) {
        await trx.updateTable('ordens_servico')
          .set(payload)
          .where('id', '=', id)
          .where('oficina_id', '=', oficinaId)
          .execute();
      }

      return id;
    }).then(async () => this.getById(oficinaId, id));
  },

  /**
   * Transição de estado. Não aplica regras de efeito colateral além de
   * atualizar status e campos derivados (data_aprovacao, data_conclusao).
   * Para concluir com baixa de estoque + financeiro, use `concluir`.
   */
  async transition(oficinaId: string, id: string, input: OsTransitionInput) {
    const os = await this.getById(oficinaId, id);
    assertTransition(os.status as OsStatus, input.status);

    return db.transaction().execute(async (trx) => {
      const patch: Record<string, unknown> = { status: input.status };
      if (input.status === 'aprovada' && !os.data_aprovacao) {
        patch.data_aprovacao = new Date();
      }
      await trx.updateTable('ordens_servico')
        .set(patch)
        .where('id', '=', id)
        .where('oficina_id', '=', oficinaId)
        .execute();
      return id;
    }).then(async () => this.getById(oficinaId, id));
  },

  /**
   * Conclui a OS:
   *   - Decrementa o estoque de TODAS as peças reservadas em uma transação.
   *   - Marca reservas como 'confirmada'.
   *   - Gera um lançamento financeiro de entrada.
   *   - Marca data_conclusao e status='concluida'.
   */
  async concluir(oficinaId: string, userId: string, id: string, input: OsConcluirInput) {
    const os = await this.getById(oficinaId, id);

    // Permitir concluir a partir de em_andamento ou aguardando_pecas ou aguardando_retirada
    if (os.status === 'concluida' || os.status === 'cancelada') {
      throw new ConflictError(`OS já está ${os.status}`);
    }
    if (os.status === 'orcamento') {
      throw new ConflictError('OS ainda está em orçamento — aprove-a antes de concluir');
    }

    return db.transaction().execute(async (trx) => {
      // 1) Pega reservas ativas
      const reservas = await trx
        .selectFrom('reservas_estoque')
        .selectAll()
        .where('os_id', '=', id)
        .where('status', '=', 'reservada')
        .execute();

      // 2) Para cada reserva, decrementa o estoque (atômico)
      for (const r of reservas) {
        const peca = await trx
          .selectFrom('pecas')
          .select(['id', 'quantidade'])
          .where('id', '=', r.peca_id)
          .where('oficina_id', '=', oficinaId)
          .executeTakeFirst();
        if (!peca) {
          throw new NotFoundError(`Peça ${r.peca_id} da reserva não encontrada`);
        }
        if (peca.quantidade < r.quantidade) {
          throw new ConflictError(
            `Estoque insuficiente para peça ${r.peca_id} (disp: ${peca.quantidade}, necessário: ${r.quantidade})`,
            { peca_id: r.peca_id, disponivel: peca.quantidade, necessario: r.quantidade },
          );
        }
        await trx
          .updateTable('pecas')
          .set({ quantidade: peca.quantidade - r.quantidade })
          .where('id', '=', r.peca_id)
          .where('oficina_id', '=', oficinaId)
          .execute();
      }

      // 3) Marca reservas como 'confirmada'
      if (reservas.length > 0) {
        await trx
          .updateTable('reservas_estoque')
          .set({ status: 'confirmada' })
          .where('os_id', '=', id)
          .where('status', '=', 'reservada')
          .execute();
      }

      // 4) Marca OS como concluída
      const valorFinal = Math.max(
        0,
        Number(os.valor_total) - Number(os.desconto || 0),
      );
      const formaPagamento = input.forma_pagamento ?? os.forma_pagamento ?? 'outro';

      await trx
        .updateTable('ordens_servico')
        .set({
          status: 'concluida',
          data_conclusao: new Date(),
          forma_pagamento: formaPagamento,
        })
        .where('id', '=', id)
        .where('oficina_id', '=', oficinaId)
        .execute();

      // 5) Lançamento financeiro (entrada)
      await trx
        .insertInto('financeiro_lancamentos')
        .values({
          oficina_id: oficinaId,
          tipo: 'entrada',
          categoria: 'ordem_servico',
          descricao: `OS #${id.substring(0, 8)} — ${os.cliente_nome ?? ''}`.trim(),
          valor: String(valorFinal),
          data: new Date(),
          os_id: id,
          created_by: userId,
        })
        .execute();

      return id;
    }).then(async () => this.getById(oficinaId, id));
  },
};

// ============================================================================
// Helper atômico: reserva múltiplas peças em uma única transação
// ============================================================================
async function reservePecasAtomically(
  trx: Transaction<any>,
  oficinaId: string,
  osId: string,
  itens: OsItemInput[],
): Promise<void> {
  // Soma quantidades por peca_id (caso o mesmo item apareça em mais de uma linha)
  const aggregated = new Map<string, number>();
  for (const it of itens) {
    if (!it.peca_id) continue;
    aggregated.set(it.peca_id, (aggregated.get(it.peca_id) ?? 0) + Number(it.quantidade));
  }

  // 1) Verifica TODAS as peças primeiro (early-fail sem mudanças)
  for (const [pecaId, qty] of aggregated) {
    const peca = await trx
      .selectFrom('pecas')
      .select(['id', 'quantidade', 'descricao'])
      .where('id', '=', pecaId)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!peca) {
      throw new NotFoundError(`Peça ${pecaId} não encontrada`);
    }
    if (peca.quantidade < qty) {
      throw new ConflictError(
        `Estoque insuficiente para ${peca.descricao} (disp: ${peca.quantidade}, necessário: ${qty})`,
        { peca_id: pecaId, disponivel: peca.quantidade, necessario: qty },
      );
    }
  }

  // 2) Decrementa estoque e cria reservas (se QUALQUER falhar, tudo é revertido)
  for (const [pecaId, qty] of aggregated) {
    // Decrementa quantidade imediatamente (reservas reduzem o disponível)
    const updated = await trx
      .updateTable('pecas')
      .set(eb => ({ quantidade: eb('quantidade', '-', qty) }))
      .where('id', '=', pecaId)
      .where('oficina_id', '=', oficinaId)
      .where(eb => eb('quantidade', '>=', qty))
      .executeTakeFirst();
    if (!updated.numUpdatedRows) {
      throw new ConflictError(
        `Concorrência detectada na peça ${pecaId} — tente novamente`,
        { peca_id: pecaId, necessario: qty },
      );
    }

    // Cria a reserva ativa
    await trx
      .insertInto('reservas_estoque')
      .values({
        peca_id: pecaId,
        os_id: osId,
        quantidade: qty,
        status: 'reservada',
      })
      .execute();
  }
}
