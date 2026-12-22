/**
 * Sessão no servidor.
 *
 * O token Bearer é conferido no Supabase Auth. O servidor nunca confia em
 * identificador enviado no corpo ou na URL: a identidade vem só do token.
 */
import { createClient } from '@supabase/supabase-js';
import { ambienteSupabase } from './ambiente';
import { ErroApi } from './erros';

export interface UsuarioAutenticado {
  id: string;
  email: string | null;
  /** Nome guardado na conta; é o único que a equipe sem assinatura tem. */
  nome?: string | null;
}

export async function exigirUsuario(requisicao: Request): Promise<UsuarioAutenticado> {
  const cabecalho = requisicao.headers.get('authorization') ?? '';
  const token = cabecalho.toLowerCase().startsWith('bearer ') ? cabecalho.slice(7).trim() : '';
  if (!token) throw new ErroApi('NAO_AUTENTICADO', 'Entre na sua conta para continuar.');

  const { url, chaveServico } = ambienteSupabase();
  const cliente = createClient(url, chaveServico, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await cliente.auth.getUser(token);
  if (error || !data.user) throw new ErroApi('NAO_AUTENTICADO', 'Sua sessão expirou. Entre de novo.');

  const nome = data.user.user_metadata?.nome;
  return { id: data.user.id, email: data.user.email ?? null, nome: typeof nome === 'string' && nome.trim() ? nome.trim() : null };
}
