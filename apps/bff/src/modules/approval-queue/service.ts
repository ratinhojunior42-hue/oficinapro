import { db } from '../../db/kysely.js';
import { NotFoundError, ConflictError } from '../../utils/errors.js';
import type { ApprovalCreateInput, ApprovalListQueryInput } from './schema.js';

export const approvalQueueService = {
  async list(oficinaId: string, query: ApprovalListQueryInput) {
    let q = db
      .selectFrom('approval_queue')
      .selectAll()
      .where('oficina_id', '=', oficinaId)
      .orderBy('created_at', 'desc')
      .limit(query.limit)
      .offset(query.offset);
    if (query.status) q = q.where('status', '=', query.status);
    if (query.agente) q = q.where('agente', '=', query.agente);
    return q.execute();
  },

  async getById(oficinaId: string, id: string) {
    const row = await db
      .selectFrom('approval_queue')
      .selectAll()
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!row) throw new NotFoundError('Item da fila não encontrado');
    return row;
  },

  async create(oficinaId: string, input: ApprovalCreateInput) {
    return db
      .insertInto('approval_queue')
      .values({
        oficina_id: oficinaId,
        agente: input.agente,
        acao: input.acao,
        payload: input.payload,
        status: 'pendente',
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  },

  async decidir(oficinaId: string, userId: string, id: string, decisao: 'aprovar' | 'rejeitar') {
    const item = await this.getById(oficinaId, id);
    if (item.status !== 'pendente') {
      throw new ConflictError(`Item já decidido (${item.status})`);
    }
    const novoStatus = decisao === 'aprovar' ? 'aprovado' : 'rejeitado';
    return db
      .updateTable('approval_queue')
      .set({ status: novoStatus, decidido_por: userId, decidido_em: new Date() })
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .returningAll()
      .executeTakeFirstOrThrow();
  },
};
