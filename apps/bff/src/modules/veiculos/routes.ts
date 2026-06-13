import type { FastifyInstance } from 'fastify';
import { parseOrThrow } from '../../utils/responses.js';
import { veiculosService } from './service.js';
import {
  VeiculoCreateSchema,
  VeiculoUpdateSchema,
  VeiculoIdParam,
  VeiculoListQuery,
} from './schema.js';

export async function veiculosRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', {
    schema: { tags: ['veiculos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const q = parseOrThrow(VeiculoListQuery, request.query);
    return veiculosService.list(request.auth!.oficinaId, q);
  });

  app.get('/:id', {
    schema: { tags: ['veiculos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(VeiculoIdParam, request.params);
    return veiculosService.getById(request.auth!.oficinaId, id);
  });

  app.get('/:id/historico', {
    schema: { tags: ['veiculos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(VeiculoIdParam, request.params);
    return veiculosService.getHistorico(request.auth!.oficinaId, id);
  });

  app.post('/', {
    schema: { tags: ['veiculos'], security: [{ bearerAuth: [] }] },
  }, async (request, reply) => {
    const input = parseOrThrow(VeiculoCreateSchema, request.body);
    const created = await veiculosService.create(request.auth!.oficinaId, input);
    reply.code(201);
    return created;
  });

  app.patch('/:id', {
    schema: { tags: ['veiculos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(VeiculoIdParam, request.params);
    const input = parseOrThrow(VeiculoUpdateSchema, request.body);
    return veiculosService.update(request.auth!.oficinaId, id, input);
  });

  app.delete('/:id', {
    schema: { tags: ['veiculos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(VeiculoIdParam, request.params);
    return veiculosService.remove(request.auth!.oficinaId, id);
  });
}
