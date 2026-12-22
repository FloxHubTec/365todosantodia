/**
 * Regras financeiras puras (PROMPT 12, seções 5 a 19; RN-10, RN-11 e RN-17). Fonte única dos
 * cálculos: vendas, parcelas, tarifas, liquidação, estados, transações, contas a receber,
 * conciliação, cupons e distribuição entre as empresas. Tudo em centavos inteiros; arredondamento
 * só em `percentual` e em `dividirEmParcelas`. Nada aqui altera dado: só lê e calcula.
 */
import { REGRA_FINANCEIRA_VIGENTE } from '@/config/comercial';
import { PARAMETROS_DEMONSTRATIVOS, PARAMETROS_POR_VERSAO, ROTULO_ESTADO_FINANCEIRO, ROTULO_LIQUIDACAO, ROTULO_SITUACAO_OCORRENCIA } from '@/config/financeiro';
import { REGRA_SPLIT_INICIAL } from '@/config/split';
import type {
  AjusteFinanceiro,
  AnaliseConciliacao,
  Centavos,
  CondicoesContratadas,
  Cupom,
  DataCivil,
  DataISO,
  EstadoFinanceiro,
  Id,
  MetodoPagamento,
  OcorrenciaFinanceira,
  OperacaoAssinatura,
  Pagamento,
  ParametrosFinanceiros,
  Plano,
  RegistroExterno,
  RegraSplit,
  SituacaoLiquidacao,
  SituacaoPagamento,
  TipoTransacao,
} from '@/types';
import { dividirEmParcelas } from './comercial';
import { somarDias } from './datas';
import { dataCivil } from './formatacao';

/* ---------- Precisão (seção 19) ---------- */

/** Percentual em pontos-base sobre um valor em centavos, arredondado ao centavo mais próximo. */
export function percentual(valor: Centavos, pontosBase: number): Centavos {
  if (!Number.isInteger(valor) || valor < 0) throw new RangeError('Valor em centavos inválido.');
  return Math.round((valor * pontosBase) / 10_000);
}

/** Soma de centavos sem ponto flutuante acumulado. */
export const somar = (valores: Centavos[]): Centavos => valores.reduce((t, v) => t + v, 0);

export const naoNegativo = (v: Centavos) => Number.isInteger(v) && v >= 0;

/* ---------- Distribuição entre as empresas (RN-11) ---------- */

export interface DistribuicaoVenda {
  regraVersao: string;
  floxhubCentavos: Centavos;
  casa365Centavos: Centavos;
  /** Falso quando o valor não cobre o repasse da FloxHub: a confirmação fica impedida (seção 17). */
  valida: boolean;
}

/**
 * Valores brutos por empresa (RN-11, fórmula). A versão vem das condições guardadas na
 * contratação e o valor por mês vem dessa versão (PROMPT 13): nova versão nunca muda venda antiga.
 */
export function distribuicaoDaVenda(valor: Centavos, meses: number, regraVersao: string = REGRA_FINANCEIRA_VIGENTE.versao, regras: RegraSplit[] = [REGRA_SPLIT_INICIAL]): DistribuicaoVenda {
  const regra = regras.find((r) => r.versao === regraVersao) ?? REGRA_SPLIT_INICIAL;
  const floxhub = regra.valorMesFloxhubCentavos * meses;
  return { regraVersao, floxhubCentavos: Math.min(floxhub, valor), casa365Centavos: Math.max(0, valor - floxhub), valida: valor >= floxhub && valor > 0 };
}

/* ---------- Parâmetros, parcelas, tarifas e liquidação (seções 10, 12 e 16) ---------- */

export const parametrosDe = (p: Pick<Pagamento, 'parametrosVersao'>): ParametrosFinanceiros => PARAMETROS_POR_VERSAO[p.parametrosVersao ?? ''] ?? PARAMETROS_DEMONSTRATIVOS;

export interface ParcelaFinanceira {
  pagamentoId: Id;
  numero: number;
  de: number;
  valorCentavos: Centavos;
  tarifaEstimadaCentavos: Centavos;
  liquidoEstimadoCentavos: Centavos;
  liquidacaoPrevista: DataCivil;
}

