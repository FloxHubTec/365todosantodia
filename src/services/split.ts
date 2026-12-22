/**
 * Split financeiro, beneficiários, carteiras e saques (PROMPT 13; RN-11, RN-12 e RN-18). Telas
 * chamam só este serviço. A base são as vendas da central financeira (mesmos registros); os
 * cálculos ficam em utils/split. Cada ação confere a permissão no serviço, guarda histórico e
 * deixa registro da operação. Nada é transferido: na Fase 2 o servidor e o provedor decidem.
 */
import { repositorios } from '@/adapters';
import { AVISO_GERENCIAL, PARAMETROS_DEMONSTRATIVOS } from '@/config/financeiro';
import { clienteConsulta } from '@/lib/consulta';
import { NOME_BENEFICIARIO, ROTULO_SITUACAO_SAQUE } from '@/config/split';
import type { Beneficiario, BeneficiarioChave, Centavos, ConfiguracaoGateway, DataCivil, Id, MetodoPagamento, RegraSplit, Saque, StatusCadastral } from '@/types';
import { ErroAcesso, ErroEditorial } from '@/types/erros';
import { gerarCsvTabela, type ColunaCsv } from '@/utils/csv';
import { pode } from './permissoes';
import {
  antecipacaoEstimada,
  BENEFICIARIOS,
  carteiraDe,
  conciliarSplit,
  distribuirVenda,
  encadearRegras,
  lancamentosDe,
  recebimentosFuturos,
  regraVigenteEm,
  ROTULO_SITUACAO_DISTRIBUICAO,
  ROTULO_STATUS_LANCAMENTO,
  ROTULO_TIPO_LANCAMENTO,
  saqueAtivo,
  simularSplit,
  situacaoRegra,
  situacaoSaqueEm,
  TEXTO_SAQUE_RECUSADO,
  validarNovaRegra,
  validarSaque,
  type Carteira,
  type ConciliacaoSplit,
  type DistribuicaoSplit,
  type EntradaSimulacao,
  type Lancamento,
  type NovaRegra,
  type SituacaoConciliacaoSplit,
  type SituacaoDistribuicao,
  type StatusLancamento,
  type TipoLancamento,
  entraNoFechamento,
  fechamentoPorMes,
  somarFechamentos,
} from '@/utils/split';
import { somar } from '@/utils/financeiro';
import { dataCivil, formatarData, formatarMoeda, formatarNumero } from '@/utils/formatacao';
import { carregarContextoFinanceiro, type TabelaRelatorioFinanceiro } from './financeiro';
import { exigir, registrarOperacao, type Operador } from './gestao';

/* ---------- Escopo de cada operador (seção 24) ---------- */

/**
 * Carteira própria: o ADM Master opera a da FloxHub; a equipe do 365 com acesso à carteira, a do
 * 365. Ninguém movimenta a carteira da outra empresa.
 */
export function beneficiarioProprio(op: Operador | null): BeneficiarioChave | null {
  if (!op) return null;
  if (op.perfil === 'master') return 'floxhub';
  return pode(op.ctx, 'carteira', 'visualizar') ? 'casa365' : null;
}

/** Carteiras que o operador pode consultar: a própria; o ADM Master consulta as duas. */
export function carteirasVisiveis(op: Operador | null): BeneficiarioChave[] {
  if (!op) return [];
  if (op.perfil === 'master') return [...BENEFICIARIOS];
  const proprio = beneficiarioProprio(op);
  return proprio ? [proprio] : [];
}

function exigirCarteira(op: Operador | null, b: BeneficiarioChave): asserts op is Operador {
  exigir(op, 'carteira', 'visualizar');
  if (!carteirasVisiveis(op).includes(b)) throw new ErroAcesso('sem_permissao');
}

/* ---------- Carga única ---------- */

interface ContextoSplit {
  fin: Awaited<ReturnType<typeof carregarContextoFinanceiro>>;
  regras: RegraSplit[];
  distribuicoes: DistribuicaoSplit[];
  saques: Saque[];
  lancamentos: Record<BeneficiarioChave, Lancamento[]>;
  hoje: DataCivil;
}

async function carregar(agora: Date): Promise<ContextoSplit> {
  // Uma carga por dia para todas as telas do split: elas releem a mesma base.
  return clienteConsulta.fetchQuery({
    queryKey: ['base', 'split', dataCivil(agora)],
    queryFn: async () => {
      const [fin, regras, saquesBrutos] = await Promise.all([carregarContextoFinanceiro(agora), repositorios.split.listarRegras(), repositorios.split.listarSaques()]);
      const distribuicoes = fin.vendas.map((v) => distribuirVenda(v, regras)).filter((d): d is DistribuicaoSplit => d !== null);
      const saques = saquesBrutos.map((s) => situacaoSaqueEm(s, agora)).sort((a, b) => b.solicitadoEm.localeCompare(a.solicitadoEm));
      const hoje = dataCivil(agora);
      const lancamentos = { floxhub: lancamentosDe('floxhub', distribuicoes, saques, { hoje }), casa365: lancamentosDe('casa365', distribuicoes, saques, { hoje }) };
      return { fin, regras, distribuicoes, saques, lancamentos, hoje };
    },
  });
}

const pessoaDe = (ctx: ContextoSplit, id: Id) => {
  const r = ctx.fin.pessoas.get(id);
  return { nome: r?.assinante.nome ?? 'Conta removida', numero: r?.assinante.numeroPublico ?? '' };
};

const busca = (base: string, params: Record<string, string | number | boolean | null | undefined>) => {
  const q = new URLSearchParams();
  if (params.de && params.ate) q.set('periodo', 'personalizado');
  for (const [k, v] of Object.entries(params)) if (v !== null && v !== undefined && v !== '' && v !== false) q.set(k, v === true ? '1' : String(v));
  const texto = q.toString();
  return texto ? `${base}?${texto}` : base;
};

export const ROTA_DISTRIBUICAO = '/admin/financeiro/distribuicao';
export const ROTA_CARTEIRA = '/admin/financeiro/carteira';
export const ROTA_EXTRATO = '/admin/financeiro/extrato';
export const ROTA_RECEBIMENTOS = '/admin/financeiro/recebimentos-futuros';
export const ROTA_SAQUES = '/admin/financeiro/saques';
export const ROTA_CONCILIACAO_SPLIT = '/admin/financeiro/conciliacao-split';

/* ---------- Distribuição por venda (seções 7 a 10) ---------- */

export interface FiltroDistribuicao {
  de?: DataCivil | null;
  ate?: DataCivil | null;
  situacao?: SituacaoDistribuicao | null;
  metodo?: MetodoPagamento | null;
  /** Só vendas com pagamento confirmado (exclui as que aguardam pagamento). */
  confirmadas?: boolean;
  /** Só vendas com reembolso, estorno, contestação ou ajuste. */
  comAjuste?: boolean;
  busca?: string;
}

export interface LinhaDistribuicao extends DistribuicaoSplit {
  nome: string;
  numero: string;
}

