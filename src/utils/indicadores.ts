/**
 * Indicadores e séries do dashboard administrativo (PROMPT 09, seções 6 a 10, 23 a 25).
 * Fonte única de cálculo: cada indicador declara os critérios da lista que o compõe, e a
 * lista usa a mesma filtragem (utils/crm). Definições em docs/REGRAS_DE_NEGOCIO, RN-12.
 *
 * Indicador de posição: situação na data de referência (hoje). Indicador de evento: fatos
 * ocorridos dentro do período escolhido. Categorias sobrepostas nunca são somadas.
 */
import { PLANO_GRATIS } from './acessoInstitucional';
import type { CriteriosCRM, DataCivil, EventoAssinatura, Id, SituacaoAssinatura } from '@/types';
import { avaliarAcesso } from './acesso';
import { chamadoEmAndamento, criteriosNaBusca, dataContratacao, diasAte, filtrarRegistros, hojeMais, type BaseAdministrativa, type RegistroCRM } from './crm';
import { dataCivil } from './formatacao';
import { noPeriodo, periodoNaBusca, ultimosMeses, type PeriodoCivil } from './periodos';

/** Filtros globais do dashboard. Plano, situação e segmento delimitam o grupo de pessoas. */
export interface FiltroPainel {
  periodo: PeriodoCivil;
  planoId?: Id;
  situacao?: SituacaoAssinatura | 'sem_assinatura';
  segmentoId?: Id;
}

export type IdIndicador =
  | 'contas'
  | 'ativas'
  | 'sem_assinatura'
  | 'vencendo'
  | 'em_atraso'
  | 'expiradas'
  | 'canceladas'
  | 'acesso_recente'
  | 'chamados_abertos'
  | 'novos_cadastros'
  | 'novos_assinantes'
  | 'renovacoes'
  | 'reativacoes'
  | 'cancelamentos'
  | 'chamados_resolvidos';

export interface Indicador {
  id: IdIndicador;
  titulo: string;
  tipo: 'posicao' | 'evento';
  /** Pessoas únicas ou eventos: a unidade aparece junto do número. */
  unidade: 'pessoas' | 'assinaturas' | 'eventos' | 'pedidos';
  valor: number;
  /** Lista que compõe o número. Ausente quando o filtro de situação exclui o indicador. */
  para?: string;
}

/** Significado de cada indicador, mostrado na tela e documentado (seção 7). */
export const DEFINICOES: Record<IdIndicador, string> = {
  contas: 'Contas de pessoas cadastradas no aplicativo, com ou sem assinatura. Contas da equipe não entram.',
  ativas: 'Assinaturas com situação ativa hoje. Inclui as que vencem em breve e as liberadas pela equipe.',
  sem_assinatura: 'Contas que nunca tiveram assinatura. Não inclui expiradas nem canceladas.',
  vencendo: 'Assinaturas ativas que vencem nos próximos 30 dias. Já estão contadas nas ativas.',
  em_atraso: 'Assinaturas com pagamento em atraso hoje.',
  expiradas: 'Assinaturas que venceram e não foram renovadas.',
  canceladas: 'Assinaturas com cancelamento pedido. O acesso segue até o vencimento.',
  acesso_recente: 'Pessoas com último acesso conhecido nos últimos 7 dias.',
  chamados_abertos: 'Pedidos de ajuda ainda não resolvidos nem encerrados, de qualquer data.',
  novos_cadastros: 'Contas criadas no período.',
  novos_assinantes: 'Pessoas cuja primeira contratação aconteceu no período.',
  renovacoes: 'Renovações registradas no período. Cada renovação conta uma vez.',
  reativacoes: 'Assinaturas expiradas ou canceladas que voltaram a valer no período.',
  cancelamentos: 'Pedidos de cancelamento feitos no período.',
  chamados_resolvidos: 'Pedidos de ajuda marcados como resolvidos no período.',
};

const SITUACAO_DO_INDICADOR: Partial<Record<IdIndicador, SituacaoAssinatura | 'sem_assinatura'>> = {
  ativas: 'ativa',
  sem_assinatura: 'sem_assinatura',
  vencendo: 'ativa',
  em_atraso: 'em_atraso',
  expiradas: 'expirada',
  canceladas: 'cancelada',
};