/** Tarifa estimada de uma parcela pelos parâmetros guardados no pagamento. */
export function tarifaEstimada(metodo: MetodoPagamento, valorParcela: Centavos, numero: number, totalParcelas: number, parametros: ParametrosFinanceiros): Centavos {
  const t = parametros.tarifas;
  const regra = (r: { fixoCentavos: number; percentualBp: number; aplicada: boolean }) => (r.aplicada ? r.fixoCentavos + percentual(valorParcela, r.percentualBp) : 0);
  if (metodo === 'pix') return numero === 1 ? regra(t.pix) + regra(t.processamento) : 0;
  // Provedor com faixas: o percentual segue o número de parcelas e a parte fixa é cobrada uma vez por venda.
  const faixas = parametros.faixasParcelamentoCartao;
  if (faixas && t.cartao.aplicada) {
    const bp = faixas.find((f) => totalParcelas <= f.ateParcelas)?.percentualBp ?? t.cartao.percentualBp;
    return (numero === 1 ? t.cartao.fixoCentavos : 0) + percentual(valorParcela, bp) + regra(t.processamento);
  }
  return regra(t.cartao) + regra(t.processamento) + (totalParcelas > 1 ? regra(t.parcelamento) : 0);
}

/** Parcelas de um pagamento confirmado, com tarifa e liquidação previstas. Sem confirmação, nenhuma. */
export function cronograma(p: Pick<Pagamento, 'id' | 'metodo' | 'parcelas' | 'valorCentavos' | 'confirmadoEm' | 'parametrosVersao'>): ParcelaFinanceira[] {
  if (!p.confirmadoEm) return [];
  const parametros = parametrosDe(p);
  const base = dataCivil(new Date(p.confirmadoEm));
  const valores = dividirEmParcelas(p.valorCentavos, p.metodo === 'pix' ? 1 : p.parcelas);
  return valores.map((valor, i) => {
    const numero = i + 1;
    const tarifa = tarifaEstimada(p.metodo, valor, numero, valores.length, parametros);
    return {
      pagamentoId: p.id,
      numero,
      de: valores.length,
      valorCentavos: valor,
      tarifaEstimadaCentavos: tarifa,
      liquidoEstimadoCentavos: valor - tarifa,
      liquidacaoPrevista: somarDias(base, p.metodo === 'pix' ? parametros.liquidacaoPixDias : numero * parametros.liquidacaoCartaoDias),
    };
  });
}

/* ---------- Transições (seção 8) ---------- */

/** O que a equipe ou o provedor podem mudar na situação de um pagamento. O resto é recusado. */
const TRANSICOES: Partial<Record<SituacaoPagamento, SituacaoPagamento[]>> = {
  iniciado: ['aguardando', 'cancelado'],
  aguardando: ['processando', 'confirmado', 'recusado', 'expirado', 'cancelado'],
  processando: ['confirmado', 'recusado', 'cancelado'],
  confirmado: ['reembolsado', 'estornado', 'contestacao'],
  contestacao: ['confirmado', 'estornado'],
};

export const transicaoPermitida = (de: SituacaoPagamento, para: SituacaoPagamento) => (TRANSICOES[de] ?? []).includes(para);

/* ---------- Vendas (seções 5, 6 e 8) ---------- */

export interface ParcelaComSituacao extends ParcelaFinanceira {
  situacao: SituacaoLiquidacao;
  externo: RegistroExterno | null;
}

export interface VendaFinanceira {
  id: Id;
  assinanteId: Id;
  operacao: OperacaoAssinatura;
  condicoes: CondicoesContratadas;
  metodo: MetodoPagamento;
  parcelas: number;
  origem: 'aplicativo' | 'demonstracao';
  /** Da mais antiga à mais recente. */
  cobrancas: Pagamento[];
  /** Cobrança que vale para a venda: a última confirmada que não foi estornada (ou a última confirmada). */
  pagamento: Pagamento | null;
  criadaEm: DataISO;
  confirmadaEm: DataISO | null;
  /** Valor das condições guardadas na contratação (antes de desconto, sem cupons na Fase 1). */
  valorBrutoCentavos: Centavos;
  descontoCentavos: Centavos;
  valorFinalCentavos: Centavos;
  /** Soma das cobranças confirmadas, inclusive as estornadas depois. */
  valorPagoCentavos: Centavos;
  parcelasFinanceiras: ParcelaComSituacao[];
  tarifaEstimadaCentavos: Centavos;
  /** Só o que o provedor informou. Null quando nenhuma tarifa foi registrada. */
  tarifaRegistradaCentavos: Centavos | null;
  reembolsadoCentavos: Centavos;
  estornadoCentavos: Centavos;
  contestadoCentavos: Centavos;
  ajustesCentavos: Centavos;
  /** Pago menos tarifas (registradas ou, na falta, estimadas), reembolsos e estornos, mais ajustes. */
  liquidoCentavos: Centavos;
  /** Falso quando alguma tarifa do líquido ainda é estimada. */
  liquidoDefinitivo: boolean;
  estado: EstadoFinanceiro;
  ocorrencias: OcorrenciaFinanceira[];
  ajustes: AjusteFinanceiro[];
  reembolsoPendente: boolean;
  distribuicao: DistribuicaoVenda;
}

