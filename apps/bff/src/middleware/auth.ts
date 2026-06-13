/**
 * Augmentação do Fastify com o tipo `user` (carregado pelo authMiddleware).
 */
import 'fastify';
import type { FastifyRequest } from 'fastify';
import type { UserRole } from '../db/types.js';

declare module 'fastify' {
  interface FastifyRequest {
    auth?: {
      uid: string;
      oficinaId: string;
      role: UserRole;
      email?: string;
    };
  }
}

export type AuthContext = NonNullable<FastifyRequest['auth']>;
