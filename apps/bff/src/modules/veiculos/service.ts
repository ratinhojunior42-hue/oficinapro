import { db } from '../../db/kysely.js';
import { NotFoundError, ConflictError } from '../../utils/errors.js';
import type {
  VeiculoCreateInput,
  VeiculoUpdateInput,
  VeiculoListQueryInput,
} from './schema.js';

export const veiculosService = {
  async list(oficinaId: string, query: VeiculoListQueryInput) {
    let q = db
      .selectFrom('veiculos')
      .innerJoin('clientes as c', 'c.id', 'veiculos.cliente_id_atual')
      .select([
        'veiculos.id',
        'veiculos.oficina_id',
        'veiculos.cliente_id_atual',
        'veiculos.placa',
        'veiculos.marca',
        'veiculos.modelo',
        'veiculos.ano',
        'veiculos.cor',
        'veiculos.chassi',
        'veiculos.observacoes',
        'veiculos.created_at',
        'veiculos.updated_at',
        'c.nome as cliente_nome',
      ])
      .where('veiculos.oficina_id', '=', oficinaId)
      .orderBy('veiculos.placa', 'asc')
      .limit(query.limit)
      .offset(query.offset);

    if (query.cliente_id) {
      q = q.where('veiculos.cliente_id_atual', '=', query.cliente_id);
    }
    if (query.q && query.q.trim().length > 0) {
      const term = `%${query.q.toLowerCase()}%`;
      q = q.where((eb) =>
        eb.or([
          eb('veiculos.placa', 'ilike', term),
          eb('veiculos.marca', 'ilike', term),
          eb('veiculos.modelo', 'ilike', term),
          eb('veiculos.chassi', 'ilike', term),
          eb('c.nome', 'ilike', term),
        ]),
      );
    }

    const items = await q.execute();
    return { items, limit: query.limit, offset: query.offset };
  },

  async getById(oficinaId: string, id: string) {
    const row = await db
      .selectFrom('veiculos')
      .innerJoin('clientes as c', 'c.id', 'veiculos.cliente_id_atual')
      .select([
        'veiculos.id',
        'veiculos.oficina_id',
        'veiculos.cliente_id_atual',
        'veiculos.placa',
        'veiculos.marca',
        'veiculos.modelo',
        'veiculos.ano',
        'veiculos.cor',
        'veiculos.chassi',
        'veiculos.observacoes',
        'veiculos.created_at',
        'veiculos.updated_at',
        'c.nome as cliente_nome',
      ])
      .where('veiculos.id', '=', id)
      .where('veiculos.oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!row) throw new NotFoundError('Veículo não encontrado');
    return row;
  },

  async getHistorico(oficinaId: string, veiculoId: string) {
    // Garante que o veículo pertence à oficina
    await this.getById(oficinaId, veiculoId);
    return db
      .selectFrom('veiculo_historico_proprietarios as h')
      .innerJoin('clientes as c', 'c.id', 'h.cliente_id')
      .select([
        'h.id',
        'h.veiculo_id',
        'h.cliente_id',
        'h.data_inicio',
        'h.data_fim',
        'h.observacoes',
        'c.nome as cliente_nome',
      ])
      .where('h.veiculo_id', '=', veiculoId)
      .orderBy('h.data_inicio', 'desc')
      .execute();
  },

  async create(oficinaId: string, input: VeiculoCreateInput) {
    // Garante que o cliente pertence à mesma oficina
    const cliente = await db
      .selectFrom('clientes')
      .select('id')
      .where('id', '=', input.cliente_id_atual)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!cliente) {
      throw new NotFoundError('Cliente informado não pertence à sua oficina');
    }

    try {
      const row = await db
        .insertInto('veiculos')
        .values({
          oficina_id: oficinaId,
          cliente_id_atual: input.cliente_id_atual,
          placa: input.placa.toUpperCase(),
          marca: input.marca || null,
          modelo: input.modelo || null,
          ano: input.ano ?? null,
          cor: input.cor || null,
          chassi: input.chassi || null,
          observacoes: input.observacoes || null,
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      return row;
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === '23505') {
        throw new ConflictError('Já existe um veículo com esta placa nesta oficina');
      }
      throw err;
    }
  },

  async update(oficinaId: string, id: string, input: VeiculoUpdateInput) {
    await this.getById(oficinaId, id);

    const payload: Record<string, unknown> = {};
    if (input.cliente_id_atual !== undefined) {
      const novo = await db
        .selectFrom('clientes')
        .select('id')
        .where('id', '=', input.cliente_id_atual)
        .where('oficina_id', '=', oficinaId)
        .executeTakeFirst();
      if (!novo) {
        throw new NotFoundError('Novo cliente não pertence à sua oficina');
      }
      payload.cliente_id_atual = input.cliente_id_atual;
    }
    if (input.placa !== undefined) payload.placa = input.placa.toUpperCase();
    if (input.marca !== undefined) payload.marca = input.marca || null;
    if (input.modelo !== undefined) payload.modelo = input.modelo || null;
    if (input.ano !== undefined) payload.ano = input.ano ?? null;
    if (input.cor !== undefined) payload.cor = input.cor || null;
    if (input.chassi !== undefined) payload.chassi = input.chassi || null;
    if (input.observacoes !== undefined) payload.observacoes = input.observacoes || null;

    if (Object.keys(payload).length === 0) {
      return this.getById(oficinaId, id);
    }

    try {
      return await db
        .updateTable('veiculos')
        .set(payload)
        .where('id', '=', id)
        .where('oficina_id', '=', oficinaId)
        .returningAll()
        .executeTakeFirstOrThrow();
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === '23505') {
        throw new ConflictError('Já existe um veículo com esta placa nesta oficina');
      }
      throw err;
    }
  },

  async remove(oficinaId: string, id: string) {
    const result = await db
      .deleteFrom('veiculos')
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!result.numDeletedRows) {
      throw new NotFoundError('Veículo não encontrado');
    }
    return { id, deleted: true };
  },
};
