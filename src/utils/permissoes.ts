/**
 * Regras puras de permissão (PROMPT 14, seções 6 a 9). Fonte única da resolução usada por
 * `services/permissoes.ts` (`pode`), pelo simulador de permissões e pela matriz. Nada aqui grava.
 *
 * Resolução determinística, na ordem:
 * 1. ação inexistente no módulo: negada;
 * 2. ADM Master: permitida;
 * 3. conta que não é administrativa ou administrador sem ficha: negada;
 * 4. administrador suspenso: negada;
 * 5. módulo não delegável: negada, mesmo que alguma função ou concessão peça (sem elevação);
 * 6. negação individual: negada (vence qualquer concessão ou função);
 * 7. concessão individual com escopo válido: permitida;
 * 8. alguma função ativa com a permissão e escopo válido: permitida (união das funções);
 * 9. caso contrário: negada.
 *
 * Isto não é segurança: na Fase 2 a mesma regra roda no servidor e no banco.
 */
import { ESCOPOS_RESTRITOS, MODULOS, NOME_ACAO } from '@/config/modulos';
import type { Acao, Administrador, Escopo, Funcao, ModuloChave, Permissao, PermissaoIndividual, TipoUsuario } from '@/types';

export interface ContextoPermissao {
  perfil: TipoUsuario;
  administrador: Administrador | null;
  funcoes: Funcao[];
  /** Módulos inteiros desligados pelo ADM Master (PD-168). Nunca valem para o Master. */
  modulosDesativados?: ModuloChave[];
}

export type MotivoPermissao =
  | 'acao_inexistente'
  | 'master'
  | 'sem_perfil_administrativo'
  | 'administrador_inativo'
  | 'modulo_desativado'
  | 'nao_delegavel'
  | 'negacao_individual'
  | 'concessao_individual'
  | 'funcao'
  | 'sem_concessao';

export interface ResolucaoPermissao {
  permitida: boolean;
  motivo: MotivoPermissao;
  /** Funções ativas que concedem a permissão (só quando o motivo é `funcao`). */
  funcoes: string[];
}

export const TEXTO_MOTIVO_PERMISSAO: Record<MotivoPermissao, string> = {
  acao_inexistente: 'Esta ação não existe neste módulo.',
  master: 'ADM Master: acesso integral.',
  sem_perfil_administrativo: 'Conta sem perfil administrativo.',
  administrador_inativo: 'Administrador suspenso ou arquivado.',
  modulo_desativado: 'Este módulo está desativado pelo ADM Master.',
  nao_delegavel: 'Exclusivo do ADM Master. Não pode ser concedido.',
  negacao_individual: 'Negada individualmente. A negação vence funções e concessões.',
  concessao_individual: 'Concedida individualmente.',
  funcao: 'Concedida pela função.',
  sem_concessao: 'Nenhuma função ou concessão libera esta ação.',
};

export function escopoPermitido(modulo: ModuloChave, escopo: Escopo): boolean {
  const restritos = ESCOPOS_RESTRITOS[modulo];
  return restritos ? restritos.includes(escopo) : true;
}

/** Escopos que fazem sentido em cada módulo, para formulários e validação. */
export function escoposDoModulo(modulo: ModuloChave): Escopo[] {
  const restritos = ESCOPOS_RESTRITOS[modulo];
  return restritos ? ([...restritos] as Escopo[]) : ['todos'];
}

function corresponde(p: Permissao, modulo: ModuloChave, acao: Acao, escopo?: Escopo): boolean {
  if (p.modulo !== modulo || p.acao !== acao) return false;
  if (!escopoPermitido(modulo, p.escopo)) return false;
  if (!escopo) return true;
  return p.escopo === escopo || (p.escopo === 'todos' && escopoPermitido(modulo, escopo));
}

export function resolverPermissao(ctx: ContextoPermissao | null, modulo: ModuloChave, acao: Acao = 'visualizar', escopo?: Escopo): ResolucaoPermissao {
  const r = (permitida: boolean, motivo: MotivoPermissao, funcoes: string[] = []): ResolucaoPermissao => ({ permitida, motivo, funcoes });
  const definicao = MODULOS[modulo];
  if (!definicao.acoes.includes(acao)) return r(false, 'acao_inexistente');
  if (!ctx) return r(false, 'sem_perfil_administrativo');
  if (ctx.perfil === 'master') return r(true, 'master');
  // Interruptor operacional do módulo: vence funções e concessões, nunca o Master (PD-168).
  if (ctx.modulosDesativados?.includes(modulo)) return r(false, 'modulo_desativado');
  if (ctx.perfil !== 'administrador' || !ctx.administrador) return r(false, 'sem_perfil_administrativo');
  if (ctx.administrador.situacao !== 'ativo') return r(false, 'administrador_inativo');
  if (!definicao.delegavel) return r(false, 'nao_delegavel');
  const individuais = ctx.administrador.permissoesIndividuais;
  if (individuais.some((p) => p.tipo === 'negacao' && p.modulo === modulo && p.acao === acao)) return r(false, 'negacao_individual');
  if (individuais.some((p) => p.tipo === 'concessao' && corresponde(p, modulo, acao, escopo))) return r(true, 'concessao_individual');
  const concedem = ctx.funcoes.filter((f) => f.ativa && ctx.administrador?.funcaoIds.includes(f.id) && f.permissoes.some((p) => corresponde(p, modulo, acao, escopo)));
  return concedem.length ? r(true, 'funcao', concedem.map((f) => f.nome)) : r(false, 'sem_concessao');
}

