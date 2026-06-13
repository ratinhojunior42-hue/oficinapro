import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parseOrThrow } from '../../../utils/responses.js';
import { agenteOrcamentosService } from './service.js';

const GerarBody = z.object({
  texto: z.string().min(10),
  contexto: z
    .object({
      clienteNome: z.string().optional(),
      veiculo: z
        .object({
          marca: z.string().optional(),
          modelo: z.string().optional(),
          ano: z.number().int().optional(),
        })
        .optional(),
    })
    .optional(),
});

export async function agenteOrcamentosRoutes(app: FastifyInstance): Promise<void> {
  app.post('/gerar', {
    schema: { tags: ['agente-orcamentos'], security: [{ bearerAuth: [] }] },
  }, async (request) => {
    const body = parseOrThrow(GerarBody, request.body);
    const orcamento = await agenteOrcamentosService.gerarOrcamento(
      request.auth!.oficinaId,
      body.texto,
      body.contexto,
    );
    return { orcamento };
  });
}
