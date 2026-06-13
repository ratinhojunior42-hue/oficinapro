import type { FastifyInstance } from 'fastify';
import { agenteEstoqueService } from './service.js';

export async function agenteEstoqueRoutes(app: FastifyInstance): Promise<void> {
  app.post('/scan', {
    schema: { tags: ['agente-estoque'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    return agenteEstoqueService.executarScan(request.auth!.oficinaId);
  });
}
