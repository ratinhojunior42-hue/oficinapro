import { db } from '../../db/kysely.js';
import { NotFoundError } from '../../utils/errors.js';
import type {
  AgendamentoCreateInput,
  AgendamentoUpdateInput,
  AgendamentoListQueryInput,
} from './schema.js';

export const agendamentosService = {
  async list(oficinaId: string, query: AgendamentoListQueryInput) {
    let q = db
      .selectFrom('agendamentos')
      .selectAll()
      .where('oficina_id', '=', oficinaId)
      .orderBy('data_hora', 'asc')
      .limit(query.limit)
      .offset(query.offset);
    if (query.cliente_id) q = q.where('cliente_id', '=', query.cliente_id);
    if (query.mecanico_id) q = q.where('mecanico_id', '=', query.mecanico_id);
    if (query.data_inicio) q = q.where('data_hora', '>=', query.data_inicio);
    if (query.data_fim) q = q.where('data_hora', '<=', query.data_fim);
    return q.execute();
  },

  async getById(oficinaId: string, id: string) {
    const row = await db
      .selectFrom('agendamentos')
      .selectAll()
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!row) throw new NotFoundError('Agendamento não encontrado');
    return row;
  },

  async create(oficinaId: string, input: AgendamentoCreateInput) {
    // Verifica que cliente está na oficina
    const c = await db.selectFrom('clientes').select('id')
      .where('id', '=', input.cliente_id)
      .where('oficina_id', '=', oficinaId).executeTakeFirst();
    if (!c) throw new NotFoundError('Cliente não pertence à sua oficina');

    return db.insertInto('agendamentos').values({
      oficina_id: oficinaId,
      cliente_id: input.cliente_id,
      veiculo_id: input.veiculo_id ?? null,
      mecanico_id: input.mecanico_id ?? null,
      servico_descricao: input.servico_descricao,
      data_hora: new Date(input.data_hora),
      duracao_minutos: input.duracao_minutos,
      status: input.status,
      observacoes: input.observacoes ?? null,
    }).returningAll().executeTakeFirstOrThrow();
  },

  async update(oficinaId: string, id: string, input: AgendamentoUpdateInput) {
    await this.getById(oficinaId, id);
    const payload: Record<string, unknown> = {};
    if (input.cliente_id !== undefined) payload.cliente_id = input.cliente_id;
    if (input.veiculo_id !== undefined) payload.veiculo_id = input.veiculo_id ?? null;
    if (input.mecanico_id !== undefined) payload.mecanico_id = input.mecanico_id ?? null;
    if (input.servico_descricao !== undefined) payload.servico_descricao = input.servico_descricao;
    if (input.data_hora !== undefined) payload.data_hora = new Date(input.data_hora);
    if (input.duracao_minutos !== undefined) payload.duracao_minutos = input.duracao_minutos;
    if (input.status !== undefined) payload.status = input.status;
    if (input.observacoes !== undefined) payload.observacoes = input.observacoes ?? null;

    if (Object.keys(payload).length === 0) {
      return this.getById(oficinaId, id);
    }
    return db.updateTable('agendamentos').set(payload)
      .where('id', '=', id).where('oficina_id', '=', oficinaId)
      .returningAll().executeTakeFirstOrThrow();
  },

  async remove(oficinaId: string, id: string) {
    const r = await db.deleteFrom('agendamentos')
      .where('id', '=', id).where('oficina_id', '=', oficinaId).executeTakeFirst();
    if (!r.numDeletedRows) throw new NotFoundError('Agendamento não encontrado');
    return { id, deleted: true };
  },
};