/* ---------- Organização da matriz (seção 7) ---------- */

export interface AreaModulos {
  area: string;
  ambiente: 'Administração 365' | 'ADM Master';
  modulos: ModuloChave[];
}

/** Ambiente > área (módulo) > submódulo (chave técnica) > ação. Cada módulo aparece uma vez. */
export const AREAS_MODULOS: AreaModulos[] = [
  { area: 'Visão geral e relatórios', ambiente: 'Administração 365', modulos: ['dashboard', 'relatorios'] },
  { area: 'Assinantes', ambiente: 'Administração 365', modulos: ['assinantes', 'crm', 'planos', 'assinaturas', 'acessos', 'segmentos', 'observacoes', 'engajamento'] },
  { area: 'Conteúdos', ambiente: 'Administração 365', modulos: ['editorial', 'conteudos', 'jornadas', 'categorias', 'midias', 'autores', 'audios_diarios', 'perguntas_diario', 'modelos_planner', 'areas_app', 'institucional'] },
  { area: 'Distribuição e relacionamento', ambiente: 'Administração 365', modulos: ['distribuicao', 'automacoes', 'notificacoes', 'marketing'] },
  { area: 'Financeiro', ambiente: 'Administração 365', modulos: ['financeiro', 'vendas', 'transacoes', 'recebimentos', 'tarifas', 'reembolsos', 'conciliacao', 'cupons', 'distribuicao_financeira', 'carteira', 'saques', 'ajustes_financeiros'] },
  { area: 'Atendimento', ambiente: 'Administração 365', modulos: ['suporte'] },
  { area: 'Controle da plataforma', ambiente: 'ADM Master', modulos: ['governanca', 'split', 'integracoes', 'config_distribuicao', 'auditoria', 'infraestrutura'] },
];

/** Operações críticas: pedem confirmação reforçada e destaque na matriz (seções 7 e 25). */
export const ACOES_CRITICAS: ReadonlyArray<{ modulo: ModuloChave; acao: Acao }> = [
  { modulo: 'reembolsos', acao: 'aprovar' },
  { modulo: 'transacoes', acao: 'gerenciar' },
  { modulo: 'conciliacao', acao: 'gerenciar' },
  { modulo: 'cupons', acao: 'gerenciar' },
  { modulo: 'saques', acao: 'criar' },
  { modulo: 'carteira', acao: 'exportar' },
  { modulo: 'planos', acao: 'aprovar' },
  { modulo: 'acessos', acao: 'autorizar' },
  { modulo: 'assinantes', acao: 'exportar' },
  { modulo: 'crm', acao: 'exportar' },
  { modulo: 'conteudos', acao: 'excluir' },
  { modulo: 'jornadas', acao: 'excluir' },
];

export const ehCritica = (modulo: ModuloChave, acao: Acao) => ACOES_CRITICAS.some((c) => c.modulo === modulo && c.acao === acao);

/* ---------- Validação de funções e permissões individuais (seções 6 e 8) ---------- */

export type CampoFuncao = 'nome' | 'descricao' | 'permissoes';

export interface RascunhoFuncao {
  id?: string;
  nome: string;
  descricao: string;
  permissoes: Permissao[];
}

/** Remove repetições e mantém a ordem do catálogo. */
export function normalizarPermissoes(lista: Permissao[]): Permissao[] {
  const chave = (p: Permissao) => `${p.modulo}:${p.acao}:${p.escopo}`;
  const vistas = new Set<string>();
  const ordem = Object.keys(MODULOS) as ModuloChave[];
  return lista
    .filter((p) => (vistas.has(chave(p)) ? false : (vistas.add(chave(p)), true)))
    .sort((a, b) => ordem.indexOf(a.modulo) - ordem.indexOf(b.modulo) || MODULOS[a.modulo].acoes.indexOf(a.acao) - MODULOS[b.modulo].acoes.indexOf(b.acao));
}

/** Problema de uma permissão isolada. Módulo não delegável nunca entra em função nem em concessão. */
export function problemaDaPermissao(p: Permissao): string | null {
  const m = MODULOS[p.modulo];
  if (!m) return 'Módulo desconhecido.';
  if (!m.delegavel) return `${m.nome} é exclusivo do ADM Master e não pode ser concedido.`;
  if (!m.acoes.includes(p.acao)) return `A ação ${NOME_ACAO[p.acao]} não existe em ${m.nome}.`;
  if (!escopoPermitido(p.modulo, p.escopo)) return `O escopo escolhido não vale para ${m.nome}.`;
  return null;
}