const normalizar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function filtrarDistribuicoes(linhas: LinhaDistribuicao[], f: FiltroDistribuicao): LinhaDistribuicao[] {
  const termo = normalizar(f.busca?.trim() ?? '');
  return linhas.filter((d) => {
    if (f.de && d.referencia < f.de) return false;
    if (f.ate && d.referencia > f.ate) return false;
    if (f.situacao && d.situacao !== f.situacao) return false;
    if (f.metodo && d.metodo !== f.metodo) return false;
    if (f.confirmadas && d.situacao === 'pendente') return false;
    if (f.comAjuste && d.ajustes.length === 0) return false;
    if (termo && !normalizar(`${d.nome} ${d.numero} ${d.vendaId} ${d.planoNome}`).includes(termo)) return false;
    return true;
  });
}

const linhasDistribuicao = (ctx: ContextoSplit): LinhaDistribuicao[] => ctx.distribuicoes.map((d) => ({ ...d, ...pessoaDe(ctx, d.assinanteId) }));

export async function listarDistribuicoes(op: Operador | null, f: FiltroDistribuicao, agora: Date = new Date()): Promise<LinhaDistribuicao[]> {
  exigir(op, 'distribuicao_financeira', 'visualizar');
  return filtrarDistribuicoes(linhasDistribuicao(await carregar(agora)), f);
}

/** Fechamento do 365 no período: total, mês a mês e quantas vendas ficaram fora da soma. */
export async function obterFechamento(op: Operador | null, periodo: { de: DataCivil; ate: DataCivil }, agora: Date = new Date()) {
  exigir(op, 'distribuicao_financeira', 'visualizar');
  const ctx = await carregar(agora);
  const pagas = filtrarDistribuicoes(linhasDistribuicao(ctx), { ...periodo, confirmadas: true });
  const impostoVigenteBp = regraVigenteEm(ctx.regras, ctx.hoje).parametros?.impostoPercentualBp ?? 0;
  return {
    total: somarFechamentos(pagas),
    meses: fechamentoPorMes(pagas),
    foraDoFechamento: pagas.filter((d) => !entraNoFechamento(d)).length,
    impostoVigenteBp,
    impostoVigenteTexto: `${(impostoVigenteBp / 100).toLocaleString('pt-BR')}%`,
  };
}

export interface FichaDistribuicao {
  distribuicao: LinhaDistribuicao;
  conciliacao: ConciliacaoSplit;
  /** Lançamentos desta venda nas carteiras que o operador pode ver. */
  lancamentos: Lancamento[];
  cobranca: 'recorrente' | 'unica';
}

export async function obterDistribuicaoVenda(op: Operador | null, vendaId: Id, agora: Date = new Date()): Promise<FichaDistribuicao | null> {
  exigir(op, 'distribuicao_financeira', 'visualizar');
  const ctx = await carregar(agora);
  const d = linhasDistribuicao(ctx).find((x) => x.vendaId === vendaId);
  if (!d) return null;
  const todos = [...ctx.lancamentos.floxhub, ...ctx.lancamentos.casa365];
  const visiveis = carteirasVisiveis(op);
  return {
    distribuicao: d,
    conciliacao: conciliarSplit(d, todos, ctx.hoje),
    lancamentos: todos.filter((l) => l.vendaId === vendaId && visiveis.includes(l.beneficiario)),
    cobranca: ctx.fin.vendas.find((v) => v.id === vendaId)?.condicoes.cobranca ?? 'unica',
  };
}

/* ---------- Painéis FloxHub e 365 (seções 13 e 14) ---------- */

export interface IndicadorSplit {
  chave: string;
  titulo: string;
  valor: number;
  formato: 'moeda' | 'numero';
  definicao: string;
  criterio: string;
  para: string;
}

export interface PainelSplit {
  beneficiario: BeneficiarioChave;
  indicadores: IndicadorSplit[];
  carteira: Carteira | null;
  regraVigente: RegraSplit;
  alertas: Array<{ texto: string; para: string }>;
  /** Só no painel consolidado do ADM Master: as duas carteiras lado a lado. */
  carteiras: Carteira[];
}

/**
 * Painel de uma beneficiária. O da FloxHub (C18) exige `split:visualizar`; o do 365 (B40), acesso
 * à distribuição. Indicadores de carteira só aparecem a quem pode abrir a carteira.
 */
