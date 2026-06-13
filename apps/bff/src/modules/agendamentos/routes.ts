import type { FastifyInstance } from 'fastify';
import { parseOrThrow } from '../../utils/responses.js';
import { agendamentosService } from './service.js';
import {
  AgendamentoCreateSchema,
  AgendamentoUpdateSchema,
  AgendamentoIdParam,
  AgendamentoListQuery,
} from './schema.js';

export async function agendamentosRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', {
    schema: { tags: ['agendamentos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const q = parseOrThrow(AgendamentoListQuery, request.query);
    return agendamentosService.list(request.auth!.oficinaId, q);
  });

  app.get('/:id', {
    schema: { tags: ['agendamentos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(AgendamentoIdParam, request.params);
    return agendamentosService.getById(request.auth!.oficinaId, id);
  });

  app.post('/', {
    schema: { tags: ['agendamentos'], security: [{ bearerAuth: [] }] },
  }, async (request, reply) => {
    const input = parseOrThrow(AgendamentoCreateSchema, request.body);
    const created = await agendamentosService.create(request.auth!.oficinaId, input);
    reply.code(201);
    return created;
  });

  app.patch('/:id', {
    schema: { tags: ['agendamentos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(AgendamentoIdParam, request.params);
    const input = parseOrThrow(AgendamentoUpdateSchema, request.body);
    return agendamentosService.update(request.auth!.oficinaId, id, input);
  });

  app.delete('/:id', {
    schema: { tags: ['agendamentos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(AgendamentoIdParam, request.params);
    return agendamentosService.remove(request.auth!.oficinaId, id);
  });
}
