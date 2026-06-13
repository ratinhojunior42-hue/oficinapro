import { z } from 'zod';

export const LoginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const TokenResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string().optional(),
  token_type: z.string().default('bearer'),
  expires_in: z.number().optional(),
  user: z.object({
    id: z.string(),
    email: z.string().email(),
  }),
});
export type TokenResponse = z.infer<typeof TokenResponseSchema>;

export const MeResponseSchema = z.object({
  id: z.string(),
  email: z.string().email().optional(),
  full_name: z.string(),
  role: z.enum(['admin', 'operacional']),
  oficina_id: z.string(),
  oficina: z.object({
    id: z.string(),
    nome: z.string(),
    cnpj: z.string().nullable(),
  }),
});
export type MeResponse = z.infer<typeof MeResponseSchema>;
