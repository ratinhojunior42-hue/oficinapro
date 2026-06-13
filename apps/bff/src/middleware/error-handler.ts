/**
 * Handler central de erros. Converte DomainError, ZodError, erros do Kysely
 * (unique violation, etc.) e erros genéricos em uma resposta JSON consistente.
 */
import type { FastifyInstance, FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { DomainError, NotFoundError, ValidationError, ForbiddenError, UnauthorizedError, ConflictError } from '../utils/errors.js';
import { logger } from '../config/logger.js';

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((err: FastifyError | Error, request: FastifyRequest, reply: FastifyReply) => {
    const requestId = request.id;

    // 1. DomainError (lançado intencionalmente)
    if (err instanceof DomainError) {
      return reply.status(err.statusCode).send({
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
          request_id: requestId,
        },
      });
    }

    // 2. ZodError (validação direta)
    if (err instanceof ZodError) {
      const v = new ValidationError('Dados inválidos', {
        issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
      return reply.status(v.statusCode).send({
        error: { code: v.code, message: v.message, details: v.details, request_id: requestId },
      });
    }

    // 3. Erros do Fastify com statusCode (ex: 404 de rota)
    if ('statusCode' in err && typeof (err as FastifyError).statusCode === 'number') {
      const sc = (err as FastifyError).statusCode!;
      // 404 padrão de rota não encontrada -> NotFoundError pt-BR
      if (sc === 404) {
        const nf = new NotFoundError('Rota não encontrada');
        return reply.status(404).send({
          error: { code: nf.code, message: nf.message, request_id: requestId },
        });
      }
      if (sc === 401) {
        const u = new UnauthorizedError();
        return reply.status(401).send({
          error: { code: u.code, message: u.message, request_id: requestId },
        });
      }
      if (sc === 403) {
        const f = new ForbiddenError();
        return reply.status(403).send({
          error: { code: f.code, message: f.message, request_id: requestId },
        });
      }
    }

    // 4. Erro do Kysely/Postgres
    const pgCode = (err as { code?: string }).code;
    if (pgCode === '23505') {
      const c = new ConflictError('Registro duplicado (constraint única)', {
        pg_code: pgCode,
      });
      return reply.status(409).send({
        error: { code: c.code, message: c.message, details: c.details, request_id: requestId },
      });
    }
    if (pgCode === '23503') {
      const c = new ConflictError('Violação de chave estrangeira', { pg_code: pgCode });
      return reply.status(409).send({
        error: { code: c.code, message: c.message, details: c.details, request_id: requestId },
      });
    }
    if (pgCode === '23514') {
      const c = new ValidationError('Violação de constraint de validação', { pg_code: pgCode });
      return reply.status(422).send({
        error: { code: c.code, message: c.message, details: c.details, request_id: requestId },
      });
    }

    // 5. Erro genérico — não vaza stack em produção
    logger.error({ err, requestId }, 'Erro não tratado');
    const status = (err as FastifyError).statusCode ?? 500;
    return reply.status(status >= 400 && status < 600 ? status : 500).send({
      error: {
        code: 'INTERNAL_ERROR',
        message:
          envIsDev() && err.message ? err.message : 'Erro interno do servidor',
        request_id: requestId,
      },
    });
  });
}

function envIsDev(): boolean {
  return process.env.NODE_ENV !== 'production';
}
