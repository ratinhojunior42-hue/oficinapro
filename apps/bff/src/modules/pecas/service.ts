import { db } from '../../db/kysely.js';
import { NotFoundError, ConflictError } from '../../utils/errors.js';
import type { PecaCreateInput, PecaUpdateInput, PecaListQueryInput } from './schema.js';

export const pecasService = {
  async list(oficinaId: string, query: PecaListQueryInput) {
    let q = db
      .selectFrom('pecas')
      .selectAll()
      .where('oficina_id', '=', oficinaId)
      .orderBy('descricao', 'asc')
      .limit(query.limit)
      .offset(query.offset);

    if (query.q && query.q.trim().length > 0) {
      const term = `%${query.q.toLowerCase()}%`;
      q = q.where((eb) =>
        eb.or([eb('codigo', 'ilike', term), eb('descricao', 'ilike', term)]),
      );
    }
    if (query.estoque_baixo) {
      q = q.where(eb => eb('quantidade', '<=', eb.ref('estoque_minimo')));
    }

    return q.execute();
  },

  async getById(oficinaId: string, id: string) {
    const row = await db
      .selectFrom('pecas')
      .selectAll()
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!row) throw new NotFoundError('Peça não encontrada');
    return row;
  },

  async create(oficinaId: string, input: PecaCreateInput) {
    try {
      return await db
        .insertInto('pecas')
        .values({
          oficina_id: oficinaId,
          codigo: input.codigo,
          descricao: input.descricao,
          quantidade: input.quantidade,
          estoque_minimo: input.estoque_minimo,
          custo: String(input.custo),
          preco_venda: String(input.preco_venda),
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === '23505') {
        throw new ConflictError('Já existe uma peça com este código nesta oficina');
      }
      throw err;
    }
  },

  async update(oficinaId: string, id: string, input: PecaUpdateInput) {
    await this.getById(oficinaId, id);

    const payload: Record<string, unknown> = {};
    if (input.codigo !== undefined) payload.codigo = input.codigo;
    if (input.descricao !== undefined) payload.descricao = input.descricao;
    if (input.quantidade !== undefined) payload.quantidade = input.quantidade;
    if (input.estoque_minimo !== undefined) payload.estoque_minimo = input.estoque_minimo;
    if (input.custo !== undefined) payload.custo = String(input.custo);
    if (input.preco_venda !== undefined) payload.preco_venda = String(input.preco_venda);

    if (Object.keys(payload).length === 0) {
      return this.getById(oficinaId, id);
    }

    try {
      return await db
        .updateTable('pecas')
        .set(payload)
        .where('id', '=', id)
        .where('oficina_id', '=', oficinaId)
        .returningAll()
        .executeTakeFirstOrThrow();
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === '23505') {
        throw new ConflictError('Já existe uma peça com este código nesta oficina');
      }
      throw err;
    }
  },

  async remove(oficinaId: string, id: string) {
    const result = await db
      .deleteFrom('pecas')
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!result.numDeletedRows) {
      throw new NotFoundError('Peça não encontrada');
    }
    return { id, deleted: true };
  },
};
