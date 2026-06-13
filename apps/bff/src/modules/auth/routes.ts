import type { FastifyInstance } from 'fastify';
import { parseOrThrow } from '../../utils/responses.js';
import { authService } from './service.js';
import { LoginSchema, type MeResponse } from './schema.js';
import { authPreHandler, requireAdmin } from '../../middleware/auth.middleware.js';

export async function authRoutes(app: FastifyInstance): Promise<void> {
  // Endpoint público de login
  app.post('/auth/login', {
    schema: {
      tags: ['auth'],
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            access_token: { type: 'string' },
            refresh_token: { type: 'string' },
            token_type: { type: 'string' },
            expires_in: { type: 'number' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                email: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request) => {
    const input = parseOrThrow(LoginSchema, request.body);
    return authService.login(input);
  });

  // Endpoint protegido: /auth/me
  app.get('/auth/me', {
    preHandler: authPreHandler,
    schema: {
      tags: ['auth'],
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string' },
            full_name: { type: 'string' },
            role: { type: 'string' },
            oficina_id: { type: 'string' },
            oficina: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                nome: { type: 'string' },
                cnpj: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request): Promise<MeResponse> => {
    return authService.me(request.auth!.uid);
  });

  // Endpoint de health para admins (valida que o guard de role funciona)
  app.get('/auth/admin-ping', {
    preHandler: async (request, reply) => {
      await authPreHandler(request, reply);
      requireAdmin(request);
    },
    schema: {
      tags: ['auth'],
      security: [{ bearerAuth: [] }],
    },
  }, async () => {
    return { pong: true, role: 'admin' };
  });
}