export async function obterPainelSplit(op: Operador | null, b: BeneficiarioChave, periodo: { de: DataCivil; ate: DataCivil }, agora: Date = new Date()): Promise<PainelSplit> {
  exigir(op, b === 'floxhub' ? 'split' : 'distribuicao_financeira', 'visualizar');
  const ctx = await carregar(agora);
  const { de, ate } = periodo;
  const linhas = linhasDistribuicao(ctx);
  const noPeriodo = filtrarDistribuicoes(linhas, { de, ate });
  const confirmadas = filtrarDistribuicoes(linhas, { de, ate, confirmadas: true });
  const comAjuste = filtrarDistribuicoes(linhas, { de, ate, comAjuste: true });
  const verCarteira = op !== null && pode(op.ctx, 'carteira', 'visualizar') && carteirasVisiveis(op).includes(b);
  const carteira = verCarteira ? carteiraDe(b, ctx.lancamentos[b]) : null;
  const conciliacoes = ctx.distribuicoes.filter((d) => d.situacao !== 'pendente').map((d) => conciliarSplit(d, [...ctx.lancamentos.floxhub, ...ctx.lancamentos.casa365], ctx.hoje));
  const divergencias = conciliacoes.filter((c) => c.situacao === 'divergencia').length;
  const saquesDoB = ctx.saques.filter((s) => s.beneficiarioId === b);
  const criterioVendas = 'Data da confirmação do pagamento (ou do registro, se ainda aguarda pagamento)';
  const posicao = 'Posição de hoje, calculada dos lançamentos';
  const linkD = (f: Partial<Record<keyof FiltroDistribuicao, string | number | boolean | null>>) => busca(ROTA_DISTRIBUICAO, { de, ate, ...f });
  const doB = (d: DistribuicaoSplit) => (b === 'floxhub' ? d.floxhubBrutoCentavos : d.casa365BrutoCentavos);
  const ind = (chave: string, titulo: string, valor: number, formato: 'moeda' | 'numero', definicao: string, criterio: string, para: string): IndicadorSplit => ({ chave, titulo, valor, formato, definicao, criterio, para });
  const qb = `beneficiario=${b}`;
  const indicadores: IndicadorSplit[] = [
    ind('vendas', 'Vendas da plataforma', confirmadas.length, 'numero', 'Vendas com pagamento confirmado.', criterioVendas, linkD({ confirmadas: true })),
    ind('bruto', 'Valor bruto comercializado', somar(confirmadas.map((d) => d.valorBrutoCentavos)), 'moeda', 'Soma do valor das vendas confirmadas, antes de tarifas.', criterioVendas, linkD({ confirmadas: true })),
    ind('contratada', b === 'floxhub' ? 'Remuneração contratada FloxHub' : 'Remuneração FloxHub correspondente', somar(noPeriodo.map((d) => d.floxhubBrutoCentavos)), 'moeda', 'R$ por mês contratado, pela regra guardada em cada venda, inclusive as que aguardam pagamento.', criterioVendas, linkD({})),
    ind(
      'confirmado',
      b === 'floxhub' ? 'Valores confirmados FloxHub' : 'Receita bruta atribuída ao 365',
      somar(confirmadas.map(doB)),
      'moeda',
      b === 'floxhub' ? 'Parte da FloxHub nas vendas com pagamento confirmado, antes de tarifas.' : 'Valor das vendas confirmadas menos a remuneração da FloxHub, antes de tarifas.',
      criterioVendas,
      linkD({ confirmadas: true }),
    ),
    ind('liquida', b === 'floxhub' ? 'Valor líquido FloxHub' : 'Receita líquida própria', somar(confirmadas.map((d) => (b === 'floxhub' ? d.liquidoFloxhubCentavos : d.liquido365Centavos))), 'moeda', 'Parte da empresa menos as tarifas atribuídas a ela. Tarifas sem responsável definido não entram.', criterioVendas, linkD({ confirmadas: true })),
    ind('ajustes', 'Vendas com ajustes', comAjuste.length, 'numero', 'Vendas com reembolso, estorno, contestação ou ajuste financeiro. A divisão desses valores ainda depende de decisão.', criterioVendas, linkD({ comAjuste: true })),
    ind('divergencias', 'Divergências de distribuição', divergencias, 'numero', 'Vendas em que o registrado pelo provedor (simulado) não fecha com o previsto.', 'Todas as vendas confirmadas', busca(ROTA_CONCILIACAO_SPLIT, { situacao: 'divergencia' })),
  ];
  if (carteira) {
    indicadores.push(
      ind('a_receber', b === 'floxhub' ? 'Recebimentos futuros' : 'Recebimentos futuros próprios', carteira.aReceberCentavos, 'moeda', 'Parcelas confirmadas ainda não liquidadas, menos tarifas atribuídas e reservadas. Estimativa, não garantia.', posicao, `${ROTA_RECEBIMENTOS}?${qb}`),
      ind('disponivel', b === 'floxhub' ? 'Saldo disponível (demonstrativo)' : 'Saldo próprio disponível', carteira.disponivelCentavos, 'moeda', 'Repasses liquidados menos tarifas, reservas e saques.', posicao, `${ROTA_CARTEIRA}?${qb}`),
      ind('tarifas', b === 'floxhub' ? 'Tarifas próprias' : 'Tarifas pertinentes', carteira.tarifasCentavos, 'moeda', 'Tarifas atribuídas a esta empresa pela regra de cada venda.', posicao, `${ROTA_EXTRATO}?${qb}&tipo=tarifa`),
      ind('transferido', 'Valores transferidos', carteira.transferidoCentavos, 'moeda', 'Saques simulados concluídos.', posicao, `${ROTA_SAQUES}?${qb}&situacao=concluido`),
      ind('saques', b === 'floxhub' ? 'Saques' : 'Saques próprios', saquesDoB.length, 'numero', 'Pedidos de saque desta empresa, em qualquer situação.', 'Todos os pedidos', `${ROTA_SAQUES}?${qb}`),
    );
  }
  const alertas: PainelSplit['alertas'] = [];
  const incompativeis = linhas.filter((d) => d.situacao === 'incompativel').length;
  if (incompativeis) alertas.push({ texto: `${formatarNumero(incompativeis)} venda(s) não cobrem a remuneração da FloxHub e precisam de tratamento comercial.`, para: busca(ROTA_DISTRIBUICAO, { situacao: 'incompativel' }) });
  const reservadas = linhas.filter((d) => d.situacao === 'bloqueada').length;
  if (reservadas) alertas.push({ texto: `${formatarNumero(reservadas)} venda(s) com valores reservados por reembolso, estorno ou contestação até a definição da divisão.`, para: busca(ROTA_DISTRIBUICAO, { situacao: 'bloqueada' }) });
  if (carteira && carteira.tarifasReservadasCentavos > 0) alertas.push({ texto: `${formatarMoeda(carteira.tarifasReservadasCentavos)} em tarifas sem responsável definido ficam reservados até a decisão.`, para: `${ROTA_EXTRATO}?${qb}&tipo=reserva_tarifa` });
  return {
    beneficiario: b,
    indicadores,
    carteira,
    regraVigente: regraVigenteEm(ctx.regras, ctx.hoje),
    alertas,
    carteiras: op?.perfil === 'master' && b === 'floxhub' ? BENEFICIARIOS.map((x) => carteiraDe(x, ctx.lancamentos[x])) : [],
  };
}

/* ---------- Simulador (seção 12) ---------- */

export async function regraParaSimular(op: Operador | null, agora: Date = new Date()): Promise<RegraSplit> {
  exigir(op, 'distribuicao_financeira', 'visualizar');
  return regraVigenteEm(await repositorios.split.listarRegras(), dataCivil(agora));
}

/** Não grava nada: nem venda, nem cobrança, nem lançamento, nem registro de operação. */
export function simular(op: Operador | null, e: EntradaSimulacao) {
  exigir(op, 'distribuicao_financeira', 'visualizar');
  return simularSplit(e, PARAMETROS_DEMONSTRATIVOS);
}

/* ---------- Conciliação do split (seção 22) ---------- */

export interface LinhaConciliacaoSplit extends ConciliacaoSplit {
  distribuicao: LinhaDistribuicao;
}

export async function obterConciliacaoSplit(op: Operador | null, situacao: SituacaoConciliacaoSplit | null, agora: Date = new Date()) {
  exigir(op, 'distribuicao_financeira', 'visualizar');
  const ctx = await carregar(agora);
  const todos = [...ctx.lancamentos.floxhub, ...ctx.lancamentos.casa365];
  const linhas: LinhaConciliacaoSplit[] = linhasDistribuicao(ctx)
    .filter((d) => d.situacao !== 'pendente')
    .map((d) => ({ ...conciliarSplit(d, todos, ctx.hoje), distribuicao: d }));
  const contagem = { conciliado: 0, pendente: 0, divergencia: 0 } as Record<SituacaoConciliacaoSplit, number>;
  for (const l of linhas) contagem[l.situacao] += 1;
  // Conferência por carteira: o saldo vem só dos lançamentos e saque nunca passa do liquidado.
  const carteiras = carteirasVisiveis(op).map((b) => {
    const c = carteiraDe(b, ctx.lancamentos[b]);
    const sacado = somar(ctx.saques.filter((s) => s.beneficiarioId === b && saqueAtivo(s)).map((s) => s.valorCentavos));
    return { beneficiario: b, liquidadoCentavos: c.liquidadoCentavos, reservadoCentavos: c.tarifasReservadasCentavos, sacadoCentavos: sacado, disponivelCentavos: c.disponivelCentavos, confere: c.disponivelCentavos >= 0 && sacado <= c.liquidadoCentavos };
  });
  return { linhas: situacao ? linhas.filter((l) => l.situacao === situacao) : linhas, contagem, carteiras };
}

/* ---------- Carteira, extrato e recebimentos (seções 15 a 17 e 20) ---------- */

export interface ResumoCarteira {
  carteira: Carteira;
  beneficiario: Pick<Beneficiario, 'id' | 'nomeFantasia' | 'carteiraId' | 'contaDestino'>;
  proprio: boolean;
  ultimos: Lancamento[];
}

