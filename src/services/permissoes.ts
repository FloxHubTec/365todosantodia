/**
 * Autorização demonstrativa (Fase 1). Ponto único de verificação de permissões:
 * menus, rotas e botões consultam apenas este serviço.
 *
 * IMPORTANTE: isto NÃO é segurança. Na Fase 2 a autorização efetiva acontece no backend
 * e no banco (RLS). Ver docs/PERMISSOES.md e RN-08.6.
 */
import { ESCOPOS_RESTRITOS, MODULOS } from '@/config/modulos';
import type { Acao, Administrador, Escopo, Funcao, ModuloChave, Permissao, TipoUsuario } from '@/types';

export interface ContextoAutorizacao {
  perfil: TipoUsuario;
  administrador: Administrador | null;
  funcoes: Funcao[];
}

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

function escopoPermitido(modulo: ModuloChave, escopo: Escopo): boolean {
  const restritos = ESCOPOS_RESTRITOS[modulo];
  return restritos ? restritos.includes(escopo) : true;
}

function corresponde(p: Permissao, modulo: ModuloChave, acao: Acao, escopo?: Escopo): boolean {
  if (p.modulo !== modulo || p.acao !== acao) return false;
  if (!escopoPermitido(modulo, p.escopo)) return false;
  if (!escopo) return true;
  return p.escopo === escopo || (p.escopo === 'todos' && escopoPermitido(modulo, escopo));
}

/**
 * Verifica se o contexto pode executar `acao` em `modulo`.
 * Ordem: bloqueios absolutos > negação individual > concessão individual > funções.
 */
export function pode(
  ctx: ContextoAutorizacao | null,
  modulo: ModuloChave,
  acao: Acao = 'visualizar',
  escopo?: Escopo,
): boolean {
  if (!ctx) return false;
  const definicao = MODULOS[modulo];
  if (!definicao.acoes.includes(acao)) return false;

  if (ctx.perfil === 'master') return true;
  if (ctx.perfil !== 'administrador' || !ctx.administrador) return false;
  if (ctx.administrador.situacao !== 'ativo') return false;

  // Bloqueio absoluto: módulos exclusivos do ADM Master nunca são delegáveis.
  if (!definicao.delegavel) return false;

  const individuais = ctx.administrador.permissoesIndividuais;
  if (individuais.some((p) => p.tipo === 'negacao' && p.modulo === modulo && p.acao === acao)) return false;
  if (individuais.some((p) => p.tipo === 'concessao' && corresponde(p, modulo, acao, escopo))) return true;

  const { funcaoIds } = ctx.administrador;
  return ctx.funcoes
    .filter((f) => f.ativa && funcaoIds.includes(f.id))
    .some((f) => f.permissoes.some((p) => corresponde(p, modulo, acao, escopo)));
}

/** Módulos que o contexto pode ao menos visualizar. Usado para filtrar menus. */
export function modulosVisiveis(ctx: ContextoAutorizacao | null): ModuloChave[] {
  return (Object.keys(MODULOS) as ModuloChave[]).filter((m) => pode(ctx, m, 'visualizar'));
}
