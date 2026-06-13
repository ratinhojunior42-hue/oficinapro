import { db } from '../../db/kysely.js';
import { NotFoundError, ConflictError } from '../../utils/errors.js';
import { requireAdmin } from '../../middleware/auth.middleware.js';
import type { FastifyRequest } from 'fastify';
import type {
  OrcamentoCreateInput,
  OrcamentoAprovarInput,
} from './schema.js';

function randomCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export const orcamentosService = {
  async list(oficinaId: string, osId?: string) {
    let q = db
      .selectFrom('orcamentos')
      .selectAll()
      .where('oficina_id', '=', oficinaId)
      .orderBy('created_at', 'desc');
    if (osId) q = q.where('os_id', '=', osId);
    return q.execute();
  },

  async getById(oficinaId: string, id: string) {
    const orc = await db
      .selectFrom('orcamentos')
      .selectAll()
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!orc) throw new NotFoundError('Orçamento não encontrado');

    const itens = await db
      .selectFrom('orcamento_itens')
      .selectAll()
      .where('orcamento_id', '=', id)
      .execute();
    return { ...orc, itens };
  },

  async create(oficinaId: string, userId: string, input: OrcamentoCreateInput) {
    // Garante que a OS existe na oficina
    const os = await db
      .selectFrom('ordens_servico')
      .select('id')
      .where('id', '=', input.os_id)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!os) throw new NotFoundError('OS não encontrada nesta oficina');

    return db.transaction().execute(async (trx) => {
      // Determina a próxima versão para esta OS
      const last = await trx
        .selectFrom('orcamentos')
        .select(eb => eb.fn.max<number>('versao').as('v'))
        .where('os_id', '=', input.os_id)
        .executeTakeFirst();
      const versao = (last?.v ?? 0) + 1;

      const orc = await trx
        .insertInto('orcamentos')
        .values({
          oficina_id: oficinaId,
          os_id: input.os_id,
          versao,
          status: 'rascunho',
          created_by: userId,
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      for (const it of input.itens) {
        await trx
          .insertInto('orcamento_itens')
          .values({
            orcamento_id: orc.id,
            descricao: it.descricao,
            quantidade: String(it.quantidade),
            valor_unitario: String(it.valor_unitario),
          })
          .execute();
      }

      return orc.id;
    }).then(async (id) => this.getById(oficinaId, id));
  },

  /**
   * Cria uma nova versão de um orçamento (regra 6.8: "Edição pós-envio com
   * versionamento automático"). Copia os itens da versão anterior e marca
   * a anterior como 'expirado'.
   */
  async novaVersao(oficinaId: string, userId: string, id: string) {
    const anterior = await this.getById(oficinaId, id);
    if (anterior.status === 'aprovado') {
      throw new ConflictError('Não é possível criar nova versão de orçamento já aprovado');
    }

    return db.transaction().execute(async (trx) => {
      // Marca o anterior como expirado
      await trx
        .updateTable('orcamentos')
        .set({ status: 'expirado' })
        .where('id', '=', id)
        .execute();

      const novo = await trx
        .insertInto('orcamentos')
        .values({
          oficina_id: oficinaId,
          os_id: anterior.os_id,
          versao: anterior.versao + 1,
          status: 'rascunho',
          created_by: userId,
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      for (const it of anterior.itens) {
        await trx
          .insertInto('orcamento_itens')
          .values({
            orcamento_id: novo.id,
            descricao: it.descricao,
            quantidade: it.quantidade,
            valor_unitario: it.valor_unitario,
          })
          .execute();
      }

      return novo.id;
    }).then(async (newId) => this.getById(oficinaId, newId));
  },

  /**
   * Envia o orçamento ao cliente: gera código de validação e marca status='enviado'.
   * Em produção, esse código seria enviado via SMS/WhatsApp (Z-API).
   */
  async enviar(oficinaId: string, id: string) {
    const orc = await this.getById(oficinaId, id);
    if (!['rascunho', 'expirado'].includes(orc.status)) {
      throw new ConflictError(`Orçamento com status '${orc.status}' não pode ser enviado`);
    }
    const codigo = randomCode();
    const expira = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7); // 7 dias

    await db
      .updateTable('orcamentos')
      .set({ status: 'enviado', codigo_validacao: codigo, codigo_expira_em: expira })
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .execute();

    return this.getById(oficinaId, id);
  },

  /**
   * Aprova um orçamento via código. Pode ser chamado por admin (no painel)
   * ou pelo endpoint público (futuro, hoje exigimos JWT).
   */
  async aprovar(oficinaId: string, id: string, input: OrcamentoAprovarInput, request: FastifyRequest) {
    const orc = await this.getById(oficinaId, id);
    if (orc.status !== 'enviado') {
      throw new ConflictError('Apenas orçamentos enviados podem ser aprovados');
    }
    if (orc.codigo_validacao !== input.codigo) {
      throw new ConflictError('Código de validação inválido');
    }
    if (orc.codigo_expira_em && orc.codigo_expira_em < new Date()) {
      await db
        .updateTable('orcamentos')
        .set({ status: 'expirado' })
        .where('id', '=', id)
        .execute();
      throw new ConflictError('Código de validação expirado');
    }
    if (request.auth) requireAdmin(request);

    const ip = input.ip ?? request.ip ?? null;
    await db
      .updateTable('orcamentos')
      .set({
        status: 'aprovado',
        ip_aprovacao: ip,
        timestamp_aprovacao: new Date(),
      })
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .execute();

    return this.getById(oficinaId, id);
  },

  async rejeitar(oficinaId: string, id: string) {
    const orc = await this.getById(oficinaId, id);
    if (!['enviado', 'rascunho'].includes(orc.status)) {
      throw new ConflictError(`Orçamento com status '${orc.status}' não pode ser rejeitado`);
    }
    await db
      .updateTable('orcamentos')
      .set({ status: 'rejeitado' })
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .execute();
    return this.getById(oficinaId, id);
  },
};