async function beneficiarioPublico(b: BeneficiarioChave) {
  const lista = await repositorios.split.listarBeneficiarios();
  const x = lista.find((y) => y.id === b);
  if (!x) throw new ErroAcesso('dados_invalidos');
  return { id: x.id, nomeFantasia: x.nomeFantasia, carteiraId: x.carteiraId, contaDestino: x.contaDestino };
}

export async function obterCarteira(op: Operador | null, b: BeneficiarioChave, agora: Date = new Date()): Promise<ResumoCarteira> {
  exigirCarteira(op, b);
  const ctx = await carregar(agora);
  const lancamentos = ctx.lancamentos[b];
  return { carteira: carteiraDe(b, lancamentos), beneficiario: await beneficiarioPublico(b), proprio: beneficiarioProprio(op) === b, ultimos: [...lancamentos].reverse().slice(0, 8) };
}

export interface FiltroExtrato {
  de?: DataCivil | null;
  ate?: DataCivil | null;
  tipo?: TipoLancamento | null;
  status?: StatusLancamento | null;
  busca?: string;
}

export function filtrarExtrato(lista: Lancamento[], f: FiltroExtrato): Lancamento[] {
  const termo = normalizar(f.busca?.trim() ?? '');
  return lista.filter((l) => {
    if (f.de && l.data < f.de) return false;
    if (f.ate && l.data > f.ate) return false;
    if (f.tipo && l.tipo !== f.tipo) return false;
    if (f.status && l.status !== f.status) return false;
    if (termo && !normalizar(`${l.descricao} ${l.identificador} ${l.vendaId ?? ''}`).includes(termo)) return false;
    return true;
  });
}

/** Extrato da beneficiária, do mais recente ao mais antigo. Nunca mistura as duas empresas. */
export async function listarExtrato(op: Operador | null, b: BeneficiarioChave, f: FiltroExtrato, agora: Date = new Date()): Promise<Lancamento[]> {
  exigirCarteira(op, b);
  const ctx = await carregar(agora);
  return filtrarExtrato(ctx.lancamentos[b], f).reverse();
}

export type ColunaExtrato = 'data' | 'tipo' | 'id' | 'venda' | 'entrada' | 'saida' | 'tarifa' | 'ajuste' | 'status' | 'saldo';
export const COLUNAS_EXPORTACAO_EXTRATO: Array<{ chave: ColunaExtrato; titulo: string }> = [
  { chave: 'data', titulo: 'Data' },
  { chave: 'tipo', titulo: 'Tipo' },
  { chave: 'id', titulo: 'Identificador' },
  { chave: 'venda', titulo: 'Venda' },
  { chave: 'entrada', titulo: 'Entrada' },
  { chave: 'saida', titulo: 'Saída' },
  { chave: 'tarifa', titulo: 'Tarifa' },
  { chave: 'ajuste', titulo: 'Ajuste' },
  { chave: 'status', titulo: 'Situação' },
  { chave: 'saldo', titulo: 'Saldo disponível' },
];

export async function exportarExtrato(op: Operador | null, b: BeneficiarioChave, f: FiltroExtrato, colunasEscolhidas: ColunaExtrato[], descricao: string, agora: Date = new Date()) {
  exigirCarteira(op, b);
  exigir(op, 'carteira', 'exportar');
  if (!colunasEscolhidas.length) throw new ErroAcesso('dados_invalidos');
  const lista = await listarExtrato(op, b, f, agora);
  if (!lista.length) throw new ErroAcesso('dados_invalidos');
  const reais = (c: Centavos) => (c / 100).toFixed(2).replace('.', ',');
  const todas: ColunaCsv<Lancamento>[] = [
    { chave: 'data', titulo: 'Data', valor: (l) => formatarData(`${l.data}T12:00:00-03:00`) },
    { chave: 'tipo', titulo: 'Tipo', valor: (l) => ROTULO_TIPO_LANCAMENTO[l.tipo] },
    { chave: 'id', titulo: 'Identificador', valor: (l) => l.identificador },
    { chave: 'venda', titulo: 'Venda', valor: (l) => l.vendaId ?? '' },
    { chave: 'entrada', titulo: 'Entrada', valor: (l) => reais(l.entradaCentavos) },
    { chave: 'saida', titulo: 'Saída', valor: (l) => reais(l.saidaCentavos) },
    { chave: 'tarifa', titulo: 'Tarifa', valor: (l) => reais(l.tarifaCentavos) },
    { chave: 'ajuste', titulo: 'Ajuste', valor: (l) => reais(l.ajusteCentavos) },
    { chave: 'status', titulo: 'Situação', valor: (l) => ROTULO_STATUS_LANCAMENTO[l.status] },
    { chave: 'saldo', titulo: 'Saldo disponível', valor: (l) => (l.saldoCentavos === null ? '' : reais(l.saldoCentavos)) },
  ];
  const colunas = todas.filter((c) => colunasEscolhidas.includes(c.chave as ColunaExtrato));
  await registrarOperacao(op, 'carteira', 'exportar', { tipo: 'exportacao', id: null, rotulo: `Extrato ${NOME_BENEFICIARIO[b]} (CSV)` }, `${lista.length} lançamentos; filtros: ${descricao}; colunas: ${colunas.map((c) => c.titulo).join(', ')}`);
  return { nome: `extrato-${b}-${dataCivil(agora)}.csv`, conteudo: gerarCsvTabela(colunas, lista), quantidade: lista.length };
}

export async function obterRecebimentosFuturos(op: Operador | null, b: BeneficiarioChave, agora: Date = new Date()) {
  exigirCarteira(op, b);
  const ctx = await carregar(agora);
  const linhas = recebimentosFuturos(b, ctx.distribuicoes).map((r) => ({ ...r, ...pessoaDe(ctx, ctx.distribuicoes.find((d) => d.vendaId === r.vendaId)?.assinanteId ?? '') }));
  return {
    linhas,
    previstoCentavos: somar(linhas.map((l) => l.previstoCentavos)),
    liquidoCentavos: somar(linhas.map((l) => l.liquidoPrevistoCentavos)),
    antecipacao: antecipacaoEstimada(linhas, PARAMETROS_DEMONSTRATIVOS),
  };
}

/* ---------- Saques (seções 18 e 19) ---------- */

export interface FiltroSaques {
  beneficiario: BeneficiarioChave | null;
  situacao?: Saque['situacao'] | null;
}

/** Sem beneficiária: todos os saques (C20), só para o ADM Master. */
export async function listarSaques(op: Operador | null, f: FiltroSaques, agora: Date = new Date()): Promise<Saque[]> {
  if (f.beneficiario) exigirCarteira(op, f.beneficiario);
  else {
    exigir(op, 'split', 'visualizar');
  }
  const ctx = await carregar(agora);
  return ctx.saques.filter((s) => (!f.beneficiario || s.beneficiarioId === f.beneficiario) && (!f.situacao || s.situacao === f.situacao));
}

export async function obterSaque(op: Operador | null, id: Id, agora: Date = new Date()): Promise<Saque | null> {
  exigir(op, 'carteira', 'visualizar');
  const s = (await carregar(agora)).saques.find((x) => x.id === id) ?? null;
  if (s && !carteirasVisiveis(op).includes(s.beneficiarioId)) throw new ErroAcesso('sem_permissao');
  return s;
}