/** Critérios do grupo de pessoas definido pelos filtros globais. */
export const criteriosDoFiltro = (f: FiltroPainel): CriteriosCRM => ({ planoId: f.planoId, situacao: f.situacao, segmentoId: f.segmentoId });

const comPeriodo = (caminho: string, extra: URLSearchParams, f: FiltroPainel) => {
  const p = periodoNaBusca(f.periodo, extra);
  return `${caminho}?${p.toString()}`;
};

const listaCRM = (c: CriteriosCRM) => {
  const p = criteriosNaBusca(c);
  return p.size ? `/admin/assinantes?${p.toString()}` : '/admin/assinantes';
};

/** Eventos de assinatura das pessoas do grupo, dentro do período. */
export function eventosNoPeriodo(base: BaseAdministrativa, tipo: EventoAssinatura['tipo'], f: FiltroPainel, agora: Date = new Date()): EventoAssinatura[] {
  const pessoas = new Set(filtrarRegistros(base, criteriosDoFiltro(f), agora).map((r) => r.assinante.id));
  return base.eventos.filter((e) => e.tipo === tipo && pessoas.has(e.assinanteId) && noPeriodo(e.em, f.periodo)).sort((a, b) => b.em.localeCompare(a.em));
}

export function calcularIndicadores(base: BaseAdministrativa, f: FiltroPainel, agora: Date = new Date()): Indicador[] {
  const grupo = criteriosDoFiltro(f);
  const contar = (c: CriteriosCRM) => filtrarRegistros(base, { ...grupo, ...c }, agora).length;
  const pessoas = new Set(filtrarRegistros(base, grupo, agora).map((r) => r.assinante.id));
  const conflita = (id: IdIndicador) => {
    const propria = SITUACAO_DO_INDICADOR[id];
    return f.situacao !== undefined && propria !== undefined && propria !== f.situacao;
  };
  const posicao = (id: IdIndicador, titulo: string, unidade: Indicador['unidade'], c: CriteriosCRM): Indicador =>
    conflita(id) ? { id, titulo, tipo: 'posicao', unidade, valor: 0 } : { id, titulo, tipo: 'posicao', unidade, valor: contar(c), para: listaCRM({ ...grupo, ...c }) };
  const periodoCRM = (campo: 'cadastro' | 'contratacao'): CriteriosCRM => ({ [`${campo}De`]: f.periodo.de, [`${campo}Ate`]: f.periodo.ate });
  const grupoNaBusca = () => criteriosNaBusca(grupo);
  const chamados = base.chamados.filter((c) => pessoas.has(c.assinanteId));

  return [
    posicao('contas', 'Contas cadastradas', 'pessoas', {}),
    posicao('ativas', 'Assinaturas ativas', 'assinaturas', { situacao: 'ativa' }),
    posicao('vencendo', 'Vencem em até 30 dias', 'assinaturas', { venceEmDias: 30 }),
    posicao('em_atraso', 'Pagamento em atraso', 'assinaturas', { situacao: 'em_atraso' }),
    posicao('expiradas', 'Assinaturas expiradas', 'assinaturas', { situacao: 'expirada' }),
    posicao('canceladas', 'Assinaturas canceladas', 'assinaturas', { situacao: 'cancelada' }),
    posicao('sem_assinatura', 'Contas sem assinatura', 'pessoas', { situacao: 'sem_assinatura' }),
    posicao('acesso_recente', 'Acessaram nos últimos 7 dias', 'pessoas', { acesso: 'ultimos_7' }),
    {
      id: 'chamados_abertos',
      titulo: 'Pedidos de ajuda em aberto',
      tipo: 'posicao',
      unidade: 'pedidos',
      valor: chamados.filter(chamadoEmAndamento).length,
      para: `/admin/suporte/solicitacoes?${new URLSearchParams({ ...Object.fromEntries(grupoNaBusca()), grupoStatus: 'em_andamento' }).toString()}`,
    },
    { id: 'novos_cadastros', titulo: 'Novos cadastros', tipo: 'evento', unidade: 'pessoas', valor: contar(periodoCRM('cadastro')), para: listaCRM({ ...grupo, ...periodoCRM('cadastro') }) },
    { id: 'novos_assinantes', titulo: 'Novos assinantes', tipo: 'evento', unidade: 'pessoas', valor: contar(periodoCRM('contratacao')), para: listaCRM({ ...grupo, ...periodoCRM('contratacao') }) },
    { id: 'renovacoes', titulo: 'Renovações', tipo: 'evento', unidade: 'eventos', valor: eventosNoPeriodo(base, 'renovacao', f, agora).length, para: comPeriodo('/admin/assinaturas/renovacoes', new URLSearchParams({ ...Object.fromEntries(grupoNaBusca()), aba: 'realizadas' }), f) },
    { id: 'reativacoes', titulo: 'Reativações', tipo: 'evento', unidade: 'eventos', valor: eventosNoPeriodo(base, 'reativacao', f, agora).length, para: comPeriodo('/admin/assinaturas/renovacoes', new URLSearchParams({ ...Object.fromEntries(grupoNaBusca()), aba: 'reativacoes' }), f) },
    { id: 'cancelamentos', titulo: 'Cancelamentos pedidos', tipo: 'evento', unidade: 'eventos', valor: eventosNoPeriodo(base, 'cancelamento', f, agora).length, para: comPeriodo('/admin/assinaturas/cancelamentos', grupoNaBusca(), f) },
    {
      id: 'chamados_resolvidos',
      titulo: 'Pedidos de ajuda resolvidos',
      tipo: 'evento',
      unidade: 'pedidos',
      valor: chamados.filter((c) => noPeriodo(c.resolvidoEm, f.periodo)).length,
      para: comPeriodo('/admin/suporte/solicitacoes', new URLSearchParams({ ...Object.fromEntries(grupoNaBusca()), resolvidos: 'sim' }), f),
    },
  ];
}

