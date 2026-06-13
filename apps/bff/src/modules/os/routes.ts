import type { FastifyInstance } from 'fastify';
import { parseOrThrow } from '../../utils/responses.js';
import { osService } from './service.js';
import {
  OsCreateSchema,
  OsUpdateSchema,
  OsTransitionSchema,
  OsConcluirSchema,
  OsIdParam,
  OsListQuery,
} from './schema.js';

export async function osRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', {
    schema: { tags: ['os'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const q = parseOrThrow(OsListQuery, request.query);
    return osService.list(request.auth!.oficinaId, q);
  });

  app.get('/:id', {
    schema: { tags: ['os'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(OsIdParam, request.params);
    return osService.getById(request.auth!.oficinaId, id);
  });

  app.post('/', {
    schema: { tags: ['os'], security: [{ bearerAuth: [] }] },
  }, async (request, reply) => {
    const input = parseOrThrow(OsCreateSchema, request.body);
    const created = await osService.create(request.auth!.oficinaId, request.auth!.uid, input);
    reply.code(201);
    return created;
  });

  app.patch('/:id', {
    schema: { tags: ['os'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(OsIdParam, request.params);
    const input = parseOrThrow(OsUpdateSchema, request.body);
    return osService.update(request.auth!.oficinaId, id, input);
  });

  app.patch('/:id/transition', {
    schema: { tags: ['os'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(OsIdParam, request.params);
    const input = parseOrThrow(OsTransitionSchema, request.body);
    return osService.transition(request.auth!.oficinaId, id, input);
  });

  app.post('/:id/concluir', {
    schema: { tags: ['os'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(OsIdParam, request.params);
    const input = parseOrThrow(OsConcluirSchema, request.body ?? {});
    return osService.concluir(request.auth!.oficinaId, request.auth!.uid, id, input);
  });
}