const ABERTA: SituacaoPagamento[] = ['iniciado', 'aguardando', 'processando'];
export const cobrancaEmAberto = (p: Pick<Pagamento, 'situacao'>) => ABERTA.includes(p.situacao);
const confirmadaAlgumaVez = (p: Pagamento) => p.confirmadoEm !== null;
const ocorrenciaAberta = (o: OcorrenciaFinanceira) => o.tipo === 'chargeback' && (o.situacao === 'em_contestacao' || o.situacao === 'contestado');

function estadoSemPagamento(ultima: Pagamento): EstadoFinanceiro {
  switch (ultima.situacao) {
    case 'iniciado':
      return 'criado';
    case 'aguardando':
      return 'pendente';
    case 'processando':
      return 'em_processamento';
    case 'recusado':
      return 'recusado';
    case 'expirado':
      return 'expirado';
    case 'estornado':
      return 'estornado';
    default:
      return 'cancelado';
  }
}

export interface EntradaVendas {
  pagamentos: Pagamento[];
  ocorrencias: OcorrenciaFinanceira[];
  externos: RegistroExterno[];
  ajustes: AjusteFinanceiro[];
  /** Versões da regra de split (PROMPT 13). Sem lista: só a inicial. */
  regras?: RegraSplit[];
}

/** Agrupa as cobranças do checkout em vendas e calcula valores e situação. Mesmos registros, nenhuma cópia. */
export function montarVendas({ pagamentos, ocorrencias, externos, ajustes, regras }: EntradaVendas): VendaFinanceira[] {
  const grupos = new Map<Id, Pagamento[]>();
  for (const p of pagamentos) {
    const id = p.vendaId ?? p.id;
    grupos.set(id, [...(grupos.get(id) ?? []), p]);
  }
  const externosPor = new Map<string, RegistroExterno>(externos.map((e) => [`${e.pagamentoId}:${e.parcela}`, e]));
  const vendas: VendaFinanceira[] = [];
  for (const [id, lista] of grupos) {
    const cobrancas = [...lista].sort((a, b) => a.criadoEm.localeCompare(b.criadoEm) || a.id.localeCompare(b.id));
    const ultima = cobrancas[cobrancas.length - 1] as Pagamento;
    const confirmadas = cobrancas.filter(confirmadaAlgumaVez);
    const pagamento = [...confirmadas].reverse().find((p) => p.situacao !== 'estornado') ?? confirmadas[confirmadas.length - 1] ?? null;
    const doGrupo = new Set(cobrancas.map((c) => c.id));
    const ocorr = ocorrencias.filter((o) => doGrupo.has(o.pagamentoId)).sort((a, b) => a.ocorridaEm.localeCompare(b.ocorridaEm));
    const aj = ajustes.filter((a) => a.vendaId === id).sort((a, b) => a.registradoEm.localeCompare(b.registradoEm));
    const estornoDe = (pid: Id) => ocorr.some((o) => o.tipo === 'estorno' && o.pagamentoId === pid);
    const retidoEm = (pid: Id) => ocorr.some((o) => o.pagamentoId === pid && ocorrenciaAberta(o));

    const parcelas: ParcelaComSituacao[] = confirmadas.flatMap((c) =>
      cronograma(c).map((parcela) => {
        const externo = externosPor.get(`${c.id}:${parcela.numero}`) ?? null;
        const situacao: SituacaoLiquidacao = externo?.liquidadoEm ? 'liquidada' : estornoDe(c.id) ? 'cancelada' : retidoEm(c.id) ? 'retida' : 'prevista';
        return { ...parcela, situacao, externo };
      }),
    );
    const valorPago = somar(confirmadas.map((c) => c.valorCentavos));
    const reembolsos = confirmadas.filter((c) => c.reembolso?.situacao === 'aprovado');
    const reembolsado = somar(reembolsos.map((c) => c.reembolso?.valorAprovadoCentavos ?? c.valorCentavos));
    const estornado = somar(ocorr.filter((o) => o.tipo === 'estorno').map((o) => o.valorCentavos));
    const contestado = somar(ocorr.filter(ocorrenciaAberta).map((o) => o.valorCentavos));
    const ajustesTotal = somar(aj.map((a) => a.valorCentavos));
    // Parcela estornada antes de liquidar não gera tarifa; as demais usam a registrada ou a estimada.
    const comTarifa = parcelas.filter((p) => p.situacao !== 'cancelada');
    const tarifaEstimadaTotal = somar(comTarifa.map((p) => p.tarifaEstimadaCentavos));
    const registradas = comTarifa.filter((p) => p.externo?.liquidadoEm);
    const tarifaRegistrada = registradas.length ? somar(registradas.map((p) => p.externo?.tarifaCentavos ?? 0)) : null;
    const tarifaUsada = somar(comTarifa.map((p) => (p.externo?.liquidadoEm ? p.externo.tarifaCentavos : p.tarifaEstimadaCentavos)));

    let estado: EstadoFinanceiro;
    if (!pagamento) estado = estadoSemPagamento(ultima);
    else if (pagamento.situacao === 'estornado') estado = 'estornado';
    else {
      const aberta = ocorr.find((o) => o.pagamentoId === pagamento.id && ocorrenciaAberta(o));
      if (aberta) estado = aberta.situacao === 'contestado' ? 'contestado' : 'em_contestacao';
      else if (pagamento.reembolso?.situacao === 'aprovado') estado = (pagamento.reembolso.valorAprovadoCentavos ?? pagamento.valorCentavos) >= pagamento.valorCentavos ? 'reembolsado_integral' : 'reembolsado_parcial';
      else {
        const doPagamento = parcelas.filter((p) => p.pagamentoId === pagamento.id);
        estado = doPagamento.length > 0 && doPagamento.every((p) => p.situacao === 'liquidada') ? 'liquidado' : 'confirmado';
      }
    }
    const referencia = pagamento ?? ultima;
    vendas.push({
      id,
      assinanteId: referencia.assinanteId,
      operacao: referencia.operacao,
      condicoes: referencia.condicoes,
      metodo: referencia.metodo,
      parcelas: referencia.parcelas,
      origem: referencia.origem ?? 'aplicativo',
      cobrancas,
      pagamento,
      criadaEm: cobrancas[0]?.criadoEm ?? referencia.criadoEm,
      confirmadaEm: pagamento?.confirmadoEm ?? null,
      valorBrutoCentavos: referencia.condicoes.valorCentavos,
      descontoCentavos: 0,
      valorFinalCentavos: referencia.valorCentavos,
      valorPagoCentavos: valorPago,
      parcelasFinanceiras: parcelas,
      tarifaEstimadaCentavos: tarifaEstimadaTotal,
      tarifaRegistradaCentavos: tarifaRegistrada,
      reembolsadoCentavos: reembolsado,
      estornadoCentavos: estornado,
      contestadoCentavos: contestado,
      ajustesCentavos: ajustesTotal,
      liquidoCentavos: valorPago - tarifaUsada - reembolsado - estornado + ajustesTotal,
      liquidoDefinitivo: comTarifa.every((p) => p.externo?.liquidadoEm),
      estado,
      ocorrencias: ocorr,
      ajustes: aj,
      reembolsoPendente: cobrancas.some((c) => c.reembolso?.situacao === 'em_analise'),
      distribuicao: distribuicaoDaVenda(referencia.valorCentavos, referencia.condicoes.meses, referencia.condicoes.regraFinanceiraVersao, regras),
    });
  }
  return vendas.sort((a, b) => b.criadaEm.localeCompare(a.criadaEm) || a.id.localeCompare(b.id));
}