/* Séries dos gráficos (seção 10) */

export interface PontoSerie {
  rotulo: string;
  valor: number;
  /** Registros que formam o valor. */
  para?: string;
}

const NOME_MES = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: '2-digit', timeZone: 'UTC' });
const rotuloMes = (de: DataCivil) => NOME_MES.format(new Date(`${de}T12:00:00Z`)).replace('.', '').replace(' de ', '/');

/** Novas assinaturas (primeira contratação) por mês, nos últimos 12 meses. */
export function serieNovosAssinantes(base: BaseAdministrativa, f: FiltroPainel, agora: Date = new Date()): PontoSerie[] {
  const grupo = filtrarRegistros(base, criteriosDoFiltro(f), agora);
  const datas = grupo.map((r) => dataContratacao(base, r)).filter((d): d is string => d !== null).map((d) => dataCivil(new Date(d)));
  return ultimosMeses(12, agora).map((m) => ({
    rotulo: rotuloMes(m.de),
    valor: datas.filter((d) => d >= m.de && d <= m.ate).length,
    para: listaCRM({ ...criteriosDoFiltro(f), contratacaoDe: m.de, contratacaoAte: m.ate }),
  }));
}

/** Contas existentes ao fim de cada mês: evolução da base. */
export function serieEvolucaoBase(base: BaseAdministrativa, f: FiltroPainel, agora: Date = new Date()): PontoSerie[] {
  const grupo = filtrarRegistros(base, criteriosDoFiltro(f), agora);
  const datas = grupo.map((r) => dataCivil(new Date(r.cadastradoEm)));
  return ultimosMeses(12, agora).map((m) => ({
    rotulo: rotuloMes(m.de),
    valor: datas.filter((d) => d <= m.ate).length,
    para: listaCRM({ ...criteriosDoFiltro(f), cadastroAte: m.ate }),
  }));
}

/** Eventos de um tipo por mês (renovações, cancelamentos, reativações). */
export function serieEventos(base: BaseAdministrativa, tipo: 'renovacao' | 'cancelamento' | 'reativacao', f: FiltroPainel, agora: Date = new Date()): PontoSerie[] {
  const pessoas = new Set(filtrarRegistros(base, criteriosDoFiltro(f), agora).map((r) => r.assinante.id));
  const datas = base.eventos.filter((e) => e.tipo === tipo && pessoas.has(e.assinanteId)).map((e) => dataCivil(new Date(e.em)));
  const caminho = tipo === 'cancelamento' ? '/admin/assinaturas/cancelamentos' : '/admin/assinaturas/renovacoes';
  return ultimosMeses(12, agora).map((m) => {
    const p = criteriosNaBusca(criteriosDoFiltro(f), new URLSearchParams({ periodo: 'personalizado', de: m.de, ate: m.ate }));
    if (tipo !== 'cancelamento') p.set('aba', tipo === 'renovacao' ? 'realizadas' : 'reativacoes');
    return { rotulo: rotuloMes(m.de), valor: datas.filter((d) => d >= m.de && d <= m.ate).length, para: `${caminho}?${p.toString()}` };
  });
}

