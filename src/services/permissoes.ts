/**
 * Autorização demonstrativa (Fase 1). Ponto único de verificação de permissões:
 * menus, rotas e botões consultam apenas este serviço.
 *
 * IMPORTANTE: isto NÃO é segurança. Na Fase 2 a autorização efetiva acontece no backend
 * e no banco (RLS). Ver docs/PERMISSOES.md e RN-08.6.
 */
import { MODULOS } from '@/config/modulos';
import type { Acao, Escopo, ModuloChave, TipoUsuario } from '@/types';
import { resolverPermissao, type ContextoPermissao } from '@/utils/permissoes';

/** Perfil, ficha administrativa e funções da conta. Mesma forma usada pelo simulador. */
export type ContextoAutorizacao = ContextoPermissao;

export type AmbienteProtegido = 'assinante' | 'admin' | 'master';

/**
 * Ambientes de cada perfil (diretriz de acesso unificado). Todos usam o aplicativo com a
 * própria conta; os painéis são áreas a mais. O Master acessa os três ambientes.
 */
const AMBIENTES_POR_PERFIL: Record<TipoUsuario, AmbienteProtegido[]> = {
  assinante: ['assinante'],
  administrador: ['assinante', 'admin'],
  master: ['assinante', 'admin', 'master'],
};

export function podeAcessarAmbiente(perfil: TipoUsuario | null, ambiente: AmbienteProtegido): boolean {
  return perfil !== null && AMBIENTES_POR_PERFIL[perfil].includes(ambiente);
}

/**
 * Verifica se o contexto pode executar `acao` em `modulo`. A ordem de resolução está em
 * `utils/permissoes.ts` (bloqueios absolutos > situação > negação individual > concessão
 * individual > funções) e é a mesma do simulador de permissões.
 */
export function pode(ctx: ContextoAutorizacao | null, modulo: ModuloChave, acao: Acao = 'visualizar', escopo?: Escopo): boolean {
  return resolverPermissao(ctx, modulo, acao, escopo).permitida;
}

/** Módulos que o contexto pode ao menos visualizar. Usado para filtrar menus. */
export function modulosVisiveis(ctx: ContextoAutorizacao | null): ModuloChave[] {
  return (Object.keys(MODULOS) as ModuloChave[]).filter((m) => pode(ctx, m, 'visualizar'));
}
