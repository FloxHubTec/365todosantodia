/**
 * Preparação do "visualizar como" (PROMPT 09, seções 33 e 34). Exclusivo do ADM Master, somente
 * leitura e registrado. Não pede senha, não autentica em nome de ninguém, não registra consumo e
 * não eleva permissões. A sessão de suporte com as telas reais chega no PROMPT 14 (PERMISSOES 6).
 */
import { repositorios } from '@/adapters';
import { MODULOS } from '@/config/modulos';
import { CATALOGO_ROTAS } from '@/config/rotas';
import type { Acao, ModuloChave, PermissaoIndividual } from '@/types';
import { ErroAcesso, MENSAGENS_ERRO_ACESSO } from '@/types/erros';
import { obterAcesso, registrarOperacao, type Operador } from './gestao';
import { pode, type ContextoAutorizacao } from './permissoes';

function exigirMaster(op: Operador | null): asserts op is Operador {
  if (!op || op.perfil !== 'master') throw new ErroAcesso('sem_permissao');
}

/** Resumo do que a pessoa vê no aplicativo, calculado pelas mesmas regras do app. */
export async function previaAssinante(op: Operador | null, assinanteId: string) {
  exigirMaster(op);
  const acesso = await obterAcesso(op, assinanteId);
  if (!acesso) return null;
  await registrarOperacao(op, 'suporte', 'visualizar_como_assinante', { tipo: 'assinante', id: assinanteId, rotulo: acesso.registro.assinante.numeroPublico }, 'Prévia somente leitura, sem dados pessoais privados');
  return acesso;
}

export interface PreviaAdministrador {
  nome: string;
  situacao: string;
  funcoes: string[];
  modulos: Array<{ modulo: ModuloChave; nome: string; acoes: Array<{ acao: Acao; permitida: boolean }> }>;
  menu: Array<{ grupo: string; titulo: string }>;
  negacoes: PermissaoIndividual[];
  concessoes: PermissaoIndividual[];
  escopoFinanceiro: string;
  mensagemNegado: string;
}

/** Menu, módulos, ações e restrições efetivos de um administrador, sem agir em nome dele. */
export async function previaAdministrador(op: Operador | null, administradorId: string): Promise<PreviaAdministrador | null> {
  exigirMaster(op);
  const [lista, funcoes] = await Promise.all([repositorios.administracao.listarAdministradores(), repositorios.administracao.listarFuncoes()]);
  const item = lista.find((x) => x.administrador.id === administradorId);
  if (!item) return null;
  const ctx: ContextoAutorizacao = { perfil: 'administrador', administrador: item.administrador, funcoes };
  const modulos = (Object.keys(MODULOS) as ModuloChave[])
    .map((m) => ({ modulo: m, nome: MODULOS[m].nome, acoes: MODULOS[m].acoes.map((acao) => ({ acao, permitida: pode(ctx, m, acao) })) }))
    .filter((m) => m.acoes.some((a) => a.permitida));
  const menu = CATALOGO_ROTAS.filter((r) => r.ambiente === 'admin' && r.situacao !== 'planejada' && r.menu !== false && !r.caminho.includes(':') && (!r.modulo || pode(ctx, r.modulo, r.acao ?? 'visualizar'))).map((r) => ({ grupo: r.grupo ?? 'Geral', titulo: r.titulo }));
  const financeiro = pode(ctx, 'financeiro', 'visualizar', 'todos') ? 'Toda a operação' : pode(ctx, 'financeiro', 'visualizar', 'conta_365') ? 'Somente a conta 365' : 'Sem acesso a finanças';
  await registrarOperacao(op, 'suporte', 'visualizar_como_administrador', { tipo: 'administrador', id: administradorId, rotulo: item.usuario.nome }, 'Prévia de permissões, somente leitura');
  return {
    nome: item.usuario.nome,
    situacao: item.administrador.situacao === 'ativo' ? 'Ativo' : 'Inativo',
    funcoes: funcoes.filter((f) => item.administrador.funcaoIds.includes(f.id)).map((f) => (f.ativa ? f.nome : `${f.nome} (inativa)`)),
    modulos,
    menu,
    negacoes: item.administrador.permissoesIndividuais.filter((p) => p.tipo === 'negacao'),
    concessoes: item.administrador.permissoesIndividuais.filter((p) => p.tipo === 'concessao'),
    escopoFinanceiro: financeiro,
    mensagemNegado: MENSAGENS_ERRO_ACESSO.sem_permissao,
  };
}

export const listarAdministradoresParaPrevia = async (op: Operador | null) => {
  exigirMaster(op);
  return (await repositorios.administracao.listarAdministradores()).filter((x) => x.usuario.tipo === 'administrador');
};
