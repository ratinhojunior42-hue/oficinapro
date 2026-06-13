import type { FastifyInstance } from 'fastify';
import { parseOrThrow } from '../../utils/responses.js';
import { financeiroService } from './service.js';
import {
  LancamentoCreateSchema,
  LancamentoIdParam,
  LancamentoListQuery,
} from './schema.js';
import { requireAdmin } from '../../middleware/auth.middleware.js';

export async function financeiroRoutes(app: FastifyInstance): Promise<void> {
  // Operacional NÃO vê (regra 6.5.10)
  app.addHook('preHandler', async (request) => {
    requireAdmin(request);
  });

  app.get('/lancamentos', {
    schema: { tags: ['financeiro'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const q = parseOrThrow(LancamentoListQuery, request.query);
    return financeiroService.list(request.auth!.oficinaId, q);
  });

  app.get('/lancamentos/:id', {
    schema: { tags: ['financeiro'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(LancamentoIdParam, request.params);
    return financeiroService.getById(request.auth!.oficinaId, id);
  });

  app.post('/lancamentos', {
    schema: { tags: ['financeiro'], security: [{ bearerAuth: [] }] },
  }, async (request, reply) => {
    const input = parseOrThrow(LancamentoCreateSchema, request.body);
    const created = await financeiroService.create(request.auth!.oficinaId, request.auth!.uid, input);
    reply.code(201);
    return created;
  });

  app.delete('/lancamentos/:id', {
    schema: { tags: ['financeiro'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(LancamentoIdParam, request.params);
    return financeiroService.remove(request.auth!.oficinaId, id);
  });
}
