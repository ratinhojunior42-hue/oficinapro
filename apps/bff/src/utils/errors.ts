/**
 * Erro de domínio para ser lançado pelos services e capturado pelo
 * error handler central.
 */
export class DomainError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(opts: {
    message: string;
    statusCode?: number;
    code?: string;
    details?: Record<string, unknown>;
  }) {
    super(opts.message);
    this.name = 'DomainError';
    this.statusCode = opts.statusCode ?? 400;
    this.code = opts.code ?? 'DOMAIN_ERROR';
    this.details = opts.details;
  }
}

export class NotFoundError extends DomainError {
  constructor(message = 'Recurso não encontrado', details?: Record<string, unknown>) {
    super({ message, statusCode: 404, code: 'NOT_FOUND', details });
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'Acesso negado', details?: Record<string, unknown>) {
    super({ message, statusCode: 403, code: 'FORBIDDEN', details });
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = 'Não autenticado', details?: Record<string, unknown>) {
    super({ message, statusCode: 401, code: 'UNAUTHORIZED', details });
  }
}

export class ValidationError extends DomainError {
  constructor(message = 'Dados inválidos', details?: Record<string, unknown>) {
    super({ message, statusCode: 422, code: 'VALIDATION_ERROR', details });
  }
}

export class ConflictError extends DomainError {
  constructor(message = 'Conflito de estado', details?: Record<string, unknown>) {
    super({ message, statusCode: 409, code: 'CONFLICT', details });
  }
}
