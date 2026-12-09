/**
 * Simulador de permissões (PROMPT 14, seção 9). Separado de `utils/permissoes.ts` para o catálogo
 * de rotas não entrar no pacote de quem só usa o aplicativo. Nada aqui grava.
 */
import { MODULOS, NOME_ACAO } from '@/config/modulos';
import { CATALOGO_ROTAS } from '@/config/rotas';
import type { Acao, Administrador, Escopo, Funcao, ModuloChave } from '@/types';
import { AREAS_MODULOS, conflitosDoAdministrador, ehCritica, resolverPermissao, rotuloPermissao, type AreaModulos, type Conflito, type ContextoPermissao, type MotivoPermissao } from './permissoes';

export interface ResultadoSimulacaoPermissoes {
  areas: Array<{
    area: string;
    ambiente: AreaModulos['ambiente'];
    modulos: Array<{ modulo: ModuloChave; nome: string; acoes: Array<{ acao: Acao; nome: string; permitida: boolean; motivo: MotivoPermissao; funcoes: string[]; critica: boolean }> }>;
  }>;
  menu: Array<{ grupo: string; titulo: string; caminho: string }>;
  rotas: Array<{ id: string; titulo: string; caminho: string; permitida: boolean }>;
  escopoFinanceiro: string;
  restricoes: string[];
  conflitos: Conflito[];
  permitidas: number;
  bloqueadas: number;
}

/** O que uma combinação de funções e permissões individuais libera. Não grava nada. */
export function simularPermissoes(adm: Administrador, funcoes: Funcao[]): ResultadoSimulacaoPermissoes {
  const ctx: ContextoPermissao = { perfil: 'administrador', administrador: adm, funcoes };
  const areas = AREAS_MODULOS.map((a) => ({
    area: a.area,
    ambiente: a.ambiente,
    modulos: a.modulos.map((m) => ({
      modulo: m,
      nome: MODULOS[m].nome,
      acoes: MODULOS[m].acoes.map((acao) => {
        const r = resolverPermissao(ctx, m, acao);
        return { acao, nome: NOME_ACAO[acao], permitida: r.permitida, motivo: r.motivo, funcoes: r.funcoes, critica: ehCritica(m, acao) };
      }),
    })),
  }));
  const todas = areas.flatMap((a) => a.modulos.flatMap((m) => m.acoes));
  const doAdmin = CATALOGO_ROTAS.filter((r) => r.ambiente === 'admin' && r.situacao !== 'planejada');
  const permitidaRota = (r: (typeof doAdmin)[number]) => !r.modulo || resolverPermissao(ctx, r.modulo, r.acao ?? 'visualizar').permitida;
  const rotas = doAdmin.map((r) => ({ id: r.id, titulo: r.titulo, caminho: r.caminho, permitida: permitidaRota(r) }));
  const menu = doAdmin.filter((r) => r.menu !== false && !r.caminho.includes(':') && permitidaRota(r)).map((r) => ({ grupo: r.grupo ?? 'Geral', titulo: r.titulo, caminho: r.caminho }));
  const fin = (e: Escopo) => resolverPermissao(ctx, 'financeiro', 'visualizar', e).permitida;
  const escopoFinanceiro = fin('agregado') && fin('conta_365') ? 'Conta 365 e visão agregada' : fin('conta_365') ? 'Somente a conta 365' : fin('agregado') ? 'Somente a visão agregada' : 'Sem acesso à central financeira';
  const restricoes = [
    'Central de Logs e Auditoria, administradores, funções, integrações, beneficiários, regras de split, motor de distribuição e infraestrutura: exclusivos do ADM Master.',
    'Diário, registros emocionais, gratidão, metas, tarefas, senhas e dados de cartão nunca aparecem na administração.',
    ...adm.permissoesIndividuais.filter((p) => p.tipo === 'negacao').map((p) => `Negado individualmente: ${rotuloPermissao(p)}. Motivo: ${p.motivo}`),
  ];
  return {
    areas,
    menu,
    rotas,
    escopoFinanceiro,
    restricoes,
    conflitos: conflitosDoAdministrador(adm, funcoes),
    permitidas: todas.filter((a) => a.permitida).length,
    bloqueadas: todas.filter((a) => !a.permitida).length,
  };
}