export async function prepararSaque(op: Operador | null, agora: Date = new Date()) {
  exigir(op, 'saques', 'criar');
  const b = beneficiarioProprio(op);
  if (!b) throw new ErroAcesso('sem_permissao');
  const ctx = await carregar(agora);
  const hoje = dataCivil(agora);
  return {
    beneficiario: await beneficiarioPublico(b),
    disponivelCentavos: carteiraDe(b, ctx.lancamentos[b]).disponivelCentavos,
    sacadoHojeCentavos: somar(ctx.saques.filter((s) => s.beneficiarioId === b && saqueAtivo(s) && dataCivil(new Date(s.solicitadoEm)) === hoje).map((s) => s.valorCentavos)),
  };
}

/**
 * Pedido simulado. Só da carteira própria, até o saldo disponível e os limites; a mesma chave
 * devolve o pedido já registrado (duplo clique não duplica). Nada é transferido.
 */
export async function solicitarSaque(op: Operador | null, pedido: { beneficiario: BeneficiarioChave; valorCentavos: Centavos; chave: string }, agora: Date = new Date()): Promise<Saque> {
  exigir(op, 'saques', 'criar');
  const existente = (await repositorios.split.listarSaques()).find((s) => s.chaveIdempotencia === pedido.chave);
  if (existente) return existente;
  const proprio = beneficiarioProprio(op);
  const ctx = await carregar(agora);
  const hoje = dataCivil(agora);
  const beneficiario = (await repositorios.split.listarBeneficiarios()).find((x) => x.id === pedido.beneficiario);
  const motivo = validarSaque({
    valorCentavos: pedido.valorCentavos,
    beneficiario: pedido.beneficiario,
    proprio,
    disponivelCentavos: carteiraDe(pedido.beneficiario, ctx.lancamentos[pedido.beneficiario]).disponivelCentavos,
    sacadoHojeCentavos: somar(ctx.saques.filter((s) => s.beneficiarioId === pedido.beneficiario && saqueAtivo(s) && dataCivil(new Date(s.solicitadoEm)) === hoje).map((s) => s.valorCentavos)),
    contaValidada: beneficiario?.contaDestino.validada ?? false,
  });
  if (motivo === 'outro_beneficiario') throw new ErroAcesso('sem_permissao');
  if (motivo || !beneficiario) throw new ErroEditorial(TEXTO_SAQUE_RECUSADO[motivo ?? 'conta_nao_validada'], [{ campo: 'valor', texto: TEXTO_SAQUE_RECUSADO[motivo ?? 'conta_nao_validada'] }]);
  const em = agora.toISOString();
  const numero = ctx.saques.length + 1;
  const saque: Saque = {
    id: `saque-${crypto.randomUUID()}`,
    codigo: `SQ-${String(numero).padStart(4, '0')}`,
    beneficiarioId: pedido.beneficiario,
    valorCentavos: pedido.valorCentavos,
    contaDestinoId: beneficiario.contaDestino.id,
    contaDestinoDescricao: beneficiario.contaDestino.descricao,
    situacao: 'em_processamento',
    solicitadoEm: em,
    solicitadoPor: op.autor.nome,
    chaveIdempotencia: pedido.chave,
    concluidoEm: null,
    historico: [{ em, situacao: 'em_processamento', texto: 'Saque solicitado na demonstração. Nenhum valor será transferido.' }],
  };
  const registrado = await repositorios.split.registrarSaque(saque);
  await repositorios.split.registrarHistorico({ por: op.autor.nome, acao: 'saque_solicitado', alvoId: registrado.id, detalhe: `Saque ${registrado.codigo} de ${formatarMoeda(registrado.valorCentavos)} da carteira ${NOME_BENEFICIARIO[registrado.beneficiarioId]}` });
  await registrarOperacao(op, 'saques', 'criar', { tipo: 'saque', id: registrado.id, rotulo: registrado.codigo }, `${formatarMoeda(registrado.valorCentavos)}, ${NOME_BENEFICIARIO[registrado.beneficiarioId]}, simulado`);
  return registrado;
}

/* ---------- Regras de split (seção 3) ---------- */

export async function listarRegras(op: Operador | null, agora: Date = new Date()) {
  exigir(op, 'split', 'visualizar');
  const regras = await repositorios.split.listarRegras();
  const hoje = dataCivil(agora);
  return regras.map((r) => ({ ...r, situacao: situacaoRegra(r, regras, hoje) })).sort((a, b) => b.vigenteDesde.localeCompare(a.vigenteDesde));
}

/** Nova versão a partir de uma data futura. Vendas registradas mantêm a versão delas. */
export async function criarRegra(op: Operador | null, nova: NovaRegra, agora: Date = new Date()): Promise<RegraSplit> {
  exigir(op, 'split', 'criar');
  const regras = await repositorios.split.listarRegras();
  const faltas = validarNovaRegra(nova, regras, dataCivil(agora));
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);
  const regra: RegraSplit = { ...nova, observacao: nova.observacao.trim(), vigenteAte: null, criadaEm: agora.toISOString(), criadaPor: op.autor.nome };
  const encadeadas = encadearRegras(regras, regra);
  await repositorios.split.salvarRegras(encadeadas);
  await repositorios.split.registrarHistorico({ por: op.autor.nome, acao: 'regra_criada', alvoId: regra.versao, detalhe: `Versão ${regra.versao}: ${formatarMoeda(regra.valorMesFloxhubCentavos)} por mês a partir de ${formatarData(`${regra.vigenteDesde}T12:00:00-03:00`)}. Motivo: ${regra.observacao}` });
  await registrarOperacao(op, 'split', 'criar', { tipo: 'regra_split', id: regra.versao, rotulo: `Regra ${regra.versao}` }, `${formatarMoeda(regra.valorMesFloxhubCentavos)} por mês a partir de ${regra.vigenteDesde}`);
  return encadeadas.find((r) => r.versao === regra.versao) ?? regra;
}

/* ---------- Beneficiários (seções 5 e 6) ---------- */

export async function listarBeneficiarios(op: Operador | null): Promise<Beneficiario[]> {
  exigir(op, 'split', 'visualizar');
  return repositorios.split.listarBeneficiarios();
}

/** Empresas do modelo que ainda não têm cadastro. São duas, fixas. */
export function beneficiariosFaltando(lista: Beneficiario[]): BeneficiarioChave[] {
  return (['floxhub', 'casa365'] as BeneficiarioChave[]).filter((chave) => !lista.some((b) => b.id === chave));
}

/**
 * Cria a beneficiária que falta, com o mínimo para ela existir e aparecer no detalhe.
 * Wallet ID, CNPJ, conta e credenciais são completados na ficha, nunca inventados aqui.
 */
