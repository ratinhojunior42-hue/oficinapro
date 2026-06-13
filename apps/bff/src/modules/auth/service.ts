import { supabaseAdmin } from '../../db/supabase.js';
import { db } from '../../db/kysely.js';
import { UnauthorizedError } from '../../utils/errors.js';
import type { LoginInput, MeResponse } from './schema.js';

export const authService = {
  /**
   * Proxy de login no Supabase Auth. Devolve o JWT + refresh token.
   * O BFF não armazena sessão — o front guarda e envia o access_token
   * no header Authorization: Bearer <token>.
   */
  async login(input: LoginInput) {
    const admin = supabaseAdmin();
    const { data, error } = await admin.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });
    if (error || !data.session || !data.user) {
      throw new UnauthorizedError('Credenciais inválidas', { supabase: error?.message });
    }
    return {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      token_type: 'bearer' as const,
      expires_in: data.session.expires_in,
      user: { id: data.user.id, email: data.user.email! },
    };
  },

  /**
   * Retorna os dados do usuário logado: profile + oficina.
   */
  async me(uid: string): Promise<MeResponse> {
    const result = await db
      .selectFrom('profiles as p')
      .innerJoin('oficinas as o', 'o.id', 'p.oficina_id')
      .select([
        'p.id as id',
        'p.full_name as full_name',
        'p.role as role',
        'p.oficina_id as oficina_id',
        'o.nome as oficina_nome',
        'o.cnpj as oficina_cnpj',
        'o.id as oficina_id_oficina',
      ])
      .where('p.id', '=', uid)
      .executeTakeFirst();

    if (!result) {
      throw new UnauthorizedError('Perfil não encontrado');
    }

    const admin = supabaseAdmin();
    const { data: u } = await admin.auth.admin.getUserById(uid);

    return {
      id: result.id,
      email: u?.user?.email ?? undefined,
      full_name: result.full_name,
      role: result.role as 'admin' | 'operacional',
      oficina_id: result.oficina_id,
      oficina: {
        id: result.oficina_id_oficina,
        nome: result.oficina_nome,
        cnpj: result.oficina_cnpj,
      },
    };
  },
};