/** Assinaturas ativas por plano (posição). */
export function serieAtivasPorPlano(base: BaseAdministrativa, f: FiltroPainel, agora: Date = new Date()): PontoSerie[] {
  if (f.situacao && f.situacao !== 'ativa') return [];
  const ativas = filtrarRegistros(base, { ...criteriosDoFiltro(f), situacao: 'ativa' }, agora);
  return base.planos
    .filter((p) => !f.planoId || p.id === f.planoId)
    .map((p) => ({ rotulo: p.nome, valor: ativas.filter((r) => r.assinatura?.planoId === p.id).length, para: listaCRM({ ...criteriosDoFiltro(f), situacao: 'ativa', planoId: p.id }) }))
    .filter((p) => p.valor > 0 || !base.planos.find((x) => x.nome === p.rotulo)?.arquivadoEm);
}

export const ORDEM_SITUACOES: Array<SituacaoAssinatura | 'sem_assinatura'> = ['ativa', 'em_atraso', 'pendente', 'cancelada', 'expirada', 'suspensa', 'sem_assinatura'];

/** Pessoas por situação da assinatura (posição). As categorias não se sobrepõem. */
export function serieSituacoes(base: BaseAdministrativa, f: FiltroPainel, rotulos: Record<SituacaoAssinatura | 'sem_assinatura', string>, agora: Date = new Date()): PontoSerie[] {
  const grupo = filtrarRegistros(base, criteriosDoFiltro(f), agora);
  return ORDEM_SITUACOES.map((s) => ({ rotulo: rotulos[s], valor: grupo.filter((r) => (r.assinatura?.situacao ?? 'sem_assinatura') === s).length, para: listaCRM({ ...criteriosDoFiltro(f), situacao: s }) }));
}

export const FAIXAS_VENCIMENTO = [
  { rotulo: 'Até 7 dias', de: 0, ate: 7 },
  { rotulo: '8 a 15 dias', de: 8, ate: 15 },
  { rotulo: '16 a 30 dias', de: 16, ate: 30 },
  { rotulo: '31 a 60 dias', de: 31, ate: 60 },
  { rotulo: '61 a 90 dias', de: 61, ate: 90 },
] as const;

/** Vencimentos previstos das assinaturas ativas, em faixas de dias a partir de hoje. */
export function serieVencimentos(base: BaseAdministrativa, f: FiltroPainel, agora: Date = new Date()): PontoSerie[] {
  if (f.situacao && f.situacao !== 'ativa') return [];
  const ativas = filtrarRegistros(base, { ...criteriosDoFiltro(f), situacao: 'ativa' }, agora);
  return FAIXAS_VENCIMENTO.map((faixa) => {
    const de = hojeMais(faixa.de, agora);
    const ate = hojeMais(faixa.ate, agora);
    const p = criteriosNaBusca(criteriosDoFiltro(f), new URLSearchParams({ de, ate }));
    return {
      rotulo: faixa.rotulo,
      valor: ativas.filter((r) => r.assinatura && diasAte(r.assinatura.vencimento, agora) >= faixa.de && diasAte(r.assinatura.vencimento, agora) <= faixa.ate).length,
      para: `/admin/assinaturas/vencimentos?${p.toString()}`,
    };
  });
}

/* Renovações (seção 24) */

export interface ResumoRenovacoes {
  previstas: RegistroCRM[];
  pendentes: RegistroCRM[];
  comPagamentoPendente: RegistroCRM[];
  naoConcluidas: RegistroCRM[];
  realizadas: EventoAssinatura[];
  reativacoes: EventoAssinatura[];
  /** Taxa só existe com denominador maior que zero. */
  taxa: { numerador: number; denominador: number; valor: number | null };
}