export async function criarBeneficiario(
  op: Operador | null,
  chave: BeneficiarioChave,
  contato: { nomeFantasia: string; contatoEmail: string; contatoTelefone: string },
  motivo: string,
  agora: Date = new Date(),
): Promise<Beneficiario> {
  exigir(op, 'split', 'criar');
  const lista = await repositorios.split.listarBeneficiarios();
  if (lista.some((b) => b.id === chave)) {
    throw new ErroEditorial('Beneficiário já cadastrado.', [{ campo: 'chave', texto: 'Esta empresa já tem cadastro. Abra a ficha para editar.' }]);
  }
  const faltas: Array<{ campo: string; texto: string }> = [];
  if (contato.nomeFantasia.trim().length < 2) faltas.push({ campo: 'nomeFantasia', texto: 'Informe o nome fantasia.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contato.contatoEmail.trim())) faltas.push({ campo: 'contatoEmail', texto: 'Informe um e-mail válido.' });
  if (motivo.trim().length < 10) faltas.push({ campo: 'motivo', texto: 'Explique o motivo em pelo menos 10 caracteres.' });
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);

  const nome = contato.nomeFantasia.trim();
  const novo: Beneficiario = {
    id: chave,
    razaoSocial: nome,
    nomeFantasia: nome,
    cnpj: '',
    responsavelLegal: '',
    contatoEmail: contato.contatoEmail.trim(),
    contatoTelefone: contato.contatoTelefone.trim(),
    contaGateway: null,
    carteiraId: `pendente-${chave}`,
    statusCadastral: 'em_preparacao',
    contaDestino: { id: `conta-${chave}`, descricao: '', titular: '', validada: false },
    chavePix: null,
    administradoresFinanceiros: [],
    estruturas: [],
    atualizadoEm: agora.toISOString(),
    atualizadoPor: op.autor.nome,
  };
  await repositorios.split.salvarBeneficiario(novo);
  await repositorios.split.registrarHistorico({ por: op.autor.nome, acao: 'beneficiario_criado', alvoId: chave, detalhe: `Criado: ${nome}. Motivo: ${motivo.trim()}` });
  await registrarOperacao(op, 'split', 'criar', { tipo: 'beneficiario', id: chave, rotulo: nome }, 'Beneficiário criado');
  return novo;
}

export async function obterBeneficiario(op: Operador | null, id: BeneficiarioChave, agora: Date = new Date()) {
  exigir(op, 'split', 'visualizar');
  const [lista, regras, historico, admins, funcoes] = await Promise.all([
    repositorios.split.listarBeneficiarios(),
    repositorios.split.listarRegras(),
    repositorios.split.listarHistorico(),
    repositorios.administracao.listarAdministradores(),
    repositorios.administracao.listarFuncoes(),
  ]);
  const b = lista.find((x) => x.id === id);
  if (!b) return null;
  // Administradores financeiros vêm das funções: quem tem acesso à carteira do 365. A FloxHub é operada pelo ADM Master.
  const comCarteira = new Set(funcoes.filter((f) => f.ativa && f.permissoes.some((p) => p.modulo === 'carteira')).map((f) => f.id));
  const autorizados =
    id === 'floxhub'
      ? ['ADM Master (Operação FloxHub)']
      : admins.filter((a) => a.administrador.situacao === 'ativo' && (a.administrador.funcaoIds.some((f) => comCarteira.has(f)) || a.administrador.permissoesIndividuais.some((p) => p.modulo === 'carteira' && p.tipo === 'concessao'))).map((a) => a.usuario.nome);
  return { beneficiario: b, administradores: autorizados, regra: regraVigenteEm(regras, dataCivil(agora)), historico: historico.filter((h) => h.alvoId === id) };
}

export interface MudancaBeneficiario {
  nomeFantasia: string;
  contatoEmail: string;
  contatoTelefone: string;
  statusCadastral: StatusCadastral;
  /** Dados cadastrais e do provedor, editáveis pelo ADM Master. */
  razaoSocial?: string;
  cnpj?: string;
  /** Wallet ID da conta Asaas: destino do split e das transferências. */
  carteiraId?: string;
  chavePix?: string;
  contaDestino?: Beneficiario['contaDestino'];
}

const NOMES_CAMPO_BENEFICIARIO = {
  nomeFantasia: 'nome fantasia',
  contatoEmail: 'e-mail de contato',
  contatoTelefone: 'telefone de contato',
  statusCadastral: 'situação cadastral',
  razaoSocial: 'razão social',
  cnpj: 'CNPJ',
  carteiraId: 'Wallet ID',
  chavePix: 'chave PIX',
  contaDestino: 'conta de destino',
} as const;

/** Cadastro, contato e dados do provedor. O Wallet ID é o identificador da carteira Asaas. */
export async function alterarBeneficiario(op: Operador | null, id: BeneficiarioChave, m: MudancaBeneficiario, motivo: string, agora: Date = new Date()): Promise<Beneficiario> {
  exigir(op, 'split', 'editar');
  const atual = (await repositorios.split.listarBeneficiarios()).find((x) => x.id === id);
  if (!atual) throw new ErroAcesso('dados_invalidos');
  const faltas: Array<{ campo: string; texto: string }> = [];
  if (m.nomeFantasia.trim().length < 2) faltas.push({ campo: 'nomeFantasia', texto: 'Informe o nome fantasia.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.contatoEmail.trim())) faltas.push({ campo: 'contatoEmail', texto: 'Informe um e-mail válido.' });
  if (m.cnpj !== undefined && m.cnpj.trim() && m.cnpj.replace(/\D/g, '').length !== 14) faltas.push({ campo: 'cnpj', texto: 'O CNPJ precisa ter 14 números.' });
  if (m.carteiraId !== undefined && m.carteiraId.trim().length < 8) faltas.push({ campo: 'carteiraId', texto: 'Informe o Wallet ID da conta Asaas (formato de identificador único).' });
  if (m.contaDestino && (!m.contaDestino.descricao.trim() || !m.contaDestino.titular.trim())) faltas.push({ campo: 'contaDestino', texto: 'Informe a descrição e o titular da conta de destino.' });
  if (motivo.trim().length < 10) faltas.push({ campo: 'motivo', texto: 'Explique o motivo em pelo menos 10 caracteres.' });
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);

  const novo: Beneficiario = {
    ...atual,
    nomeFantasia: m.nomeFantasia.trim(),
    contatoEmail: m.contatoEmail.trim(),
    contatoTelefone: m.contatoTelefone.trim(),
    statusCadastral: m.statusCadastral,
    razaoSocial: m.razaoSocial?.trim() || atual.razaoSocial,
    cnpj: m.cnpj?.trim() || atual.cnpj,
    carteiraId: m.carteiraId?.trim() || atual.carteiraId,
    chavePix: m.chavePix === undefined ? atual.chavePix : m.chavePix.trim() || null,
    contaDestino: m.contaDestino ?? atual.contaDestino,
    atualizadoEm: agora.toISOString(),
    atualizadoPor: op.autor.nome,
  };
  const mudou = (Object.keys(NOMES_CAMPO_BENEFICIARIO) as Array<keyof typeof NOMES_CAMPO_BENEFICIARIO>).filter(
    (k) => JSON.stringify(atual[k] ?? null) !== JSON.stringify(novo[k] ?? null),
  );
  if (!mudou.length) throw new ErroEditorial('Nada foi alterado.', [{ campo: 'nomeFantasia', texto: 'Altere pelo menos um campo.' }]);
  await repositorios.split.salvarBeneficiario(novo);
  await repositorios.split.registrarHistorico({ por: op.autor.nome, acao: 'beneficiario_alterado', alvoId: id, detalhe: `Alterado: ${mudou.map((k) => NOMES_CAMPO_BENEFICIARIO[k]).join(', ')}. Motivo: ${motivo.trim()}` });
  await registrarOperacao(op, 'split', 'editar', { tipo: 'beneficiario', id, rotulo: novo.nomeFantasia }, `Alterado: ${mudou.map((k) => NOMES_CAMPO_BENEFICIARIO[k]).join(', ')}`);
  return novo;
}

/* ---------- Configuração prevista do provedor (seção 23) ---------- */

export async function obterGateway(op: Operador | null): Promise<{ config: ConfiguracaoGateway; historico: Awaited<ReturnType<typeof repositorios.split.listarHistorico>> }> {
  exigir(op, 'integracoes', 'visualizar');
  const [config, historico] = await Promise.all([repositorios.split.obterGateway(), repositorios.split.listarHistorico()]);
  return { config, historico: historico.filter((h) => h.acao === 'gateway_alterado') };
}

/** Registra o que foi verificado na documentação do provedor. Nenhum campo de credencial existe. */
export async function salvarGateway(op: Operador | null, c: Pick<ConfiguracaoGateway, 'provedorEmAvaliacao' | 'capacidades'>, motivo: string, agora: Date = new Date()): Promise<ConfiguracaoGateway> {
  exigir(op, 'integracoes', 'editar');
  if (motivo.trim().length < 10) throw new ErroEditorial('Explique o que foi verificado.', [{ campo: 'motivo', texto: 'Explique o que foi verificado em pelo menos 10 caracteres.' }]);
  const novo: ConfiguracaoGateway = { ...c, atualizadoEm: agora.toISOString(), atualizadoPor: op.autor.nome };
  await repositorios.split.salvarGateway(novo);
  await repositorios.split.registrarHistorico({ por: op.autor.nome, acao: 'gateway_alterado', alvoId: 'gateway', detalhe: motivo.trim() });
  await registrarOperacao(op, 'integracoes', 'editar', { tipo: 'integracao', id: 'pagamentos', rotulo: 'Provedor de pagamento' }, 'Verificação de capacidades registrada (sem conexão e sem credenciais)');
  return novo;
}

/* ---------- Relatórios (seção 25) ---------- */

export type TipoRelatorioSplit = 'spl_distribuicao' | 'spl_floxhub' | 'spl_365' | 'spl_tarifas' | 'spl_recebimentos' | 'spl_extratos' | 'spl_saques' | 'spl_ajustes' | 'spl_divergencias' | 'spl_conciliacao';

export const RELATORIOS_SPLIT: Record<TipoRelatorioSplit, { titulo: string; descricao: string; modulo: 'distribuicao_financeira' | 'carteira' }> = {
  spl_distribuicao: { titulo: 'Distribuição por venda', descricao: 'Valor de cada venda dividido entre FloxHub e 365, com tarifas e situação.', modulo: 'distribuicao_financeira' },
  spl_floxhub: { titulo: 'Remuneração FloxHub', descricao: 'Remuneração contratual da FloxHub por venda, pela regra guardada.', modulo: 'distribuicao_financeira' },
  spl_365: { titulo: 'Receita atribuída ao 365', descricao: 'Parte do 365 em cada venda, bruta e líquida.', modulo: 'distribuicao_financeira' },
  spl_tarifas: { titulo: 'Tarifas por empresa', descricao: 'Tarifas atribuídas a cada empresa e as que ainda não têm responsável.', modulo: 'distribuicao_financeira' },
  spl_recebimentos: { titulo: 'Recebimentos futuros', descricao: 'Parcelas a liquidar das carteiras que você pode ver.', modulo: 'carteira' },
  spl_extratos: { titulo: 'Extratos', descricao: 'Lançamentos das carteiras que você pode ver.', modulo: 'carteira' },
  spl_saques: { titulo: 'Saques', descricao: 'Pedidos de saque das carteiras que você pode ver.', modulo: 'carteira' },
  spl_ajustes: { titulo: 'Ajustes', descricao: 'Reembolsos, estornos, contestações e ajustes com a divisão a definir.', modulo: 'distribuicao_financeira' },
  spl_divergencias: { titulo: 'Divergências', descricao: 'Vendas em que o registrado não fecha com o previsto.', modulo: 'distribuicao_financeira' },
  spl_conciliacao: { titulo: 'Conciliação do split', descricao: 'Situação da conciliação do split de cada venda confirmada.', modulo: 'distribuicao_financeira' },
};

export async function gerarTabelaSplit(op: Operador | null, tipo: TipoRelatorioSplit, periodo: { de: DataCivil; ate: DataCivil }, agora: Date = new Date()): Promise<TabelaRelatorioFinanceiro> {
  exigir(op, RELATORIOS_SPLIT[tipo].modulo, 'visualizar');
  const ctx = await carregar(agora);
  const m = formatarMoeda;
  const visiveis = carteirasVisiveis(op);
  const linhas = filtrarDistribuicoes(linhasDistribuicao(ctx), { ...periodo, confirmadas: true });
  const todos = [...ctx.lancamentos.floxhub, ...ctx.lancamentos.casa365];
  const resultado = (colunas: TabelaRelatorioFinanceiro['colunas'], l: TabelaRelatorioFinanceiro['linhas'], indicadores: TabelaRelatorioFinanceiro['indicadores']) => ({ colunas, linhas: l, indicadores, aviso: AVISO_GERENCIAL });
  const pessoa = [
    { chave: 'numero', titulo: 'Número' },
    { chave: 'nome', titulo: 'Assinante' },
  ];
  const base = (d: LinhaDistribuicao, extra: Record<string, string>) => ({ id: d.vendaId, assinanteId: d.assinanteId, celulas: { data: formatarData(`${d.referencia}T12:00:00-03:00`), numero: d.numero, nome: d.nome, plano: d.planoNome, valor: m(d.valorBrutoCentavos), ...extra } });
  const colsBase = [{ chave: 'data', titulo: 'Confirmação' }, ...pessoa, { chave: 'plano', titulo: 'Plano' }, { chave: 'valor', titulo: 'Valor da venda', numero: true }];
  switch (tipo) {
    case 'spl_distribuicao':
      return resultado(
        [...colsBase, { chave: 'regra', titulo: 'Regra' }, { chave: 'floxhub', titulo: 'FloxHub', numero: true }, { chave: 'casa365', titulo: '365', numero: true }, { chave: 'tarifas', titulo: 'Tarifas', numero: true }, { chave: 'situacao', titulo: 'Situação' }],
        linhas.map((d) => base(d, { regra: d.regra.versao, floxhub: m(d.floxhubBrutoCentavos), casa365: m(d.casa365BrutoCentavos), tarifas: m(d.tarifas.total), situacao: ROTULO_SITUACAO_DISTRIBUICAO[d.situacao] })),
        [
          { rotulo: 'Vendas', valor: formatarNumero(linhas.length) },
          { rotulo: 'Valor das vendas', valor: m(somar(linhas.map((d) => d.valorBrutoCentavos))) },
        ],
      );
    case 'spl_floxhub':
      return resultado(
        [...colsBase, { chave: 'meses', titulo: 'Meses', numero: true }, { chave: 'regra', titulo: 'Regra' }, { chave: 'floxhub', titulo: 'Remuneração', numero: true }, { chave: 'liquido', titulo: 'Líquido', numero: true }],
        linhas.map((d) => base(d, { meses: String(d.meses), regra: `${d.regra.versao} (${m(d.regra.valorMesFloxhubCentavos)} por mês)`, floxhub: m(d.floxhubBrutoCentavos), liquido: m(d.liquidoFloxhubCentavos) })),
        [{ rotulo: 'Remuneração FloxHub', valor: m(somar(linhas.map((d) => d.floxhubBrutoCentavos))) }],
      );
    case 'spl_365':
      return resultado(
        [...colsBase, { chave: 'bruto', titulo: 'Parte do 365', numero: true }, { chave: 'tarifas', titulo: 'Tarifas do 365', numero: true }, { chave: 'liquido', titulo: 'Líquido do 365', numero: true }],
        linhas.map((d) => base(d, { bruto: m(d.casa365BrutoCentavos), tarifas: m(d.tarifas.casa365), liquido: m(d.liquido365Centavos) })),
        [
          { rotulo: 'Receita bruta do 365', valor: m(somar(linhas.map((d) => d.casa365BrutoCentavos))) },
          { rotulo: 'Receita líquida do 365', valor: m(somar(linhas.map((d) => d.liquido365Centavos))) },
        ],
      );
    case 'spl_tarifas':
      return resultado(
        [...colsBase, { chave: 'total', titulo: 'Tarifas', numero: true }, { chave: 'floxhub', titulo: 'FloxHub', numero: true }, { chave: 'casa365', titulo: '365', numero: true }, { chave: 'sem', titulo: 'Sem responsável', numero: true }],
        linhas.map((d) => base(d, { total: m(d.tarifas.total), floxhub: m(d.tarifas.floxhub), casa365: m(d.tarifas.casa365), sem: m(d.tarifas.semResponsavel) })),
        [
          { rotulo: 'Tarifas', valor: m(somar(linhas.map((d) => d.tarifas.total))) },
          { rotulo: 'Sem responsável definido', valor: m(somar(linhas.map((d) => d.tarifas.semResponsavel))) },
        ],
      );
    case 'spl_recebimentos': {
      const lista = visiveis.flatMap((b) => recebimentosFuturos(b, ctx.distribuicoes).filter((r) => r.dataEstimada >= periodo.de && r.dataEstimada <= periodo.ate).map((r) => ({ ...r, b })));
      return resultado(
        [{ chave: 'data', titulo: 'Data estimada' }, { chave: 'empresa', titulo: 'Empresa' }, { chave: 'plano', titulo: 'Plano' }, { chave: 'parcela', titulo: 'Parcela' }, { chave: 'previsto', titulo: 'Previsto', numero: true }, { chave: 'liquido', titulo: 'Líquido estimado', numero: true }],
        lista.map((r) => ({ id: `${r.pagamentoId}:${r.parcela}:${r.b}`, assinanteId: null, celulas: { data: formatarData(`${r.dataEstimada}T12:00:00-03:00`), empresa: NOME_BENEFICIARIO[r.b], plano: r.planoNome, parcela: r.parcela, previsto: m(r.previstoCentavos), liquido: m(r.liquidoPrevistoCentavos) } })),
        [{ rotulo: 'Líquido estimado', valor: m(somar(lista.map((r) => r.liquidoPrevistoCentavos))) }],
      );
    }
    case 'spl_extratos': {
      const lista = visiveis.flatMap((b) => filtrarExtrato(ctx.lancamentos[b], periodo));
      return resultado(
        [{ chave: 'data', titulo: 'Data' }, { chave: 'empresa', titulo: 'Empresa' }, { chave: 'tipo', titulo: 'Tipo' }, { chave: 'descricao', titulo: 'Descrição' }, { chave: 'entrada', titulo: 'Entrada', numero: true }, { chave: 'saida', titulo: 'Saída', numero: true }, { chave: 'status', titulo: 'Situação' }],
        lista.map((l) => ({ id: `${l.id}`, assinanteId: null, celulas: { data: formatarData(`${l.data}T12:00:00-03:00`), empresa: NOME_BENEFICIARIO[l.beneficiario], tipo: ROTULO_TIPO_LANCAMENTO[l.tipo], descricao: l.descricao, entrada: m(l.entradaCentavos), saida: m(l.saidaCentavos), status: ROTULO_STATUS_LANCAMENTO[l.status] } })),
        [{ rotulo: 'Lançamentos', valor: formatarNumero(lista.length) }],
      );
    }
    case 'spl_saques': {
      const lista = ctx.saques.filter((s) => visiveis.includes(s.beneficiarioId) && dataCivil(new Date(s.solicitadoEm)) >= periodo.de && dataCivil(new Date(s.solicitadoEm)) <= periodo.ate);
      return resultado(
        [{ chave: 'data', titulo: 'Pedido' }, { chave: 'codigo', titulo: 'Código' }, { chave: 'empresa', titulo: 'Empresa' }, { chave: 'valor', titulo: 'Valor', numero: true }, { chave: 'situacao', titulo: 'Situação' }],
        lista.map((s) => ({ id: s.id, assinanteId: null, celulas: { data: formatarData(s.solicitadoEm), codigo: s.codigo, empresa: NOME_BENEFICIARIO[s.beneficiarioId], valor: m(s.valorCentavos), situacao: ROTULO_SITUACAO_SAQUE[s.situacao] } })),
        [{ rotulo: 'Transferido (simulado)', valor: m(somar(lista.filter((s) => s.situacao === 'concluido').map((s) => s.valorCentavos))) }],
      );
    }
    case 'spl_ajustes': {
      const lista = linhas.flatMap((d) => d.ajustes.map((a) => ({ d, a })));
      return resultado(
        [...colsBase, { chave: 'tipo', titulo: 'Ajuste' }, { chave: 'ajuste', titulo: 'Valor do ajuste', numero: true }, { chave: 'tarifa', titulo: 'Tarifa não recuperada', numero: true }, { chave: 'divisao', titulo: 'Divisão' }],
        lista.map(({ d, a }) => ({ ...base(d, { tipo: a.descricao, ajuste: m(a.valorCentavos), tarifa: m(a.tarifaNaoRecuperadaCentavos), divisao: 'A definir' }), id: `${d.vendaId}:${a.id}` })),
        [{ rotulo: 'Ajustes', valor: formatarNumero(lista.length) }],
      );
    }
    case 'spl_divergencias':
    case 'spl_conciliacao': {
      const lista = linhas.map((d) => ({ d, c: conciliarSplit(d, todos, ctx.hoje) })).filter((x) => tipo === 'spl_conciliacao' || x.c.situacao === 'divergencia');
      const ROTULO = { conciliado: 'Conciliado', pendente: 'Aguardando liquidação', divergencia: 'Com divergência' } as const;
      return resultado(
        [...colsBase, { chave: 'situacao', titulo: 'Conciliação' }, { chave: 'motivo', titulo: 'O que não fecha' }],
        lista.map(({ d, c }) => base(d, { situacao: ROTULO[c.situacao], motivo: c.divergencias.join(' ') || 'Nada' })),
        [{ rotulo: tipo === 'spl_conciliacao' ? 'Vendas conferidas' : 'Vendas com divergência', valor: formatarNumero(lista.length) }],
      );
    }
  }
}

export { NOME_BENEFICIARIO };