/** Vendas que chegaram a ter pagamento confirmado (base do valor contratado). */
export const ESTADOS_CONFIRMADOS: EstadoFinanceiro[] = ['confirmado', 'liquidado', 'reembolsado_parcial', 'reembolsado_integral', 'estornado', 'em_contestacao', 'contestado'];
export const vendaConfirmada = (v: Pick<VendaFinanceira, 'pagamento'>) => v.pagamento !== null;

/* ---------- Transações (seção 7) ---------- */

export type SentidoTransacao = 'entrada' | 'saida' | 'informativo';

export interface TransacaoFinanceira {
  /** Identificador interno estável: tipo e referência. */
  id: string;
  /** Fase 2: identificador no provedor. */
  idExterno: string | null;
  tipo: TipoTransacao;
  vendaId: Id;
  pagamentoId: Id | null;
  assinanteId: Id;
  data: DataISO;
  valorCentavos: Centavos;
  sentido: SentidoTransacao;
  metodo: MetodoPagamento;
  parcela: { numero: number; de: number } | null;
  /** Situação própria do registro, em texto para pessoas. */
  situacao: string;
  /** Chave da situação para filtro. */
  situacaoChave: string;
  descricao: string;
  /** Tarifa: estimada pelos parâmetros ou registrada pelo provedor. */
  tarifaRegistrada?: boolean;
}

