import type { Administrador, Assinante, TipoUsuario, Usuario } from './identidade';

/**
 * Sessão demonstrativa da Fase 1. Não é autenticação: não há senha nem token.
 * A Fase 2 substitui o adaptador por Supabase Auth mantendo este contrato.
 */
export interface Sessao {
  usuario: Usuario;
  perfil: TipoUsuario;
  assinante: Assinante | null;
  administrador: Administrador | null;
  iniciadaEm: string;
  demonstrativa: true;
}
