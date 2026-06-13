import type { FastifyInstance } from 'fastify';
import { agenteCobrancaService } from './service.js';

export async function agenteCobrancaRoutes(app: FastifyInstance): Promise<void> {
  // Roda o ciclo completo de cobrança (detecta + enfileira)
  app.post('/scan', {
    schema: { tags: ['agente-cobranca'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const result = await agenteCobrancaService.executarCiclo(request.auth!.oficinaId);
    return result;
  });
}
