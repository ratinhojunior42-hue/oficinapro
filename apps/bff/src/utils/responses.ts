/**
 * Formatadores e helpers de validação.
 */
import { ZodError, type ZodTypeAny, type z } from 'zod';
import { ValidationError } from './errors.js';

/** Valida um payload com um schema Zod e retorna o dado tipado. */
export function parseOrThrow<T extends ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationError('Dados de entrada inválidos', { issues: formatZodError(result.error) });
  }
  return result.data;
}

function formatZodError(err: ZodError) {
  return err.issues.map((i) => ({
    path: i.path.join('.'),
    message: i.message,
    code: i.code,
  }));
}