const ROTULO_SITUACAO_COBRANCA: Record<SituacaoPagamento, string> = {
  iniciado: 'Criada',
  aguardando: 'Pendente',
  processando: 'Em processamento',
  confirmado: 'Confirmada',
  recusado: 'Recusada',
  expirado: 'Expirada',
  cancelado: 'Cancelada',
  estornado: 'Estornada',
  reembolsado: 'Reembolsada',
  contestacao: 'Em contestação',
};
export const rotuloCobranca = (s: SituacaoPagamento) => ROTULO_SITUACAO_COBRANCA[s];

/** Uma lista de eventos financeiros por venda, cada tipo com registro próprio. */
export function transacoesDe(vendas: VendaFinanceira[]): TransacaoFinanceira[] {
  const lista: TransacaoFinanceira[] = [];
  for (const v of vendas) {
    const base = { vendaId: v.id, assinanteId: v.assinanteId, idExterno: null };
    lista.push({ ...base, id: `contratacao:${v.id}`, tipo: 'contratacao', pagamentoId: null, data: v.criadaEm, valorCentavos: v.valorFinalCentavos, sentido: 'informativo', metodo: v.metodo, parcela: null, situacao: ROTULO_ESTADO_FINANCEIRO[v.estado], situacaoChave: v.estado, descricao: `${v.condicoes.planoNome}, versão ${v.condicoes.planoVersao}` });
    for (const c of v.cobrancas) {
      lista.push({ ...base, id: `cobranca:${c.id}`, idExterno: c.idExterno, tipo: 'cobranca', pagamentoId: c.id, data: c.criadoEm, valorCentavos: c.valorCentavos, sentido: 'informativo', metodo: c.metodo, parcela: null, situacao: rotuloCobranca(c.situacao), situacaoChave: c.situacao, descricao: `Cobrança ${c.codigo}` });
      if (c.confirmadoEm) lista.push({ ...base, id: `pagamento:${c.id}`, idExterno: c.idExterno, tipo: 'pagamento', pagamentoId: c.id, data: c.confirmadoEm, valorCentavos: c.valorCentavos, sentido: 'entrada', metodo: c.metodo, parcela: null, situacao: 'Confirmado', situacaoChave: 'confirmado', descricao: `Pagamento da cobrança ${c.codigo}` });
      if (c.reembolso?.situacao === 'aprovado' && c.reembolso.decididoEm) {
        const valor = c.reembolso.valorAprovadoCentavos ?? c.valorCentavos;
        const integral = valor >= c.valorCentavos;
        lista.push({ ...base, id: `reembolso:${c.id}`, tipo: 'reembolso', pagamentoId: c.id, data: c.reembolso.decididoEm, valorCentavos: valor, sentido: 'saida', metodo: c.metodo, parcela: null, situacao: integral ? 'Integral, registrado em simulação' : 'Parcial, registrado em simulação', situacaoChave: integral ? 'reembolsado_integral' : 'reembolsado_parcial', descricao: `Reembolso da cobrança ${c.codigo}` });
      }
    }
    for (const p of v.parcelasFinanceiras) {
      const parcela = { numero: p.numero, de: p.de };
      const previsto = `${p.liquidacaoPrevista}T15:00:00.000Z`;
      if (p.de > 1) lista.push({ ...base, id: `parcela:${p.pagamentoId}:${p.numero}`, tipo: 'parcela', pagamentoId: p.pagamentoId, data: previsto, valorCentavos: p.valorCentavos, sentido: 'informativo', metodo: v.metodo, parcela, situacao: ROTULO_LIQUIDACAO[p.situacao], situacaoChave: p.situacao, descricao: `Parcela ${p.numero} de ${p.de}` });
      if (p.situacao === 'cancelada') continue;
      const registrada = Boolean(p.externo?.liquidadoEm);
      const tarifa = registrada ? (p.externo?.tarifaCentavos ?? 0) : p.tarifaEstimadaCentavos;
      if (tarifa > 0)
        lista.push({ ...base, id: `tarifa:${p.pagamentoId}:${p.numero}`, tipo: 'tarifa', pagamentoId: p.pagamentoId, data: registrada && p.externo?.liquidadoEm ? `${p.externo.liquidadoEm}T15:00:00.000Z` : previsto, valorCentavos: tarifa, sentido: 'saida', metodo: v.metodo, parcela: p.de > 1 ? parcela : null, situacao: registrada ? 'Registrada pelo provedor (simulado)' : 'Estimada', situacaoChave: registrada ? 'registrada' : 'estimada', descricao: registrada ? 'Tarifa registrada' : 'Tarifa estimada pelos parâmetros demonstrativos', tarifaRegistrada: registrada });
      if (registrada && p.externo?.liquidadoEm)
        lista.push({ ...base, id: `liquidacao:${p.pagamentoId}:${p.numero}`, idExterno: p.externo.id, tipo: 'liquidacao', pagamentoId: p.pagamentoId, data: `${p.externo.liquidadoEm}T15:00:00.000Z`, valorCentavos: p.externo.valorLiquidoCentavos, sentido: 'entrada', metodo: v.metodo, parcela: p.de > 1 ? parcela : null, situacao: 'Liquidado (simulado)', situacaoChave: 'liquidado', descricao: 'Valor líquido liberado pelo provedor' });
    }
    for (const o of v.ocorrencias)
      lista.push({ ...base, id: `${o.tipo}:${o.id}`, idExterno: o.idExterno, tipo: o.tipo, pagamentoId: o.pagamentoId, data: o.ocorridaEm, valorCentavos: o.valorCentavos, sentido: 'saida', metodo: v.metodo, parcela: null, situacao: ROTULO_SITUACAO_OCORRENCIA[o.situacao], situacaoChave: o.situacao, descricao: o.motivoReportado });
    for (const a of v.ajustes)
      lista.push({ ...base, id: `ajuste:${a.id}`, tipo: 'ajuste', pagamentoId: a.pagamentoId, data: a.registradoEm, valorCentavos: Math.abs(a.valorCentavos), sentido: a.valorCentavos >= 0 ? 'entrada' : 'saida', metodo: v.metodo, parcela: null, situacao: a.valorCentavos >= 0 ? 'Crédito' : 'Débito', situacaoChave: a.valorCentavos >= 0 ? 'credito' : 'debito', descricao: a.motivo });
  }
  return lista.sort((a, b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id));
}

