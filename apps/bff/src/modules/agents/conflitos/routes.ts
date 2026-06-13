import type { FastifyInstance } from 'fastify';
import { parseOrThrow } from '../../../utils/responses.js';
import { agenteConflitosService } from './service.js';
import { z } from 'zod';
import { idSchema } from '@oficinapro/shared-types';

const AprovacaoParam = z.object({ id: idSchema });

export async function agenteConflitosRoutes(app: FastifyInstance): Promise<void> {
  // Detecta conflitos e enfileira sugestões
  app.post('/scan', {
    schema: { tags: ['agente-conflitos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const oficinaId = request.auth!.oficinaId;
    const conflitos = await agenteConflitosService.detectarConflitos(oficinaId);
    const enfileiradas = await agenteConflitosService.enfileirarSugestoes(oficinaId, conflitos);
    return {
      conflitosDetectados: conflitos.length,
      sugestoesEnfileiradas: enfileiradas.length,
      detalhes: conflitos,
    };
  });

  // Aplica a ação aprovada
  app.post('/aplicar/:id', {
    schema: { tags: ['agente-conflitos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const { id } = parseOrThrow(AprovacaoParam, request.params);
    return agenteConflitosService.aplicarAcao(
      request.auth!.oficinaId,
      id,
      request.auth!.uid,
    );
  });
}