export function resumirRenovacoes(base: BaseAdministrativa, f: FiltroPainel, agora: Date = new Date()): ResumoRenovacoes {
  const grupo = filtrarRegistros(base, criteriosDoFiltro(f), agora);
  const vencendo = grupo.filter((r) => r.assinatura?.situacao === 'ativa' && r.assinatura.planoId !== PLANO_GRATIS && diasAte(r.assinatura.vencimento, agora) >= 0 && diasAte(r.assinatura.vencimento, agora) <= 30);
  const pagamentosRenovacao = (id: string) => base.pagamentos.filter((p) => p.assinanteId === id && p.operacao === 'renovacao');
  const realizadas = eventosNoPeriodo(base, 'renovacao', f, agora);
  const naoRenovadas = grupo.filter(
    (r) => r.assinatura && ['expirada', 'em_atraso', 'cancelada'].includes(r.assinatura.situacao) && noPeriodo(r.assinatura.vencimento, f.periodo),
  ).length;
  const denominador = realizadas.length + naoRenovadas;
  return {
    previstas: vencendo.filter((r) => r.assinatura?.recorrente),
    pendentes: [...vencendo.filter((r) => !r.assinatura?.recorrente && !r.assinatura?.mudancaProgramada), ...grupo.filter((r) => r.assinatura?.situacao === 'em_atraso')],
    comPagamentoPendente: grupo.filter((r) => pagamentosRenovacao(r.assinante.id).some((p) => p.situacao === 'aguardando' || p.situacao === 'processando')),
    naoConcluidas: grupo.filter((r) => {
      const lista = pagamentosRenovacao(r.assinante.id).filter((p) => noPeriodo(p.criadoEm, f.periodo));
      const falhou = lista.some((p) => p.situacao === 'recusado' || p.situacao === 'expirado');
      return falhou && !lista.some((p) => p.situacao === 'confirmado');
    }),
    realizadas,
    reativacoes: eventosNoPeriodo(base, 'reativacao', f, agora),
    taxa: { numerador: realizadas.length, denominador, valor: denominador > 0 ? realizadas.length / denominador : null },
  };
}

/* Cancelamentos (seção 25) */

export interface LinhaCancelamento {
  evento: EventoAssinatura;
  registro: RegistroCRM;
  /** Fim do acesso: o vencimento da assinatura cancelada (PD-020). */
  dataEfetiva: string | null;
  comAcesso: boolean;
  reativadaEm: string | null;
  ultimoPagamentoConfirmado: string | null;
  reembolsoPedido: boolean;
}

export function listarCancelamentos(base: BaseAdministrativa, f: FiltroPainel, agora: Date = new Date()): LinhaCancelamento[] {
  const porId = new Map(base.registros.map((r) => [r.assinante.id, r]));
  return eventosNoPeriodo(base, 'cancelamento', f, agora).flatMap((evento) => {
    const registro = porId.get(evento.assinanteId);
    if (!registro) return [];
    const reativacao = base.eventos.filter((e) => e.assinanteId === evento.assinanteId && e.tipo === 'reativacao' && e.em > evento.em).sort((a, b) => a.em.localeCompare(b.em))[0];
    const pagamentos = base.pagamentos.filter((p) => p.assinanteId === evento.assinanteId);
    const confirmado = pagamentos.filter((p) => p.confirmadoEm).sort((a, b) => (b.confirmadoEm ?? '').localeCompare(a.confirmadoEm ?? ''))[0];
    return [
      {
        evento,
        registro,
        dataEfetiva: registro.assinatura?.situacao === 'cancelada' ? registro.assinatura.vencimento : null,
        comAcesso: avaliarAcesso(registro.assinatura, agora).acessoConteudo,
        reativadaEm: reativacao?.em ?? null,
        ultimoPagamentoConfirmado: confirmado?.confirmadoEm ?? null,
        reembolsoPedido: pagamentos.some((p) => p.reembolso !== null),
      },
    ];
  });
}

/** Motivos informados, contados como foram escolhidos. "Não informado" nunca vira motivo inferido. */
export function contarMotivos(linhas: LinhaCancelamento[]): Array<{ motivo: string; quantidade: number }> {
  const contagem = new Map<string, number>();
  for (const l of linhas) {
    const motivo = l.evento.motivo?.trim() || 'Não informado';
    contagem.set(motivo, (contagem.get(motivo) ?? 0) + 1);
  }
  return [...contagem.entries()].map(([motivo, quantidade]) => ({ motivo, quantidade })).sort((a, b) => b.quantidade - a.quantidade || a.motivo.localeCompare(b.motivo, 'pt-BR'));
}