/* ---------- Contas a receber (seção 12) ---------- */

export interface ContasAReceber {
  contratadoCentavos: Centavos;
  confirmadoCentavos: Centavos;
  naoLiquidadoCentavos: Centavos;
  liquidadoCentavos: Centavos;
  /** Cobranças em aberto ou que chegaram a ser confirmadas (recusadas, expiradas e canceladas ficam fora). */
  cobradoCentavos: Centavos;
  /** Próximas cobranças de renovação automática: previsão, nunca receita garantida. */
  previstoRecorrenciaCentavos: Centavos;
  contestacaoCentavos: Centavos;
  parcelasAReceber: ParcelaComSituacao[];
}

export function contasAReceber(vendas: VendaFinanceira[], previstoRecorrencia: Centavos): ContasAReceber {
  const confirmadas = vendas.filter(vendaConfirmada);
  const parcelas = confirmadas.flatMap((v) => v.parcelasFinanceiras);
  const aReceber = parcelas.filter((p) => p.situacao === 'prevista' || p.situacao === 'retida').sort((a, b) => a.liquidacaoPrevista.localeCompare(b.liquidacaoPrevista) || a.pagamentoId.localeCompare(b.pagamentoId) || a.numero - b.numero);
  return {
    contratadoCentavos: somar(confirmadas.map((v) => v.valorFinalCentavos)),
    cobradoCentavos: somar(vendas.flatMap((v) => v.cobrancas).filter((c) => cobrancaEmAberto(c) || confirmadaAlgumaVez(c)).map((c) => c.valorCentavos)),
    confirmadoCentavos: somar(confirmadas.map((v) => v.valorPagoCentavos)),
    naoLiquidadoCentavos: somar(parcelas.filter((p) => p.situacao === 'prevista').map((p) => p.liquidoEstimadoCentavos)),
    liquidadoCentavos: somar(parcelas.filter((p) => p.situacao === 'liquidada').map((p) => p.externo?.valorLiquidoCentavos ?? 0)),
    previstoRecorrenciaCentavos: previstoRecorrencia,
    contestacaoCentavos: somar(confirmadas.map((v) => v.contestadoCentavos)),
    parcelasAReceber: aReceber,
  };
}

/* ---------- Conciliação (seção 13) ---------- */

export type SituacaoConciliacao = 'conciliado' | 'pendente' | 'divergencia' | 'ausente' | 'em_analise';

export interface Conciliacao {
  vendaId: Id;
  situacao: SituacaoConciliacao;
  /** Diferenças e motivos em texto; nada é corrigido sozinho. */
  motivos: string[];
  internoLiquidoCentavos: Centavos;
  externoLiquidoCentavos: Centavos | null;
  diferencaCentavos: Centavos | null;
  analise: AnaliseConciliacao | null;
}

/**
 * Compara o registro interno com o do provedor simulado, parcela a parcela. Ajustes entram no
 * lado interno; a diferença continua listada. Marcar "em análise" não muda valores.
 */
