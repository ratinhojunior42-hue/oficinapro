import { db } from '../../db/kysely.js';
import { NotFoundError, ConflictError } from '../../utils/errors.js';
import type { ClienteCreateInput, ClienteUpdateInput, ClienteListQueryInput } from './schema.js';

export const clientesService = {
  async list(oficinaId: string, query: ClienteListQueryInput) {
    let q = db
      .selectFrom('clientes')
      .selectAll()
      .where('oficina_id', '=', oficinaId)
      .orderBy('nome', 'asc')
      .limit(query.limit)
      .offset(query.offset);

    if (query.q && query.q.trim().length > 0) {
      const term = `%${query.q.toLowerCase()}%`;
      q = q.where((eb) =>
        eb.or([
          eb('nome', 'ilike', term),
          eb('cpf_cnpj', 'ilike', term),
          eb('telefone', 'ilike', term),
          eb('whatsapp', 'ilike', term),
          eb('email', 'ilike', term),
        ]),
      );
    }

    const [items, [{ count }]] = await Promise.all([
      q.execute(),
      db
        .selectFrom('clientes')
        .select(eb => eb.fn.count<number>('id').as('count'))
        .where('oficina_id', '=', oficinaId)
        .execute(),
    ]);

    return { items, total: Number(count), limit: query.limit, offset: query.offset };
  },

  async getById(oficinaId: string, id: string) {
    const row = await db
      .selectFrom('clientes')
      .selectAll()
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!row) throw new NotFoundError('Cliente não encontrado');
    return row;
  },

  async create(oficinaId: string, input: ClienteCreateInput) {
    // Normaliza strings vazias em null para campos opcionais
    const payload = {
      oficina_id: oficinaId,
      nome: input.nome,
      cpf_cnpj: input.cpf_cnpj || null,
      telefone: input.telefone || null,
      whatsapp: input.whatsapp || null,
      email: input.email || null,
      endereco: input.endereco || null,
      lgpd_consentimento: input.lgpd_consentimento,
      lgpd_consentimento_data: input.lgpd_consentimento && input.lgpd_consentimento_data
        ? new Date(input.lgpd_consentimento_data)
        : input.lgpd_consentimento
          ? new Date()
          : null,
      observacoes: input.observacoes || null,
    };

    try {
      const row = await db
        .insertInto('clientes')
        .values(payload)
        .returningAll()
        .executeTakeFirstOrThrow();
      return row;
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === '23505') {
        throw new ConflictError('Já existe um cliente com este CPF/CNPJ nesta oficina');
      }
      throw err;
    }
  },

  async update(oficinaId: string, id: string, input: ClienteUpdateInput) {
    // Garante existência + ownership
    await this.getById(oficinaId, id);

    const payload: Record<string, unknown> = {};
    if (input.nome !== undefined) payload.nome = input.nome;
    if (input.cpf_cnpj !== undefined) payload.cpf_cnpj = input.cpf_cnpj || null;
    if (input.telefone !== undefined) payload.telefone = input.telefone || null;
    if (input.whatsapp !== undefined) payload.whatsapp = input.whatsapp || null;
    if (input.email !== undefined) payload.email = input.email || null;
    if (input.endereco !== undefined) payload.endereco = input.endereco || null;
    if (input.lgpd_consentimento !== undefined) {
      payload.lgpd_consentimento = input.lgpd_consentimento;
      payload.lgpd_consentimento_data = input.lgpd_consentimento
        ? (input.lgpd_consentimento_data ? new Date(input.lgpd_consentimento_data) : new Date())
        : null;
    }
    if (input.observacoes !== undefined) payload.observacoes = input.observacoes || null;

    if (Object.keys(payload).length === 0) {
      return this.getById(oficinaId, id);
    }

    const row = await db
      .updateTable('clientes')
      .set(payload)
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .returningAll()
      .executeTakeFirstOrThrow();
    return row;
  },

  async remove(oficinaId: string, id: string) {
    const result = await db
      .deleteFrom('clientes')
      .where('id', '=', id)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!result.numDeletedRows) {
      throw new NotFoundError('Cliente não encontrado');
    }
    return { id, deleted: true };
  },
};
