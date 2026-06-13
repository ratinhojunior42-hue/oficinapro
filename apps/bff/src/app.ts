/**
 * Bootstrap do Fastify: plugins, hooks, error handler, OpenAPI, e registro
 * dos módulos de domínio.
 */
import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import sensible from '@fastify/sensible';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { registerErrorHandler } from './middleware/error-handler.js';
import { registerAuthPlugin, authPreHandler } from './middleware/auth.middleware.js';
import { healthRoutes } from './modules/health/routes.js';
import { authRoutes } from './modules/auth/routes.js';
import { clientesRoutes } from './modules/clientes/routes.js';
import { veiculosRoutes } from './modules/veiculos/routes.js';
import { pecasRoutes } from './modules/pecas/routes.js';
import { osRoutes } from './modules/os/routes.js';
import { orcamentosRoutes } from './modules/orcamentos/routes.js';
import { financeiroRoutes } from './modules/financeiro/routes.js';
import { agendamentosRoutes } from './modules/agendamentos/routes.js';
import { agenteConflitosRoutes } from './modules/agents/conflitos/routes.js';
import { agenteCobrancaRoutes } from './modules/agents/cobranca/routes.js';
import { agenteOrcamentosRoutes } from './modules/agents/orcamentos/routes.js';
import { agenteEstoqueRoutes } from './modules/agents/estoque/routes.js';
import { approvalQueueRoutes } from './modules/approval-queue/routes.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: logger as any,
    genReqId: () => `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`,
    requestIdHeader: 'x-request-id',
    disableRequestLogging: false,
  }) as unknown as FastifyInstance;

  // Segurança
  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, {
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
  });
  await app.register(sensible);

  // Auth plugin
  await registerAuthPlugin(app);

  // OpenAPI
  await app.register(swagger, {
    openapi: {
      openapi: '3.0.3',
      info: {
        title: 'OficinaPRO BFF',
        description: 'API Backend-for-Frontend do OficinaPRO — multi-tenant, RLS via oficina_id.',
        version: '0.1.0',
      },
      servers: [{ url: `http://${env.BFF_HOST}:${env.BFF_PORT}` }],
      components: {
        securitySchemes: {
          bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        },
      },
    },
  });
  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: { docExpansion: 'list', deepLinking: true },
  });

  // Error handler
  registerErrorHandler(app);

  // --- Endpoints públicos ---
  await app.register(healthRoutes);
  await app.register(authRoutes);

  // --- Endpoints protegidos (authMiddleware global) ---
  await app.register(async (privateScope) => {
    privateScope.addHook('preHandler', authPreHandler);
    await privateScope.register(clientesRoutes, { prefix: '/clientes' });
    await privateScope.register(veiculosRoutes, { prefix: '/veiculos' });
    await privateScope.register(pecasRoutes, { prefix: '/pecas' });
    await privateScope.register(osRoutes, { prefix: '/os' });
    await privateScope.register(orcamentosRoutes, { prefix: '/orcamentos' });
    await privateScope.register(financeiroRoutes, { prefix: '/financeiro' });
    await privateScope.register(agendamentosRoutes, { prefix: '/agendamentos' });
    await privateScope.register(approvalQueueRoutes, { prefix: '/approval-queue' });
    await privateScope.register(agenteConflitosRoutes, { prefix: '/agents/conflitos' });
    await privateScope.register(agenteCobrancaRoutes, { prefix: '/agents/cobranca' });
    await privateScope.register(agenteOrcamentosRoutes, { prefix: '/agents/orcamentos' });
    await privateScope.register(agenteEstoqueRoutes, { prefix: '/agents/estoque' });
  });

  return app;
}
