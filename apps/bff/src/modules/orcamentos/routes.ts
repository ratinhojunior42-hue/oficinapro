import type { FastifyInstance } from 'fastify';
import { parseOrThrow } from '../../utils/responses.js';
import { orcamentosService } from './service.js';
import {
  OrcamentoCreateSchema,
  OrcamentoAprovarSchema,
  OrcamentoIdParam,
} from './schema.js';
import { requireAdmin } from '../../middleware/auth.middleware.js';

export async function orcamentosRoutes(app: FastifyInstance): Promise<void> {
  // Lista/CRUD básico — apenas admin (regra 6.5.10)
  app.addHook('preHandler', async (request) => {
    requireAdmin(request);
  });

  app.get('/', {
    schema: { tags: ['orcamentos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const osId = (request.query as { os_id?: string }).os_id;
    return orcamentosService.list(request.auth!.oficinaId, osId);
  });

  app.get('/:id', {
    schema: { tags: ['orcamentos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(OrcamentoIdParam, request.params);
    return orcamentosService.getById(request.auth!.oficinaId, id);
  });

  app.post('/', {
    schema: { tags: ['orcamentos'], security: [{ bearerAuth: [] }] },
  }, async (request, reply) => {
    const input = parseOrThrow(OrcamentoCreateSchema, request.body);
    const created = await orcamentosService.create(request.auth!.oficinaId, request.auth!.uid, input);
    reply.code(201);
    return created;
  });

  app.post('/:id/versao', {
    schema: { tags: ['orcamentos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(OrcamentoIdParam, request.params);
    return orcamentosService.novaVersao(request.auth!.oficinaId, request.auth!.uid, id);
  });

  app.post('/:id/enviar', {
    schema: { tags: ['orcamentos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(OrcamentoIdParam, request.params);
    return orcamentosService.enviar(request.auth!.oficinaId, id);
  });

  app.post('/:id/aprovar', {
    schema: { tags: ['orcamentos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(OrcamentoIdParam, request.params);
    const input = parseOrThrow(OrcamentoAprovarSchema, request.body);
    return orcamentosService.aprovar(request.auth!.oficinaId, id, input, request);
  });

  app.post('/:id/rejeitar', {
    schema: { tags: ['orcamentos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(OrcamentoIdParam, request.params);
    return orcamentosService.rejeitar(request.auth!.oficinaId, id);
  });
}
