import type { FastifyInstance } from 'fastify';
import { parseOrThrow } from '../../utils/responses.js';
import { clientesService } from './service.js';
import {
  ClienteCreateSchema,
  ClienteUpdateSchema,
  ClienteIdParam,
  ClienteListQuery,
} from './schema.js';

export async function clientesRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', {
    schema: {
      tags: ['clientes'],
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          q: { type: 'string' },
          limit: { type: 'integer', minimum: 1, maximum: 200 },
          offset: { type: 'integer', minimum: 0 },
        },
      },
    },
  }, async (request) => {
    const query = parseOrThrow(ClienteListQuery, request.query);
    return clientesService.list(request.auth!.oficinaId, query);
  });

  app.get('/:id', {
    schema: {
      tags: ['clientes'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['id'],
        properties: { id: { type: 'string', format: 'uuid' } },
      },
    },
  }, async (request) => {
    const { id } = parseOrThrow(ClienteIdParam, request.params);
    return clientesService.getById(request.auth!.oficinaId, id);
  });

  app.post('/', {
    schema: {
      tags: ['clientes'],
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const input = parseOrThrow(ClienteCreateSchema, request.body);
    const created = await clientesService.create(request.auth!.oficinaId, input);
    reply.code(201);
    return created;
  });

  app.patch('/:id', {
    schema: {
      tags: ['clientes'],
      security: [{ bearerAuth: [] }],
    },
  }, async (request) => {
    const { id } = parseOrThrow(ClienteIdParam, request.params);
    const input = parseOrThrow(ClienteUpdateSchema, request.body);
    return clientesService.update(request.auth!.oficinaId, id, input);
  });

  app.delete('/:id', {
    schema: {
      tags: ['clientes'],
      security: [{ bearerAuth: [] }],
    },
  }, async (request) => {
    const { id } = parseOrThrow(ClienteIdParam, request.params);
    return clientesService.remove(request.auth!.oficinaId, id);
  });
}
