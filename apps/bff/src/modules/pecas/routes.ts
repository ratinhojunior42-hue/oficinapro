import type { FastifyInstance } from 'fastify';
import { parseOrThrow } from '../../utils/responses.js';
import { pecasService } from './service.js';
import {
  PecaCreateSchema,
  PecaUpdateSchema,
  PecaIdParam,
  PecaListQuery,
} from './schema.js';

export async function pecasRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', {
    schema: { tags: ['pecas'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const q = parseOrThrow(PecaListQuery, request.query);
    return pecasService.list(request.auth!.oficinaId, q);
  });

  app.get('/:id', {
    schema: { tags: ['pecas'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(PecaIdParam, request.params);
    return pecasService.getById(request.auth!.oficinaId, id);
  });

  app.post('/', {
    schema: { tags: ['pecas'], security: [{ bearerAuth: [] }] },
  }, async (request, reply) => {
    const input = parseOrThrow(PecaCreateSchema, request.body);
    const created = await pecasService.create(request.auth!.oficinaId, input);
    reply.code(201);
    return created;
  });

  app.patch('/:id', {
    schema: { tags: ['pecas'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(PecaIdParam, request.params);
    const input = parseOrThrow(PecaUpdateSchema, request.body);
    return pecasService.update(request.auth!.oficinaId, id, input);
  });

  app.delete('/:id', {
    schema: { tags: ['pecas'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(PecaIdParam, request.params);
    return pecasService.remove(request.auth!.oficinaId, id);
  });
}
