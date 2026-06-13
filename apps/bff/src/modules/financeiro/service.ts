import { db } from '../../db/kysely.js';
import { NotFoundError } from '../../utils/errors.js';
import type { LancamentoCreateInput, LancamentoListQueryInput } from './schema.js';

export const financeiroService = {
  async list(oficinaId: string, query: LancamentoListQueryInput) {
    let q = db
      .selectFrom('financeiro_lancamentos')
      .selectAll()
      .where('oficina_id', '=', oficinaId)
      .orderBy('data', 'desc')
      .limit(query.limit)
      .offset(query.offset);
    if (query.tipo) q = q.where('tipo', '=', query.tipo);
    if (query.os_id) q = q.where('os_id', '=', query.os_id);
    if (query.data_inicio) q = q.where('data', '>=', query.data_inicio);
    if (query.data_fim) q = q.where('data', '<=', query.data_fim);

    const items = await q.execute();

    // Resumo (total entradas / saídas / saldo) no período
    let rq = db
      .selectFrom('financeiro_lancamentos')
      .select([
        eb => eb.fn.sum<string>('valor').filterWhere('tipo', '=', 'entrada').as('total_entradas'),
        eb => eb.fn.sum<string>('valor').filterWhere('tipo', '=', 'saida').as('total_saidas'),
      ])
      .where('oficina_id', '=', oficinaId);
    if (query.data_inicio) rq = rq.where('data', '>=', query.data_inicio);
    if (query.data_fim) rq = rq.where('data', '<=', query.data_fim);
    const [resumo] = await rq.execute();
    const totalEntradas = Number(resumo?.total_entradas ?? 0);
    const totalSaidas = Number(resumo?.total_saidas ?? 0);

    return {
      items,
      resumo: {
        total_entradas: totalEntradas,
        total_saidas: totalSaidas,
        saldo: totalEntradas - totalSaidas,
      },
    };
  },

  async getById(oficinaId: string, id: string) {
    const row = await db
      .selectFrom('financeiro_lancamentos')
      .selectAll()
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!row) throw new NotFoundError('Lançamento não encontrado');
    return row;
  },

  async create(oficinaId: string, userId: string, input: LancamentoCreateInput) {
    return db
      .insertInto('financeiro_lancamentos')
      .values({
        oficina_id: oficinaId,
        tipo: input.tipo,
        categoria: input.categoria,
        descricao: input.descricao || null,
        valor: String(input.valor),
        data: input.data ?? new Date(),
        os_id: input.os_id ?? null,
        created_by: userId,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  },

  async remove(oficinaId: string, id: string) {
    const r = await db
      .deleteFrom('financeiro_lancamentos')
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!r.numDeletedRows) throw new NotFoundError('Lançamento não encontrado');
    return { id, deleted: true };
  },
};
