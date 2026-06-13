/**
 * Middleware de autenticação: valida JWT do Supabase via JWKS
 * (chave pública obtida dinamicamente de /.well-known/jwks.json).
 *
 * Funciona com qualquer algoritmo que o Supabase Cloud usar (RS256, ES256, etc).
 * Endpoints públicos (login, health, docs) são registrados SEM este hook.
 */
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import { env } from '../config/env.js';
import { db } from '../db/kysely.js';
import { UnauthorizedError } from '../utils/errors.js';
import type { UserRole } from '../db/types.js';

// JWKS cacheado — `jose` faz cache automático e refresh
let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJwks() {
  if (!jwks) {
    // Supabase expõe JWKS em /auth/v1/.well-known/jwks.json
    const url = new URL('/auth/v1/.well-known/jwks.json', env.SUPABASE_URL);
    jwks = createRemoteJWKSet(url, {
      cacheMaxAge: 600_000, // 10 min
    });
  }
  return jwks;
}

export async function registerAuthPlugin(_app: FastifyInstance): Promise<void> {
  // No-op: usamos jose diretamente no preHandler, sem plugin global
  // (mantido por compatibilidade com código existente)
}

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

/**
 * Hook preHandler que:
 *   1. Extrai e valida o JWT via JWKS do Supabase
 *   2. Carrega o profile (oficina + role) do banco
 *   3. Popula request.auth
 */
export async function authPreHandler(
  request: FastifyRequest,
  _reply: FastifyReply,
): Promise<void> {
  const auth = request.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    throw new UnauthorizedError('Token ausente');
  }
  const token = auth.slice(7).trim();

  let payload: JWTPayload;
  try {
    const result = await jwtVerify(token, getJwks(), {
      issuer: `${env.SUPABASE_URL}/auth/v1`,
      audience: 'authenticated',
    });
    payload = result.payload;
  } catch (err) {
    throw new UnauthorizedError(`Token inválido ou expirado: ${(err as Error).message}`);
  }

  if (!payload.sub) {
    throw new UnauthorizedError('Token sem subject');
  }

  // Carrega o profile para descobrir oficina + role
  const profile = await db
    .selectFrom('profiles')
    .select(['id', 'oficina_id', 'role'])
    .where('id', '=', payload.sub)
    .executeTakeFirst();

  if (!profile) {
    throw new UnauthorizedError('Perfil de usuário não encontrado no OficinaPRO');
  }

  request.auth = {
    uid: profile.id,
    oficinaId: profile.oficina_id,
    role: profile.role as UserRole,
    email: payload.email as string | undefined,
  };
}

/** Helper para uso em handlers que exigem admin. */
export function requireAdmin(request: FastifyRequest): void {
  if (!request.auth) throw new UnauthorizedError();
  if (request.auth.role !== 'admin') {
    throw new UnauthorizedError('Acesso restrito a administradores');
  }
}