export function conciliar(v: VendaFinanceira, analise: AnaliseConciliacao | null, formatar: (c: Centavos) => string): Conciliacao {
  const motivos: string[] = [];
  const parcelas = v.parcelasFinanceiras.filter((p) => p.situacao !== 'cancelada');
  let ausente = false;
  let divergente = false;
  let pendente = false;
  for (const p of parcelas) {
    const rotulo = p.de > 1 ? `Parcela ${p.numero} de ${p.de}` : 'Pagamento';
    if (!p.externo) {
      ausente = true;
      motivos.push(`${rotulo}: o provedor não tem registro desta cobrança.`);
      continue;
    }
    if (p.externo.valorBrutoCentavos !== p.valorCentavos) {
      divergente = true;
      motivos.push(`${rotulo}: valor no provedor ${formatar(p.externo.valorBrutoCentavos)}, registrado ${formatar(p.valorCentavos)}.`);
    }
    if (p.externo.liquidadoEm && p.externo.tarifaCentavos !== p.tarifaEstimadaCentavos) motivos.push(`${rotulo}: tarifa registrada ${formatar(p.externo.tarifaCentavos)}, estimada ${formatar(p.tarifaEstimadaCentavos)}.`);
    if (!p.externo.liquidadoEm) pendente = true;
  }
  // Só o que o provedor já liquidou tem líquido a comparar; o resto espera.
  const liquidadas = parcelas.filter((p) => p.externo?.liquidadoEm);
  const internoLiquido = somar(liquidadas.map((p) => p.liquidoEstimadoCentavos)) + v.ajustesCentavos;
  const externoLiquido = liquidadas.length ? somar(liquidadas.map((p) => p.externo?.valorLiquidoCentavos ?? 0)) : null;
  const diferenca = externoLiquido === null ? null : externoLiquido - internoLiquido;
  if (diferenca !== null && diferenca !== 0 && !divergente) {
    divergente = true;
    motivos.push(`Líquido no provedor ${formatar(externoLiquido ?? 0)}, registrado ${formatar(internoLiquido)}: diferença de ${formatar(Math.abs(diferenca))}.`);
  } else if (diferenca === 0 && v.ajustesCentavos !== 0) motivos.push(`Diferença coberta por ajuste registrado de ${formatar(Math.abs(v.ajustesCentavos))}.`);
  if (pendente && !ausente && !divergente) {
    const proxima = parcelas.find((p) => !p.externo?.liquidadoEm);
    motivos.push(proxima ? `Aguardando liquidação${proxima.de > 1 ? ` da parcela ${proxima.numero} de ${proxima.de}` : ''}, prevista para ${proxima.liquidacaoPrevista.split('-').reverse().join('/')}.` : 'Aguardando o provedor.');
  }
  const situacao: SituacaoConciliacao = analise ? 'em_analise' : ausente ? 'ausente' : divergente ? 'divergencia' : pendente ? 'pendente' : 'conciliado';
  return { vendaId: v.id, situacao, motivos, internoLiquidoCentavos: internoLiquido, externoLiquidoCentavos: externoLiquido, diferencaCentavos: diferenca, analise };
}

export const ROTULO_CONCILIACAO: Record<SituacaoConciliacao, string> = {
  conciliado: 'Conciliado',
  pendente: 'Pendente de conciliação',
  divergencia: 'Divergência identificada',
  ausente: 'Registro ausente',
  em_analise: 'Em análise',
};

/* ---------- Reembolso (seção 14) ---------- */

/** Quanto ainda pode ser devolvido: pago menos o já reembolsado, estornado ou em contestação. */
export function valorElegivelReembolso(p: Pagamento, ocorrencias: OcorrenciaFinanceira[]): Centavos {
  if (!p.confirmadoEm || p.situacao !== 'confirmado') return 0;
  const jaDevolvido = p.reembolso?.situacao === 'aprovado' ? (p.reembolso.valorAprovadoCentavos ?? p.valorCentavos) : 0;
  const bloqueado = somar(ocorrencias.filter((o) => o.pagamentoId === p.id && (o.tipo === 'estorno' || ocorrenciaAberta(o))).map((o) => o.valorCentavos));
  return Math.max(0, p.valorCentavos - jaDevolvido - bloqueado);
}

/* ---------- Cupons (seção 17) ---------- */

export interface AvaliacaoCupom {
  planoId: Id;
  planoNome: string;
  precoCentavos: Centavos;
  descontoCentavos: Centavos;
  finalCentavos: Centavos;
  distribuicao: DistribuicaoVenda;
  compativel: boolean;
}

