import type { FastifyInstance } from 'fastify';
import { parseOrThrow } from '../../utils/responses.js';
import { approvalQueueService } from './service.js';
import {
  ApprovalCreateSchema,
  ApprovalDecisionSchema,
  ApprovalIdParam,
  ApprovalListQuery,
} from './schema.js';
import { requireAdmin } from '../../middleware/auth.middleware.js';

export async function approvalQueueRoutes(app: FastifyInstance): Promise<void> {
  // Fila de aprovações é restrita a admin
  app.addHook('preHandler', async (request) => {
    requireAdmin(request);
  });

  app.get('/', {
    schema: { tags: ['approval-queue'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const q = parseOrThrow(ApprovalListQuery, request.query);
    return approvalQueueService.list(request.auth!.oficinaId, q);
  });

  app.get('/:id', {
    schema: { tags: ['approval-queue'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(ApprovalIdParam, request.params);
    return approvalQueueService.getById(request.auth!.oficinaId, id);
  });

  app.post('/', {
    schema: { tags: ['approval-queue'], security: [{ bearerAuth: [] }] },
  }, async (request, reply) => {
    const input = parseOrThrow(ApprovalCreateSchema, request.body);
    const created = await approvalQueueService.create(request.auth!.oficinaId, input);
    reply.code(201);
    return created;
  });

  app.post('/:id/decidir', {
    schema: { tags: ['approval-queue'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(ApprovalIdParam, request.params);
    const { decisao } = parseOrThrow(ApprovalDecisionSchema, request.body);
    return approvalQueueService.decidir(request.auth!.oficinaId, request.auth!.uid, id, decisao);
  });
}