export function validarFuncao(f: RascunhoFuncao, funcoes: Funcao[]): Array<{ campo: CampoFuncao; texto: string }> {
  const faltas: Array<{ campo: CampoFuncao; texto: string }> = [];
  const nome = f.nome.trim();
  if (nome.length < 3 || nome.length > 60) faltas.push({ campo: 'nome', texto: 'Use um nome de 3 a 60 caracteres.' });
  else if (funcoes.some((x) => x.id !== f.id && x.nome.trim().toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'))) faltas.push({ campo: 'nome', texto: 'Já existe uma função com este nome.' });
  if (f.descricao.trim().length < 10) faltas.push({ campo: 'descricao', texto: 'Descreva a função em pelo menos 10 caracteres.' });
  if (!f.permissoes.length) faltas.push({ campo: 'permissoes', texto: 'Marque pelo menos uma permissão.' });
  const problema = f.permissoes.map(problemaDaPermissao).find((x) => x !== null);
  if (problema) faltas.push({ campo: 'permissoes', texto: problema });
  return faltas;
}

export type ProblemaIndividual = 'proprio' | 'master' | 'permissao' | 'motivo';

/**
 * Concessão ou negação individual. Ninguém altera as próprias permissões e o ADM Master não
 * recebe permissões individuais (já tem acesso integral).
 */
export function validarPermissaoIndividual(p: PermissaoIndividual, alvo: { usuarioId: string; perfil: TipoUsuario }, operadorId: string): { problema: ProblemaIndividual; texto: string } | null {
  if (alvo.usuarioId === operadorId) return { problema: 'proprio', texto: 'Ninguém altera as próprias permissões.' };
  if (alvo.perfil === 'master') return { problema: 'master', texto: 'O ADM Master já tem acesso integral.' };
  const problema = problemaDaPermissao(p);
  if (problema) return { problema: 'permissao', texto: problema };
  if (p.motivo.trim().length < 10) return { problema: 'motivo', texto: 'Explique o motivo em pelo menos 10 caracteres.' };
  return null;
}

/* ---------- Conflitos e simulador (seção 9) ---------- */

export type TipoConflito = 'negacao_sobre_funcao' | 'negacao_e_concessao' | 'concessao_redundante' | 'funcao_inativa' | 'funcao_inexistente' | 'permissao_invalida' | 'administrador_inativo';

export interface Conflito {
  tipo: TipoConflito;
  texto: string;
}

export const rotuloPermissao = (p: Permissao) => `${MODULOS[p.modulo]?.nome ?? p.modulo}: ${NOME_ACAO[p.acao]}`;

export function conflitosDoAdministrador(adm: Administrador, funcoes: Funcao[]): Conflito[] {
  const lista: Conflito[] = [];
  if (adm.situacao !== 'ativo') lista.push({ tipo: 'administrador_inativo', texto: 'Administrador suspenso: nenhuma permissão vale enquanto a situação não for reativada.' });
  for (const id of adm.funcaoIds) {
    const f = funcoes.find((x) => x.id === id);
    if (!f) lista.push({ tipo: 'funcao_inexistente', texto: `Função ${id} não existe mais e não concede nada.` });
    else if (!f.ativa) lista.push({ tipo: 'funcao_inativa', texto: `A função ${f.nome} está arquivada e não concede nada.` });
  }
  const ativas = funcoes.filter((f) => f.ativa && adm.funcaoIds.includes(f.id));
  const daFuncao = (p: Permissao) => ativas.filter((f) => f.permissoes.some((x) => x.modulo === p.modulo && x.acao === p.acao && escopoPermitido(p.modulo, x.escopo)));
  for (const p of adm.permissoesIndividuais) {
    const problema = problemaDaPermissao(p);
    if (problema) {
      lista.push({ tipo: 'permissao_invalida', texto: `${rotuloPermissao(p)}: ${problema} Fica sem efeito.` });
      continue;
    }
    if (p.tipo === 'negacao') {
      const fs = daFuncao(p);
      if (fs.length) lista.push({ tipo: 'negacao_sobre_funcao', texto: `${rotuloPermissao(p)}: a negação individual bloqueia o que ${fs.map((f) => f.nome).join(', ')} concede.` });
      if (adm.permissoesIndividuais.some((x) => x.tipo === 'concessao' && x.modulo === p.modulo && x.acao === p.acao)) lista.push({ tipo: 'negacao_e_concessao', texto: `${rotuloPermissao(p)}: concessão e negação ao mesmo tempo. Vale a negação.` });
    } else {
      const fs = daFuncao(p);
      if (fs.length) lista.push({ tipo: 'concessao_redundante', texto: `${rotuloPermissao(p)}: a concessão individual repete o que ${fs.map((f) => f.nome).join(', ')} já concede.` });
    }
  }
  return lista;
}
