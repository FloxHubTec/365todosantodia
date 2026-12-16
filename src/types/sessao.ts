import type { Administrador, Assinante, TipoUsuario, Usuario } from './identidade';

/**
 * Sessão da conta. Na Fase 1 era demonstrativa, sem senha nem token. Na Fase 2
 * o Supabase Auth preenche a mesma estrutura, e `demonstrativa` fica falsa.
 */
export interface Sessao {
  usuario: Usuario;
  perfil: TipoUsuario;
  assinante: Assinante | null;
  administrador: Administrador | null;
  iniciadaEm: string;
  demonstrativa: boolean;
}