export function descontoDoCupom(c: Pick<Cupom, 'tipo' | 'valor'>, preco: Centavos): Centavos {
  const bruto = c.tipo === 'percentual' ? percentual(preco, c.valor) : c.valor;
  return Math.min(preco, Math.max(0, bruto));
}

/** O desconto nunca pode deixar a venda abaixo do repasse da FloxHub: incompatível impede ativar. */
export function avaliarCupom(c: Pick<Cupom, 'tipo' | 'valor'>, plano: Pick<Plano, 'id' | 'nome' | 'precoCentavos' | 'meses'>): AvaliacaoCupom {
  const desconto = descontoDoCupom(c, plano.precoCentavos);
  const final = plano.precoCentavos - desconto;
  const distribuicao = distribuicaoDaVenda(final, plano.meses);
  return { planoId: plano.id, planoNome: plano.nome, precoCentavos: plano.precoCentavos, descontoCentavos: desconto, finalCentavos: final, distribuicao, compativel: distribuicao.valida };
}

export type CampoCupom = 'codigo' | 'descricao' | 'valor' | 'vigencia' | 'planos' | 'limites';

/** Problemas que impedem salvar (todos) ou ativar (inclusive incompatibilidade com a regra). */
export function validarCupom(c: Cupom, planos: Pick<Plano, 'id' | 'nome' | 'precoCentavos' | 'meses'>[], outros: Cupom[], paraAtivar: boolean): Array<{ campo: CampoCupom; texto: string }> {
  const erros: Array<{ campo: CampoCupom; texto: string }> = [];
  if (!/^[A-Z0-9]{4,20}$/.test(c.codigo)) erros.push({ campo: 'codigo', texto: 'Use de 4 a 20 letras maiúsculas ou números, sem espaço.' });
  else if (outros.some((o) => o.id !== c.id && o.codigo === c.codigo)) erros.push({ campo: 'codigo', texto: 'Já existe um cupom com este código.' });
  if (c.descricao.trim().length < 5) erros.push({ campo: 'descricao', texto: 'Descreva para que serve o cupom.' });
  if (!Number.isInteger(c.valor) || c.valor <= 0) erros.push({ campo: 'valor', texto: 'Informe um desconto maior que zero.' });
  else if (c.tipo === 'percentual' && c.valor > 10_000) erros.push({ campo: 'valor', texto: 'O percentual vai até 100%.' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.vigenciaInicio) || !/^\d{4}-\d{2}-\d{2}$/.test(c.vigenciaFim) || c.vigenciaInicio > c.vigenciaFim) erros.push({ campo: 'vigencia', texto: 'A data de início precisa vir antes do fim.' });
  if ((c.limiteUsos !== null && (!Number.isInteger(c.limiteUsos) || c.limiteUsos < 1)) || !Number.isInteger(c.limitePorPessoa) || c.limitePorPessoa < 1) erros.push({ campo: 'limites', texto: 'Os limites precisam ser números inteiros a partir de 1.' });
  if (paraAtivar) {
    if (c.planosElegiveis.length === 0) erros.push({ campo: 'planos', texto: 'Escolha ao menos um plano.' });
    for (const id of c.planosElegiveis) {
      const plano = planos.find((p) => p.id === id);
      if (!plano) continue;
      const a = avaliarCupom(c, plano);
      if (!a.compativel) erros.push({ campo: 'planos', texto: `No plano ${plano.nome}, o valor final não cobre a regra financeira aprovada. Ajuste o desconto ou retire o plano.` });
    }
  }
  return erros;
}

/* ---------- Séries mensais (seção 4) ---------- */

/** Meses civis entre duas datas, inclusive. */
export function mesesEntre(de: DataCivil, ate: DataCivil): Array<{ chave: string; de: DataCivil; ate: DataCivil }> {
  const [a0 = 1970, m0 = 1] = de.split('-').map(Number);
  const [a1 = 1970, m1 = 1] = ate.split('-').map(Number);
  const lista: Array<{ chave: string; de: DataCivil; ate: DataCivil }> = [];
  for (let t = a0 * 12 + m0 - 1; t <= a1 * 12 + m1 - 1 && lista.length < 60; t++) {
    const ano = Math.floor(t / 12);
    const mes = (t % 12) + 1;
    const chave = `${ano}-${String(mes).padStart(2, '0')}`;
    const fim = new Date(Date.UTC(ano, mes, 0)).toISOString().slice(0, 10);
    lista.push({ chave, de: `${chave}-01` < de ? de : `${chave}-01`, ate: fim > ate ? ate : fim });
  }
  return lista;
}
