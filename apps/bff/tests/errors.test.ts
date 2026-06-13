/**
 * Testes do error handler central e dos DomainError.
 */
import { describe, it, expect } from 'vitest';
import {
  DomainError, NotFoundError, ConflictError, ValidationError, UnauthorizedError, ForbiddenError,
} from '../src/utils/errors.js';
import { parseOrThrow } from '../src/utils/responses.js';
import { z } from 'zod';

describe('DomainError', () => {
  it('NotFoundError tem status 404', () => {
    expect(new NotFoundError().statusCode).toBe(404);
  });
  it('ConflictError tem status 409', () => {
    expect(new ConflictError().statusCode).toBe(409);
  });
  it('ValidationError tem status 422', () => {
    expect(new ValidationError().statusCode).toBe(422);
  });
  it('UnauthorizedError tem status 401', () => {
    expect(new UnauthorizedError().statusCode).toBe(401);
  });
  it('ForbiddenError tem status 403', () => {
    expect(new ForbiddenError().statusCode).toBe(403);
  });
  it('DomainError preserva message e code custom', () => {
    const e = new DomainError({ message: 'X', statusCode: 418, code: 'COFFEE' });
    expect(e.message).toBe('X');
    expect(e.code).toBe('COFFEE');
    expect(e.statusCode).toBe(418);
  });
});

describe('parseOrThrow', () => {
  const schema = z.object({ nome: z.string().min(2) });

  it('retorna o dado validado', () => {
    expect(parseOrThrow(schema, { nome: 'OK' })).toEqual({ nome: 'OK' });
  });

  it('lança ValidationError em payload inválido', () => {
    expect(() => parseOrThrow(schema, { nome: 'A' })).toThrowError(ValidationError);
  });
});
