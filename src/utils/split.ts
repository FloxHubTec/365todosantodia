/**
 * Regras puras do split (PROMPT 13; RN-11 e RN-18). Fonte única dos cálculos de distribuição,
 * tarifas por beneficiária, viabilidade, carteiras, extrato, recebimentos, saques e conciliação
 * do split. Tudo em centavos inteiros. Nada aqui grava ou movimenta valores: só lê e calcula.
 */
import { LIMITES_SAQUE, NOME_BENEFICIARIO, REGRA_SPLIT_INICIAL } from '@/config/split';
import type {
  BeneficiarioChave,
  Centavos,
  DataCivil,
  DataISO,
  EstadoFinanceiro,
  Id,
  MetodoPagamento,
  OperacaoAssinatura,
  ParametrosFinanceiros,
  ParametrosRegraSplit,
  RegraSplit,
  ResponsabilidadeTarifas,
  ResponsavelTarifa,
  Saque,
  SituacaoLiquidacao,
  SituacaoRegraSplit,
  TipoTarifa,
} from '@/types';
import { dividirEmParcelas } from './comercial';
import { somarDias } from './datas';
import { parametrosDe, percentual, somar, type VendaFinanceira } from './financeiro';
import { dataCivil, formatarMoeda } from './formatacao';

export const BENEFICIARIOS: BeneficiarioChave[] = ['floxhub', 'casa365'];

/** Imposto da 365 sobre o valor bruto. Versão sem parâmetro vale zero. */
export const impostoDaRegra = (regra: RegraSplit, valorCentavos: Centavos): Centavos =>
  Math.max(0, percentual(Math.max(0, valorCentavos), regra.parametros?.impostoPercentualBp ?? 0));

/** Dias de reserva do repasse, contados da compra, para cobrir reembolso. */
export const reservaDaRegra = (regra: RegraSplit): number => Math.max(0, regra.parametros?.reservaReembolsoDias ?? 0);

/* ---------- Versões da regra (seção 3) ---------- */

/** Regra guardada na venda. Versão desconhecida cai na inicial e é sinalizada na conciliação. */
export function regraDaVersao(versao: string, regras: RegraSplit[]): { regra: RegraSplit; encontrada: boolean } {
  // A versão pode chegar como número (gravada pelo servidor) ou texto (lida do banco).
  const regra = regras.find((r) => String(r.versao) === String(versao));
  return regra ? { regra, encontrada: true } : { regra: REGRA_SPLIT_INICIAL, encontrada: false };
}

/** Versão que vale numa data civil: a de início mais recente que já começou. */
export function regraVigenteEm(regras: RegraSplit[], data: DataCivil): RegraSplit {
  // O banco devolve timestamptz; a comparação é pela data civil, não pelo instante.
  const dia = (d: string) => d.slice(0, 10);
  const validas = regras.filter((r) => dia(r.vigenteDesde) <= data).sort((a, b) => dia(b.vigenteDesde).localeCompare(dia(a.vigenteDesde)));
  return validas[0] ?? REGRA_SPLIT_INICIAL;
}

export function situacaoRegra(r: RegraSplit, regras: RegraSplit[], hoje: DataCivil): SituacaoRegraSplit {
  if (r.vigenteDesde > hoje) return 'programada';
  return regraVigenteEm(regras, hoje).versao === r.versao ? 'vigente' : 'encerrada';
}

export interface NovaRegra {
  versao: string;
  valorMesFloxhubCentavos: Centavos;
  vigenteDesde: DataCivil;
  tarifas: ResponsabilidadeTarifas;
  parametros?: ParametrosRegraSplit;
  observacao: string;
}

export type CampoRegra = 'versao' | 'valor' | 'vigencia' | 'tarifas' | 'parametros' | 'observacao';

/**
 * Nova versão nunca é retroativa (seção 3): começa depois de hoje e depois da última versão.
 * O motivo fica registrado. Rateio em pontos-base entre 0 e 10.000.
 */
export function validarNovaRegra(n: NovaRegra, regras: RegraSplit[], hoje: DataCivil): Array<{ campo: CampoRegra; texto: string }> {
  const faltas: Array<{ campo: CampoRegra; texto: string }> = [];
  // A versão é o número gravado no banco (coluna inteira): só dígitos, sem repetir.
  if (!/^\d{1,9}$/.test(n.versao) || Number(n.versao) <= 0) faltas.push({ campo: 'versao', texto: 'Use o número da versão, só com dígitos.' });
  else if (regras.some((r) => String(r.versao) === n.versao)) faltas.push({ campo: 'versao', texto: 'Já existe uma versão com este número.' });
  if (!Number.isInteger(n.valorMesFloxhubCentavos) || n.valorMesFloxhubCentavos <= 0) faltas.push({ campo: 'valor', texto: 'Informe um valor por mês maior que zero.' });
  const ultima = [...regras].sort((a, b) => b.vigenteDesde.localeCompare(a.vigenteDesde))[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(n.vigenteDesde) || n.vigenteDesde <= hoje) faltas.push({ campo: 'vigencia', texto: 'A nova versão começa a partir de amanhã. Vendas já registradas mantêm a regra delas.' });
  else if (ultima && n.vigenteDesde <= ultima.vigenteDesde) faltas.push({ campo: 'vigencia', texto: 'Escolha uma data depois do início da última versão.' });
  const bp = n.tarifas.rateioFloxhubBp;
  if (!Number.isInteger(bp) || bp < 0 || bp > 10_000) faltas.push({ campo: 'tarifas', texto: 'O rateio precisa ficar entre 0% e 100%.' });
  if (n.parametros) {
    const imposto = n.parametros.impostoPercentualBp;
    const reserva = n.parametros.reservaReembolsoDias;
    if (!Number.isInteger(imposto) || imposto < 0 || imposto > 10_000) faltas.push({ campo: 'parametros', texto: 'O imposto precisa ficar entre 0% e 100%.' });
    const nota = n.parametros.custoNotaFiscalCentavos ?? 0;
    if (!Number.isInteger(nota) || nota < 0 || nota > 10_000) faltas.push({ campo: 'parametros', texto: 'O custo da nota fiscal precisa ficar entre R$ 0,00 e R$ 100,00.' });
    if (!Number.isInteger(reserva) || reserva < 0 || reserva > 90) faltas.push({ campo: 'parametros', texto: 'A reserva para reembolso precisa ficar entre 0 e 90 dias.' });
  }
  if (n.observacao.trim().length < 10) faltas.push({ campo: 'observacao', texto: 'Explique o motivo da nova versão em pelo menos 10 caracteres.' });
  return faltas;
}

/** Encadeia a nova versão: a anterior passa a terminar no dia antes do início da nova. */
export function encadearRegras(regras: RegraSplit[], nova: RegraSplit): RegraSplit[] {
  const ordenadas = [...regras, nova].sort((a, b) => a.vigenteDesde.localeCompare(b.vigenteDesde));
  return ordenadas.map((r, i) => {
    const seguinte = ordenadas[i + 1];
    return { ...r, vigenteAte: seguinte ? somarDias(seguinte.vigenteDesde, -1) : null };
  });
}

/* ---------- Repasse bruto e parcelas (seções 2, 7, 8 e 9) ---------- */

/** Remuneração contratual da FloxHub: valor por mês vezes meses contratados. Nunca percentual. */
export const remuneracaoFloxhub = (meses: number, regra: Pick<RegraSplit, 'valorMesFloxhubCentavos'>): Centavos => regra.valorMesFloxhubCentavos * meses;

/**
 * Distribui o repasse da FloxHub pelas parcelas na proporção de cada uma (proposta RN-11.8).
 * Cada parcela arredonda ao centavo; a diferença fica na última, e a soma fecha no total.
 */
export function repartirParcelas(valores: Centavos[], floxhubTotal: Centavos): Array<{ floxhub: Centavos; casa365: Centavos }> {
  const total = somar(valores);
  let acumulado = 0;
  return valores.map((valor, i) => {
    const floxhub = total === 0 ? 0 : i === valores.length - 1 ? floxhubTotal - acumulado : Math.round((valor * floxhubTotal) / total);
    acumulado += floxhub;
    return { floxhub, casa365: valor - floxhub };
  });
}

/* ---------- Tarifas por beneficiária (seção 11) ---------- */

/** Mesma conta de `tarifaEstimada`, separada por tipo para a atribuição por tipo. */
export function tarifasPorTipo(metodo: MetodoPagamento, valorParcela: Centavos, numero: number, totalParcelas: number, parametros: ParametrosFinanceiros): Partial<Record<TipoTarifa, Centavos>> {
  const t = parametros.tarifas;
  const regra = (r: { fixoCentavos: number; percentualBp: number; aplicada: boolean }) => (r.aplicada ? r.fixoCentavos + percentual(valorParcela, r.percentualBp) : 0);
  const tipos: Partial<Record<TipoTarifa, Centavos>> = {};
  if (metodo === 'pix') {
    if (numero === 1) {
      tipos.pix = regra(t.pix);
      tipos.processamento = regra(t.processamento);
    }
  } else {
    // Com faixas do provedor, o percentual do cartão depende do número de parcelas e o
    // adicional de parcelamento não é somado de novo. A parte fixa é cobrada uma vez por venda.
    const faixa = totalParcelas > 1 ? parametros.faixasParcelamentoCartao?.find((f) => totalParcelas <= f.ateParcelas) : undefined;
    if (t.cartao.aplicada) tipos.cartao = (parametros.faixasParcelamentoCartao && numero > 1 ? 0 : t.cartao.fixoCentavos) + percentual(valorParcela, faixa?.percentualBp ?? t.cartao.percentualBp);
    tipos.processamento = regra(t.processamento);
    if (totalParcelas > 1 && !parametros.faixasParcelamentoCartao) tipos.parcelamento = regra(t.parcelamento);
  }
  return Object.fromEntries(Object.entries(tipos).filter(([, v]) => (v ?? 0) > 0));
}

export function responsavelPor(tipo: TipoTarifa, metodo: MetodoPagamento, r: ResponsabilidadeTarifas): ResponsavelTarifa {
  switch (r.modalidade) {
    case 'unica':
      return r.responsavel;
    case 'rateio':
      return 'rateio';
    case 'por_forma':
      return r.porForma[metodo];
    case 'por_tipo':
      return r.porTipo[tipo] ?? 'a_definir';
    default:
      return 'a_definir';
  }
}

export interface TarifaAtribuida {
  total: Centavos;
  floxhub: Centavos;
  casa365: Centavos;
  /** Sem responsável definido: não é descontado de ninguém e fica reservado nas duas carteiras. */
  semResponsavel: Centavos;
}

export function atribuirTarifas(porTipo: Partial<Record<TipoTarifa, Centavos>>, metodo: MetodoPagamento, r: ResponsabilidadeTarifas): TarifaAtribuida {
  const a: TarifaAtribuida = { total: 0, floxhub: 0, casa365: 0, semResponsavel: 0 };
  for (const [tipo, valor = 0] of Object.entries(porTipo) as Array<[TipoTarifa, Centavos | undefined]>) {
    a.total += valor;
    const quem = responsavelPor(tipo, metodo, r);
    if (quem === 'floxhub') a.floxhub += valor;
    else if (quem === 'casa365') a.casa365 += valor;
    else if (quem === 'rateio') {
      const parte = percentual(valor, r.rateioFloxhubBp);
      a.floxhub += parte;
      a.casa365 += valor - parte;
    } else a.semResponsavel += valor;
  }
  return a;
}

const somarTarifas = (lista: TarifaAtribuida[]): TarifaAtribuida => ({
  total: somar(lista.map((t) => t.total)),
  floxhub: somar(lista.map((t) => t.floxhub)),
  casa365: somar(lista.map((t) => t.casa365)),
  semResponsavel: somar(lista.map((t) => t.semResponsavel)),
});

/* ---------- Viabilidade (seção 4) ---------- */

export interface Viabilidade {
  brutoCentavos: Centavos;
  descontoCentavos: Centavos;
  finalCentavos: Centavos;
  floxhubCentavos: Centavos;
  casa365Centavos: Centavos;
  tarifasCentavos: Centavos;
  /** Valor final menos tarifas: o que existe para distribuir. */
  disponivelCentavos: Centavos;
  compativel: boolean;
  alertas: Array<{ tipo: 'insuficiente' | 'tarifas' | 'desconto' | 'valor'; texto: string }>;
}

/**
 * Confere se a venda cobre a remuneração fixa da FloxHub, antes e depois das tarifas. Nunca reduz
 * a remuneração: quando não cobre, sinaliza tratamento comercial.
 */
export function avaliarViabilidade(e: { valorCentavos: Centavos; meses: number; descontoCentavos: Centavos; tarifasCentavos: Centavos; regra: Pick<RegraSplit, 'valorMesFloxhubCentavos'> }): Viabilidade {
  const alertas: Viabilidade['alertas'] = [];
  const valorOk = Number.isInteger(e.valorCentavos) && e.valorCentavos > 0 && Number.isInteger(e.meses) && e.meses > 0;
  const desconto = Math.max(0, Math.min(e.descontoCentavos, e.valorCentavos));
  const final = Math.max(0, e.valorCentavos - desconto);
  const floxhub = valorOk ? remuneracaoFloxhub(e.meses, e.regra) : 0;
  const disponivel = final - e.tarifasCentavos;
  if (!valorOk) alertas.push({ tipo: 'valor', texto: 'Informe valor e duração maiores que zero.' });
  if (e.descontoCentavos > e.valorCentavos) alertas.push({ tipo: 'desconto', texto: 'O desconto é maior que o valor da contratação.' });
  if (valorOk && final < floxhub)
    alertas.push({
      tipo: 'insuficiente',
      texto: `O valor final (${formatarMoeda(final)}) não cobre a remuneração da FloxHub (${formatarMoeda(floxhub)}). A divisão não é confirmada e precisa de tratamento comercial; a remuneração não é reduzida automaticamente.`,
    });
  else if (valorOk && disponivel < floxhub)
    alertas.push({
      tipo: 'tarifas',
      texto: `Depois das tarifas sobram ${formatarMoeda(disponivel)}, menos que a remuneração fixa da FloxHub. O provedor pode recusar essa divisão; trate com a área comercial antes de vender.`,
    });
  if (valorOk && desconto > 0 && final >= floxhub) alertas.push({ tipo: 'desconto', texto: 'O desconto reduz só a parte do 365. A regra definitiva para descontos ainda depende de decisão (PD-052).' });
  return {
    brutoCentavos: e.valorCentavos,
    descontoCentavos: desconto,
    finalCentavos: final,
    floxhubCentavos: floxhub,
    casa365Centavos: Math.max(0, final - floxhub),
    tarifasCentavos: e.tarifasCentavos,
    disponivelCentavos: disponivel,
    compativel: alertas.every((a) => a.tipo === 'desconto'),
    alertas,
  };
}

/* ---------- Distribuição por venda (seções 7 a 10 e 21) ---------- */

export type SituacaoDistribuicao = 'pendente' | 'prevista' | 'parcial' | 'concluida' | 'bloqueada' | 'cancelada' | 'incompativel';

export interface ParcelaSplit {
  pagamentoId: Id;
  numero: number;
  de: number;
  valorCentavos: Centavos;
  floxhubCentavos: Centavos;
  casa365Centavos: Centavos;
  tarifa: TarifaAtribuida;
  liquidoFloxhubCentavos: Centavos;
  liquido365Centavos: Centavos;
  liquidacaoPrevista: DataCivil;
  liquidadoEm: DataCivil | null;
  situacao: SituacaoLiquidacao;
  externoBrutoCentavos: Centavos | null;
  externoTarifaCentavos: Centavos | null;
  /** Taxa informada pelo provedor, mesmo antes da liquidação. Null: só existe a estimativa. */
  taxaInformadaCentavos: Centavos | null;
}

export interface AjusteSplit {
  id: string;
  tipo: 'reembolso' | 'reembolso_em_analise' | 'estorno' | 'contestacao' | 'ajuste';
  valorCentavos: Centavos;
  em: DataISO;
  descricao: string;
  afetados: BeneficiarioChave[];
  /** Tarifa já cobrada que o provedor não devolve (estimada na demonstração). */
  tarifaNaoRecuperadaCentavos: Centavos;
  /** Reembolso, estorno e contestação reservam a venda inteira até a divisão ser definida (PD-155). */
  bloqueiaVenda: boolean;
}

export interface DistribuicaoSplit {
  vendaId: Id;
  assinanteId: Id;
  planoNome: string;
  meses: number;
  metodo: MetodoPagamento;
  parcelas: number;
  operacao: OperacaoAssinatura;
  estado: EstadoFinanceiro;
  valorBrutoCentavos: Centavos;
  valorPagoCentavos: Centavos;
  regra: RegraSplit;
  regraEncontrada: boolean;
  /** Versão registrada na venda, mesmo quando não foi encontrada entre as versões. */
  versaoGuardada: string;
  floxhubBrutoCentavos: Centavos;
  casa365BrutoCentavos: Centavos;
  parcelasSplit: ParcelaSplit[];
  tarifas: TarifaAtribuida;
  ajustes: AjusteSplit[];
  liquidoFloxhubCentavos: Centavos;
  liquido365Centavos: Centavos;
  /** Imposto da 365 sobre o valor bruto, descontado só da parte dela. */
  impostoCentavos: Centavos;
  situacao: SituacaoDistribuicao;
  motivo: string | null;
  /** Data da confirmação (ou do registro, se pendente). */
  referencia: DataCivil;
  viabilidade: Viabilidade;
}

const ABERTAS = ['iniciado', 'aguardando', 'processando'];

/**
 * Demonstrativo de uma venda pela regra guardada nela. Venda recusada, expirada ou cancelada sem
 * pagamento não tem distribuição (null). Nada aqui soma duas vezes: cada parcela é uma linha.
 */
export function distribuirVenda(v: VendaFinanceira, regras: RegraSplit[]): DistribuicaoSplit | null {
  const aberta = v.cobrancas.some((c) => ABERTAS.includes(c.situacao));
  if (!v.pagamento && !aberta) return null;
  const { regra, encontrada } = regraDaVersao(v.condicoes.regraFinanceiraVersao, regras);
  const meses = v.condicoes.meses;
  const floxhubContratual = remuneracaoFloxhub(meses, regra);
  const valorFinal = v.valorFinalCentavos;
  const parcelasSplit: ParcelaSplit[] = [];
  for (const cobranca of v.cobrancas.filter((c) => c.confirmadoEm)) {
    const doPagamento = v.parcelasFinanceiras.filter((p) => p.pagamentoId === cobranca.id);
    const partes = repartirParcelas(
      doPagamento.map((p) => p.valorCentavos),
      Math.min(floxhubContratual, cobranca.valorCentavos),
    );
    const parametros = parametrosDe(cobranca);
    doPagamento.forEach((p, i) => {
      const parte = partes[i] ?? { floxhub: 0, casa365: 0 };
      const cancelada = p.situacao === 'cancelada';
      const tarifa = cancelada ? { total: 0, floxhub: 0, casa365: 0, semResponsavel: 0 } : atribuirTarifas(tarifasPorTipo(cobranca.metodo, p.valorCentavos, p.numero, p.de, parametros), cobranca.metodo, regra.tarifas);
      parcelasSplit.push({
        pagamentoId: p.pagamentoId,
        numero: p.numero,
        de: p.de,
        valorCentavos: p.valorCentavos,
        floxhubCentavos: parte.floxhub,
        casa365Centavos: parte.casa365,
        tarifa,
        liquidoFloxhubCentavos: parte.floxhub - tarifa.floxhub,
        liquido365Centavos: parte.casa365 - tarifa.casa365,
        liquidacaoPrevista: p.liquidacaoPrevista,
        liquidadoEm: p.externo?.liquidadoEm ?? null,
        situacao: p.situacao,
        externoBrutoCentavos: p.externo?.valorBrutoCentavos ?? null,
        externoTarifaCentavos: p.externo?.liquidadoEm ? p.externo.tarifaCentavos : null,
        taxaInformadaCentavos: p.externo?.tarifaCentavos ?? null,
      });
    });
  }
  const validas = parcelasSplit.filter((p) => p.situacao !== 'cancelada');
  const tarifas = somarTarifas(validas.map((p) => p.tarifa));
  const ajustes = ajustesDaVenda(v);
  const viabilidade = avaliarViabilidade({ valorCentavos: v.valorBrutoCentavos, meses, descontoCentavos: v.descontoCentavos, tarifasCentavos: v.pagamento ? tarifas.total : 0, regra });

  let situacao: SituacaoDistribuicao;
  let motivo: string | null = null;
  if (!v.pagamento) {
    situacao = 'pendente';
    motivo = 'Pagamento ainda não confirmado: nada é distribuído antes da confirmação.';
  } else if (valorFinal < floxhubContratual) {
    situacao = 'incompativel';
    motivo = 'O valor não cobre a remuneração da FloxHub. Precisa de tratamento comercial.';
  } else if (validas.length === 0) {
    situacao = 'cancelada';
    motivo = 'Estornada antes da liquidação: não há valor a distribuir.';
  } else if (ajustes.some((a) => a.bloqueiaVenda)) {
    situacao = 'bloqueada';
    motivo = 'Reembolso, estorno ou contestação: os valores desta venda ficam reservados até a definição da divisão.';
  } else if (validas.every((p) => p.situacao === 'liquidada')) situacao = 'concluida';
  else if (validas.some((p) => p.situacao === 'liquidada')) situacao = 'parcial';
  else situacao = 'prevista';

  const floxhubBruto = v.pagamento ? somar(validas.map((p) => p.floxhubCentavos)) : Math.min(floxhubContratual, valorFinal);
  const casa365Bruto = v.pagamento ? somar(validas.map((p) => p.casa365Centavos)) : Math.max(0, valorFinal - floxhubContratual);
  // Imposto sobre o bruto, sempre da parte do 365; nunca reduz a remuneração da FloxHub.
  const imposto = v.pagamento ? impostoDaRegra(regra, valorFinal) : 0;
  return {
    vendaId: v.id,
    assinanteId: v.assinanteId,
    planoNome: v.condicoes.planoNome,
    meses,
    metodo: v.metodo,
    parcelas: v.parcelas,
    operacao: v.operacao,
    estado: v.estado,
    valorBrutoCentavos: valorFinal,
    valorPagoCentavos: v.valorPagoCentavos,
    regra,
    regraEncontrada: encontrada,
    versaoGuardada: v.condicoes.regraFinanceiraVersao,
    floxhubBrutoCentavos: floxhubBruto,
    casa365BrutoCentavos: casa365Bruto,
    parcelasSplit,
    tarifas,
    ajustes,
    liquidoFloxhubCentavos: floxhubBruto - tarifas.floxhub,
    liquido365Centavos: casa365Bruto - tarifas.casa365 - imposto,
    impostoCentavos: imposto,
    situacao,
    motivo,
    referencia: dataCivil(new Date(v.confirmadaEm ?? v.criadaEm)),
    viabilidade,
  };
}

/* ---------- Fechamento do 365 (informativo) ---------- */

export interface FechamentoVenda {
  vendaCentavos: Centavos;
  floxhubCentavos: Centavos;
  taxaCentavos: Centavos;
  /** Verdadeiro quando alguma parcela ainda usa a taxa estimada. */
  taxaEstimada: boolean;
  impostoCentavos: Centavos;
  /** Custo previsto de uma nota fiscal por venda. */
  notaFiscalCentavos: Centavos;
  sobraCentavos: Centavos;
}

export interface FechamentoPeriodo extends FechamentoVenda {
  vendas: number;
}

/**
 * O que sobra para o 365 numa venda: valor menos a parte da FloxHub, as taxas do provedor, o
 * imposto e a nota fiscal. Por decisão da responsável, todas as taxas são do 365. Só mostra: nada é retido.
 */
export function fechamentoDaVenda(d: DistribuicaoSplit): FechamentoVenda {
  const parcelas = d.parcelasSplit.filter((p) => p.situacao !== 'cancelada');
  const notaFiscal = Math.max(0, d.regra.parametros?.custoNotaFiscalCentavos ?? 0);
  const taxa = somar(parcelas.map((p) => p.taxaInformadaCentavos ?? p.tarifa.total));
  return {
    vendaCentavos: d.valorBrutoCentavos,
    floxhubCentavos: d.floxhubBrutoCentavos,
    taxaCentavos: taxa,
    taxaEstimada: parcelas.some((p) => p.taxaInformadaCentavos === null),
    impostoCentavos: d.impostoCentavos,
    notaFiscalCentavos: notaFiscal,
    sobraCentavos: d.valorBrutoCentavos - d.floxhubBrutoCentavos - taxa - d.impostoCentavos - notaFiscal,
  };
}

/** Só entra no fechamento a venda paga, sem reembolso, estorno, contestação ou pendência comercial. */
export const entraNoFechamento = (d: Pick<DistribuicaoSplit, 'situacao'>): boolean => ['prevista', 'parcial', 'concluida'].includes(d.situacao);

export function somarFechamentos(lista: DistribuicaoSplit[]): FechamentoPeriodo {
  const itens = lista.filter(entraNoFechamento).map(fechamentoDaVenda);
  return {
    vendas: itens.length,
    vendaCentavos: somar(itens.map((i) => i.vendaCentavos)),
    floxhubCentavos: somar(itens.map((i) => i.floxhubCentavos)),
    taxaCentavos: somar(itens.map((i) => i.taxaCentavos)),
    taxaEstimada: itens.some((i) => i.taxaEstimada),
    impostoCentavos: somar(itens.map((i) => i.impostoCentavos)),
    notaFiscalCentavos: somar(itens.map((i) => i.notaFiscalCentavos)),
    sobraCentavos: somar(itens.map((i) => i.sobraCentavos)),
  };
}

/** Fechamento por mês da confirmação do pagamento (AAAA-MM), do mais recente ao mais antigo. */
export function fechamentoPorMes(lista: DistribuicaoSplit[]): Array<FechamentoPeriodo & { mes: string }> {
  const meses = [...new Set(lista.filter(entraNoFechamento).map((d) => d.referencia.slice(0, 7)))].sort().reverse();
  return meses.map((mes) => ({ mes, ...somarFechamentos(lista.filter((d) => d.referencia.startsWith(mes))) }));
}

function ajustesDaVenda(v: VendaFinanceira): AjusteSplit[] {
  const ambos: BeneficiarioChave[] = ['floxhub', 'casa365'];
  const tarifaDe = (pagamentoId: Id) => somar(v.parcelasFinanceiras.filter((p) => p.pagamentoId === pagamentoId && p.situacao !== 'cancelada').map((p) => p.tarifaEstimadaCentavos));
  const lista: AjusteSplit[] = [];
  for (const c of v.cobrancas) {
    const r = c.reembolso;
    if (!r || !c.confirmadoEm) continue;
    if (r.situacao === 'aprovado')
      lista.push({ id: `reembolso-${c.id}`, tipo: 'reembolso', valorCentavos: r.valorAprovadoCentavos ?? c.valorCentavos, em: r.decididoEm ?? r.solicitadaEm, descricao: 'Reembolso aprovado', afetados: ambos, tarifaNaoRecuperadaCentavos: tarifaDe(c.id), bloqueiaVenda: true });
    else if (r.situacao === 'em_analise')
      lista.push({ id: `reembolso-${c.id}`, tipo: 'reembolso_em_analise', valorCentavos: r.valorSolicitadoCentavos ?? c.valorCentavos, em: r.solicitadaEm, descricao: 'Pedido de reembolso em análise', afetados: ambos, tarifaNaoRecuperadaCentavos: 0, bloqueiaVenda: true });
  }
  for (const o of v.ocorrencias) {
    if (o.tipo === 'estorno') {
      const liquidou = v.parcelasFinanceiras.some((p) => p.pagamentoId === o.pagamentoId && p.situacao === 'liquidada');
      lista.push({ id: o.id, tipo: 'estorno', valorCentavos: o.valorCentavos, em: o.ocorridaEm, descricao: 'Estorno informado pelo provedor', afetados: ambos, tarifaNaoRecuperadaCentavos: liquidou ? tarifaDe(o.pagamentoId) : 0, bloqueiaVenda: true });
    } else if (o.situacao === 'em_contestacao' || o.situacao === 'contestado')
      lista.push({ id: o.id, tipo: 'contestacao', valorCentavos: o.valorCentavos, em: o.ocorridaEm, descricao: 'Contestação aberta: liquidação retida', afetados: ambos, tarifaNaoRecuperadaCentavos: 0, bloqueiaVenda: true });
  }
  for (const a of v.ajustes)
    lista.push({ id: a.id, tipo: 'ajuste', valorCentavos: a.valorCentavos, em: a.registradoEm, descricao: `Ajuste financeiro: ${a.motivo}`, afetados: ambos, tarifaNaoRecuperadaCentavos: 0, bloqueiaVenda: false });
  return lista.sort((a, b) => a.em.localeCompare(b.em));
}

/* ---------- Extrato e carteira (seções 15 e 16) ---------- */

export type StatusLancamento = 'pendente' | 'previsto' | 'disponivel' | 'reservado' | 'bloqueado' | 'em_processamento' | 'transferido' | 'cancelado' | 'informativo';
export type TipoLancamento = 'venda_pendente' | 'repasse' | 'tarifa' | 'imposto' | 'reserva_tarifa' | 'saque' | 'ajuste';

export interface Lancamento {
  id: string;
  beneficiario: BeneficiarioChave;
  data: DataCivil;
  tipo: TipoLancamento;
  descricao: string;
  /** Identificador do registro de origem (parcela, tarifa, saque ou ajuste). */
  identificador: string;
  vendaId: Id | null;
  saqueId: Id | null;
  entradaCentavos: Centavos;
  saidaCentavos: Centavos;
  tarifaCentavos: Centavos;
  ajusteCentavos: Centavos;
  status: StatusLancamento;
  /** Entra na conta do saldo disponível. */
  afetaSaldo: boolean;
  /** Data em que a reserva de reembolso termina. Null quando não há reserva. */
  liberadoEm: DataCivil | null;
  /** Saldo disponível depois deste lançamento. Null quando o lançamento não mexe no saldo. */
  saldoCentavos: Centavos | null;
}

const statusDaParcela = (d: DistribuicaoSplit, p: ParcelaSplit): StatusLancamento => {
  if (p.situacao === 'cancelada') return 'cancelado';
  if (d.situacao === 'bloqueada' || d.situacao === 'incompativel' || p.situacao === 'retida') return 'bloqueado';
  return p.situacao === 'liquidada' ? 'disponivel' : 'previsto';
};

const parteDe = (b: BeneficiarioChave, p: ParcelaSplit) => (b === 'floxhub' ? p.floxhubCentavos : p.casa365Centavos);
const tarifaDe = (b: BeneficiarioChave, t: TarifaAtribuida) => (b === 'floxhub' ? t.floxhub : t.casa365);

/** Saque que conta contra o saldo: em processamento ou concluído. */
export const saqueAtivo = (s: Pick<Saque, 'situacao'>) => s.situacao === 'em_processamento' || s.situacao === 'concluido';

/**
 * Lançamentos de uma beneficiária, do mais antigo ao mais recente, com o saldo disponível
 * calculado a cada passo. Uma beneficiária nunca vê lançamentos da outra.
 */
export function lancamentosDe(
  b: BeneficiarioChave,
  distribuicoes: DistribuicaoSplit[],
  saques: Saque[],
  opcoes: { hoje?: DataCivil } = {},
): Lancamento[] {
  const lista: Lancamento[] = [];
  const hoje = opcoes.hoje ?? null;
  const base = { beneficiario: b, saqueId: null, entradaCentavos: 0, saidaCentavos: 0, tarifaCentavos: 0, ajusteCentavos: 0, liberadoEm: null, saldoCentavos: null };
  for (const d of distribuicoes) {
    // Reserva de reembolso: o dinheiro já liquidou, mas só fica sacável depois do prazo.
    const dias = reservaDaRegra(d.regra);
    const liberadoEm = dias > 0 ? somarDias(d.referencia, dias) : null;
    const reservadoAgora = !!(hoje && liberadoEm && liberadoEm > hoje);
    if (d.situacao === 'pendente') {
      const parte = b === 'floxhub' ? d.floxhubBrutoCentavos : d.casa365BrutoCentavos;
      lista.push({ ...base, id: `${d.vendaId}:pendente:${b}`, data: d.referencia, tipo: 'venda_pendente', descricao: `Venda aguardando pagamento · ${d.planoNome}`, identificador: d.vendaId, vendaId: d.vendaId, entradaCentavos: parte, status: 'pendente', afetaSaldo: false });
      continue;
    }
    for (const p of d.parcelasSplit) {
      const status = statusDaParcela(d, p);
      const statusEfetivo: StatusLancamento = reservadoAgora && status === 'disponivel' ? 'reservado' : status;
      const data = p.liquidadoEm ?? p.liquidacaoPrevista;
      const chave = `${p.pagamentoId}:${p.numero}`;
      const conta = statusEfetivo === 'disponivel';
      lista.push({ ...base, id: `${chave}:repasse:${b}`, data, tipo: 'repasse', descricao: `Repasse da parcela ${p.numero} de ${p.de} · ${d.planoNome}`, identificador: chave, vendaId: d.vendaId, entradaCentavos: parteDe(b, p), status: statusEfetivo, afetaSaldo: conta, liberadoEm });
      const tarifa = tarifaDe(b, p.tarifa);
      if (tarifa > 0) lista.push({ ...base, id: `${chave}:tarifa:${b}`, data, tipo: 'tarifa', descricao: `Tarifa atribuída da parcela ${p.numero}`, identificador: chave, vendaId: d.vendaId, saidaCentavos: tarifa, tarifaCentavos: tarifa, status: statusEfetivo, afetaSaldo: conta, liberadoEm });
      // Imposto da 365 sobre o valor da parcela, no mesmo prazo do repasse.
      const impostoParcela = b === 'casa365' ? impostoDaRegra(d.regra, p.valorCentavos) : 0;
      if (impostoParcela > 0)
        lista.push({ ...base, id: `${chave}:imposto:${b}`, data, tipo: 'imposto', descricao: `Imposto da 365 da parcela ${p.numero}`, identificador: chave, vendaId: d.vendaId, saidaCentavos: impostoParcela, status: statusEfetivo, afetaSaldo: conta, liberadoEm });
      if (p.tarifa.semResponsavel > 0 && status !== 'cancelado')
        lista.push({
          ...base,
          id: `${chave}:reserva:${b}`,
          data,
          tipo: 'reserva_tarifa',
          descricao: `Tarifa sem responsável definido da parcela ${p.numero}, reservada até a decisão`,
          identificador: chave,
          vendaId: d.vendaId,
          saidaCentavos: p.tarifa.semResponsavel,
          tarifaCentavos: p.tarifa.semResponsavel,
          status: conta ? 'bloqueado' : status,
          afetaSaldo: conta,
          liberadoEm,
        });
    }
    for (const a of d.ajustes.filter((x) => x.tipo === 'ajuste'))
      lista.push({ ...base, id: `${a.id}:${b}`, data: dataCivil(new Date(a.em)), tipo: 'ajuste', descricao: `${a.descricao} (divisão a definir)`, identificador: a.id, vendaId: d.vendaId, ajusteCentavos: a.valorCentavos, status: 'informativo', afetaSaldo: false });
  }
  for (const s of saques.filter((x) => x.beneficiarioId === b)) {
    const status: StatusLancamento = s.situacao === 'concluido' ? 'transferido' : s.situacao === 'em_processamento' ? 'em_processamento' : 'cancelado';
    lista.push({ ...base, id: `${s.id}:saque`, data: dataCivil(new Date(s.solicitadoEm)), tipo: 'saque', descricao: `Saque ${s.codigo} para ${s.contaDestinoDescricao}`, identificador: s.codigo, vendaId: null, saqueId: s.id, saidaCentavos: s.valorCentavos, status, afetaSaldo: saqueAtivo(s) });
  }
  lista.sort((x, y) => x.data.localeCompare(y.data) || ordemTipo(x.tipo) - ordemTipo(y.tipo) || x.id.localeCompare(y.id));
  let saldo = 0;
  return lista.map((l) => {
    if (!l.afetaSaldo) return l;
    saldo += l.entradaCentavos - l.saidaCentavos;
    return { ...l, saldoCentavos: saldo };
  });
}

const ORDEM: TipoLancamento[] = ['venda_pendente', 'repasse', 'tarifa', 'imposto', 'reserva_tarifa', 'ajuste', 'saque'];
const ordemTipo = (t: TipoLancamento) => ORDEM.indexOf(t);

export interface Carteira {
  beneficiario: BeneficiarioChave;
  disponivelCentavos: Centavos;
  pendenteCentavos: Centavos;
  aReceberCentavos: Centavos;
  bloqueadoCentavos: Centavos;
  /** Liquidado, mas ainda dentro dos 7 dias de reserva para reembolso. */
  reservadoPrazoCentavos: Centavos;
  emProcessamentoCentavos: Centavos;
  transferidoCentavos: Centavos;
  ajustesCentavos: Centavos;
  tarifasCentavos: Centavos;
  tarifasReservadasCentavos: Centavos;
  /** Imposto da 365 já descontado dos lançamentos. */
  impostosCentavos: Centavos;
  /** Repasse líquido já liquidado, antes de reservas e saques. */
  liquidadoCentavos: Centavos;
}

/** Saldos calculados só dos lançamentos (seção 15): ninguém altera saldo à mão. */
export function carteiraDe(b: BeneficiarioChave, lancamentos: Lancamento[]): Carteira {
  const meus = lancamentos.filter((l) => l.beneficiario === b);
  const soma = (f: (l: Lancamento) => boolean, v: (l: Lancamento) => Centavos) => somar(meus.filter(f).map(v));
  const liquido = (l: Lancamento) => l.entradaCentavos - l.saidaCentavos;
  const ehValor = (l: Lancamento) => l.tipo === 'repasse' || l.tipo === 'tarifa' || l.tipo === 'imposto' || l.tipo === 'reserva_tarifa';
  return {
    beneficiario: b,
    disponivelCentavos: soma((l) => l.afetaSaldo, liquido),
    pendenteCentavos: soma((l) => l.tipo === 'venda_pendente', (l) => l.entradaCentavos),
    aReceberCentavos: soma((l) => ehValor(l) && l.status === 'previsto', liquido),
    // Venda retida: o repasse inteiro fica bloqueado e a reserva de tarifa já está dentro dele.
    // Venda liberada: só a reserva de tarifa sem responsável fica bloqueada no saldo.
    bloqueadoCentavos: soma((l) => (l.tipo === 'repasse' || l.tipo === 'tarifa') && l.status === 'bloqueado', liquido) + soma((l) => l.tipo === 'reserva_tarifa' && l.status === 'bloqueado' && l.afetaSaldo, (l) => l.saidaCentavos),
    reservadoPrazoCentavos: soma((l) => l.status === 'reservado', liquido),
    emProcessamentoCentavos: soma((l) => l.tipo === 'saque' && l.status === 'em_processamento', (l) => l.saidaCentavos),
    transferidoCentavos: soma((l) => l.tipo === 'saque' && l.status === 'transferido', (l) => l.saidaCentavos),
    ajustesCentavos: soma((l) => l.tipo === 'ajuste', (l) => l.ajusteCentavos),
    tarifasCentavos: soma((l) => l.tipo === 'tarifa' && l.status !== 'cancelado', (l) => l.tarifaCentavos),
    tarifasReservadasCentavos: soma((l) => l.tipo === 'reserva_tarifa' && l.status !== 'cancelado', (l) => l.tarifaCentavos),
    impostosCentavos: soma((l) => l.tipo === 'imposto' && l.status !== 'cancelado', (l) => l.saidaCentavos),
    liquidadoCentavos: soma((l) => (l.tipo === 'repasse' || l.tipo === 'tarifa') && l.status === 'disponivel', liquido),
  };
}

/* ---------- Saques (seções 18 e 19) ---------- */

export type MotivoSaqueRecusado = 'outro_beneficiario' | 'valor_invalido' | 'abaixo_minimo' | 'acima_saldo' | 'acima_limite' | 'acima_limite_diario' | 'conta_nao_validada';

/**
 * Validação do pedido de saque. Na Fase 2 o servidor e o provedor repetem esta validação com
 * confirmação reforçada de identidade; o que roda aqui não é segurança financeira.
 */
export function validarSaque(e: {
  valorCentavos: Centavos;
  beneficiario: BeneficiarioChave;
  proprio: BeneficiarioChave | null;
  disponivelCentavos: Centavos;
  sacadoHojeCentavos: Centavos;
  contaValidada: boolean;
}): MotivoSaqueRecusado | null {
  if (e.proprio !== e.beneficiario) return 'outro_beneficiario';
  if (!Number.isInteger(e.valorCentavos) || e.valorCentavos <= 0) return 'valor_invalido';
  if (e.valorCentavos < LIMITES_SAQUE.minimoCentavos) return 'abaixo_minimo';
  if (e.valorCentavos > e.disponivelCentavos) return 'acima_saldo';
  if (e.valorCentavos > LIMITES_SAQUE.maximoPorSaqueCentavos) return 'acima_limite';
  if (e.sacadoHojeCentavos + e.valorCentavos > LIMITES_SAQUE.maximoDiarioCentavos) return 'acima_limite_diario';
  if (!e.contaValidada) return 'conta_nao_validada';
  return null;
}

export const TEXTO_SAQUE_RECUSADO: Record<MotivoSaqueRecusado, string> = {
  outro_beneficiario: 'Só é possível pedir saque da carteira da sua própria empresa.',
  valor_invalido: 'Informe um valor maior que zero.',
  abaixo_minimo: `O valor mínimo de saque é ${formatarMoeda(LIMITES_SAQUE.minimoCentavos)}.`,
  acima_saldo: 'O valor é maior que o saldo disponível.',
  acima_limite: `O limite por saque é ${formatarMoeda(LIMITES_SAQUE.maximoPorSaqueCentavos)}.`,
  acima_limite_diario: `O limite diário de saques é ${formatarMoeda(LIMITES_SAQUE.maximoDiarioCentavos)}.`,
  conta_nao_validada: 'A conta de destino ainda não foi validada.',
};

/** Situação do saque simulado na data: em processamento até o prazo, depois concluído. */
export function situacaoSaqueEm(s: Saque, agora: Date): Saque {
  if (s.situacao !== 'em_processamento') return s;
  const prazo = somarDias(dataCivil(new Date(s.solicitadoEm)), LIMITES_SAQUE.diasParaConcluir);
  if (dataCivil(agora) < prazo) return s;
  const em = `${prazo}T12:00:00.000Z`;
  return { ...s, situacao: 'concluido', concluidoEm: em, historico: [...s.historico, { em, situacao: 'concluido', texto: 'Transferência simulada concluída. Nenhum valor foi movimentado.' }] };
}

/* ---------- Recebimentos futuros e antecipação (seções 17 e 20) ---------- */

export interface RecebimentoFuturo {
  vendaId: Id;
  pagamentoId: Id;
  parcela: string;
  planoNome: string;
  previstoCentavos: Centavos;
  confirmado: boolean;
  tarifaEstimadaCentavos: Centavos;
  reservaCentavos: Centavos;
  liquidoPrevistoCentavos: Centavos;
  dataEstimada: DataCivil;
  metodo: MetodoPagamento;
}

export function recebimentosFuturos(b: BeneficiarioChave, distribuicoes: DistribuicaoSplit[]): RecebimentoFuturo[] {
  return distribuicoes
    .filter((d) => d.situacao === 'prevista' || d.situacao === 'parcial')
    .flatMap((d) =>
      d.parcelasSplit
        .filter((p) => p.situacao === 'prevista')
        .map((p) => {
          const previsto = parteDe(b, p);
          const tarifa = tarifaDe(b, p.tarifa);
          return {
            vendaId: d.vendaId,
            pagamentoId: p.pagamentoId,
            parcela: `${p.numero} de ${p.de}`,
            planoNome: d.planoNome,
            previstoCentavos: previsto,
            confirmado: true,
            tarifaEstimadaCentavos: tarifa,
            reservaCentavos: p.tarifa.semResponsavel,
            liquidoPrevistoCentavos: previsto - tarifa - p.tarifa.semResponsavel,
            dataEstimada: p.liquidacaoPrevista,
            metodo: d.metodo,
          };
        }),
    )
    .sort((a, b2) => a.dataEstimada.localeCompare(b2.dataEstimada) || a.vendaId.localeCompare(b2.vendaId));
}

/**
 * Antecipação apenas calculada (seção 20): elegíveis são parcelas de cartão a liquidar. A tarifa
 * vem dos parâmetros; enquanto não houver tarifa definida, o líquido estimado fica igual ao bruto
 * e a tela avisa. Nada é pedido ao provedor.
 */
export function antecipacaoEstimada(recebimentos: RecebimentoFuturo[], parametros: ParametrosFinanceiros) {
  const elegiveis = recebimentos.filter((r) => r.metodo === 'cartao');
  const valor = somar(elegiveis.map((r) => r.liquidoPrevistoCentavos));
  const regra = parametros.tarifas.antecipacao;
  const tarifa = regra.aplicada ? regra.fixoCentavos * elegiveis.length + percentual(Math.max(0, valor), regra.percentualBp) : 0;
  return { quantidade: elegiveis.length, elegivelCentavos: valor, tarifaEstimadaCentavos: tarifa, liquidoEstimadoCentavos: valor - tarifa, tarifaDefinida: regra.aplicada };
}

/* ---------- Simulador (seção 12) ---------- */

export interface EntradaSimulacao {
  valorCentavos: Centavos;
  meses: number;
  metodo: MetodoPagamento;
  parcelas: number;
  descontoCentavos: Centavos;
  /** Tarifa informada para a simulação (fixo por parcela e percentual). Null: parâmetros demonstrativos. */
  tarifa: { fixoCentavos: Centavos; percentualBp: number } | null;
  responsabilidade: ResponsabilidadeTarifas;
  valorMesFloxhubCentavos: Centavos;
  hoje: DataCivil;
  /** Imposto da 365 sobre o bruto, em pontos-base (600 = 6%). */
  impostoPercentualBp?: number;
}

export interface ResultadoSimulacao {
  viabilidade: Viabilidade;
  parcelas: Array<{ numero: number; valorCentavos: Centavos; floxhubCentavos: Centavos; casa365Centavos: Centavos; tarifa: TarifaAtribuida; liquidoFloxhubCentavos: Centavos; liquido365Centavos: Centavos; recebimentoEstimado: DataCivil }>;
  tarifas: TarifaAtribuida;
  liquidoFloxhubCentavos: Centavos;
  liquido365Centavos: Centavos;
  impostoCentavos: Centavos;
}

/** Calcula sem gravar: não cria venda, cobrança, lançamento nem histórico. */
export function simularSplit(e: EntradaSimulacao, parametros: ParametrosFinanceiros): ResultadoSimulacao {
  const regra = { valorMesFloxhubCentavos: e.valorMesFloxhubCentavos };
  const final = Math.max(0, e.valorCentavos - Math.max(0, Math.min(e.descontoCentavos, e.valorCentavos)));
  const quantidade = e.metodo === 'pix' ? 1 : Math.max(1, e.parcelas);
  const valores = final > 0 ? dividirEmParcelas(final, quantidade) : [];
  const floxhub = e.meses > 0 ? remuneracaoFloxhub(e.meses, regra) : 0;
  const partes = repartirParcelas(valores, Math.min(floxhub, final));
  const parcelas = valores.map((valor, i) => {
    const numero = i + 1;
    const porTipo: Partial<Record<TipoTarifa, Centavos>> = e.tarifa
      ? { [e.metodo === 'pix' ? 'pix' : 'cartao']: e.metodo === 'pix' && numero > 1 ? 0 : e.tarifa.fixoCentavos + percentual(valor, e.tarifa.percentualBp) }
      : tarifasPorTipo(e.metodo, valor, numero, quantidade, parametros);
    const tarifa = atribuirTarifas(porTipo, e.metodo, e.responsabilidade);
    const parte = partes[i] ?? { floxhub: 0, casa365: 0 };
    return {
      numero,
      valorCentavos: valor,
      floxhubCentavos: parte.floxhub,
      casa365Centavos: parte.casa365,
      tarifa,
      liquidoFloxhubCentavos: parte.floxhub - tarifa.floxhub,
      liquido365Centavos: parte.casa365 - tarifa.casa365,
      recebimentoEstimado: somarDias(e.hoje, e.metodo === 'pix' ? parametros.liquidacaoPixDias : numero * parametros.liquidacaoCartaoDias),
    };
  });
  const tarifas = somarTarifas(parcelas.map((p) => p.tarifa));
  const imposto = percentual(final, e.impostoPercentualBp ?? 0);
  return {
    viabilidade: avaliarViabilidade({ valorCentavos: e.valorCentavos, meses: e.meses, descontoCentavos: e.descontoCentavos, tarifasCentavos: tarifas.total, regra }),
    parcelas,
    tarifas,
    liquidoFloxhubCentavos: somar(parcelas.map((p) => p.liquidoFloxhubCentavos)),
    liquido365Centavos: somar(parcelas.map((p) => p.liquido365Centavos)) - imposto,
    impostoCentavos: imposto,
  };
}

/* ---------- Conciliação do split (seção 22) ---------- */

export type SituacaoConciliacaoSplit = 'conciliado' | 'pendente' | 'divergencia';

export interface ItemConciliacaoSplit {
  item: string;
  interno: Centavos | null;
  externo: Centavos | null;
  diferenca: Centavos | null;
  origem: string;
}

export interface ConciliacaoSplit {
  vendaId: Id;
  situacao: SituacaoConciliacaoSplit;
  itens: ItemConciliacaoSplit[];
  divergencias: string[];
}

/**
 * Compara a venda, o confirmado, as tarifas, a distribuição prevista e a registrada pelo provedor
 * (simulado), as liquidações e o extrato. Diferença nunca é escondida por ajuste.
 */
export function conciliarSplit(d: DistribuicaoSplit, lancamentos: Lancamento[], hoje: DataCivil): ConciliacaoSplit {
  const validas = d.parcelasSplit.filter((p) => p.situacao !== 'cancelada');
  const vencidas = validas.filter((p) => p.liquidacaoPrevista <= hoje);
  const liquidadas = validas.filter((p) => p.liquidadoEm);
  const comExterno = validas.filter((p) => p.externoBrutoCentavos !== null);
  const divergencias: string[] = [];
  const item = (nome: string, interno: Centavos | null, externo: Centavos | null, origem: string): ItemConciliacaoSplit => ({ item: nome, interno, externo, diferenca: interno !== null && externo !== null ? externo - interno : null, origem });

  const brutoInterno = somar(validas.map((p) => p.valorCentavos));
  const brutoExterno = comExterno.length ? somar(comExterno.map((p) => p.externoBrutoCentavos ?? 0)) : null;
  const ausentes = vencidas.filter((p) => p.externoBrutoCentavos === null);
  if (ausentes.length) divergencias.push(`${ausentes.length} parcela(s) vencida(s) sem registro do provedor.`);
  if (brutoExterno !== null && comExterno.length === validas.length && brutoExterno !== brutoInterno) divergencias.push('O provedor informou valor bruto diferente do registrado.');

  const tarifaEstimadaLiquidadas = somar(liquidadas.map((p) => p.tarifa.total));
  const tarifaRegistrada = liquidadas.length ? somar(liquidadas.map((p) => p.externoTarifaCentavos ?? 0)) : null;
  if (tarifaRegistrada !== null && tarifaRegistrada !== tarifaEstimadaLiquidadas) divergencias.push('A tarifa registrada pelo provedor é diferente da estimada.');

  const floxhubPrevisto = somar(validas.map((p) => p.floxhubCentavos));
  const registrada = comExterno.length === validas.length && validas.length > 0 ? repartirParcelas(validas.map((p) => p.externoBrutoCentavos ?? 0), Math.min(remuneracaoFloxhub(d.meses, d.regra), brutoExterno ?? 0)) : null;
  const floxhubRegistrado = registrada ? somar(registrada.map((r) => r.floxhub)) : null;
  const casa365Registrado = registrada ? somar(registrada.map((r) => r.casa365)) : null;
  if (floxhubPrevisto + somar(validas.map((p) => p.casa365Centavos)) !== brutoInterno) divergencias.push('A soma da distribuição não fecha com o valor da venda.');
  if (casa365Registrado !== null && casa365Registrado !== somar(validas.map((p) => p.casa365Centavos))) divergencias.push('A parte do 365 registrada difere da prevista.');
  if (!d.regraEncontrada) divergencias.push(`A versão de regra ${d.versaoGuardada} guardada na venda não foi encontrada. O cálculo usou a regra inicial.`);
  if (d.situacao === 'incompativel') divergencias.push('A venda não cobre a remuneração da FloxHub.');

  const daVenda = lancamentos.filter((l) => l.vendaId === d.vendaId && l.tipo === 'repasse' && l.status !== 'cancelado');
  const extrato = somar(daVenda.map((l) => l.entradaCentavos));
  if (daVenda.length && extrato !== brutoInterno) divergencias.push('O extrato das carteiras não fecha com a distribuição.');

  const itens = [
    item('Valor bruto da venda', d.valorBrutoCentavos, brutoExterno, 'Condições guardadas na contratação e registro do provedor'),
    item('Valor confirmado', d.valorPagoCentavos, null, 'Cobranças confirmadas da venda'),
    item('Tarifas das parcelas liquidadas', tarifaEstimadaLiquidadas, tarifaRegistrada, 'Parâmetros guardados na cobrança e tarifa informada na liquidação'),
    item('Distribuição FloxHub', floxhubPrevisto, floxhubRegistrado, `Regra ${d.regra.versao}: ${formatarMoeda(d.regra.valorMesFloxhubCentavos)} por mês`),
    item('Distribuição 365', somar(validas.map((p) => p.casa365Centavos)), casa365Registrado, 'Valor da venda menos a remuneração da FloxHub'),
    item('Líquido FloxHub', d.liquidoFloxhubCentavos, null, 'Repasse menos tarifas atribuídas'),
    item('Líquido 365', d.liquido365Centavos, null, 'Repasse menos tarifas atribuídas'),
    item('Liquidações', liquidadas.length, vencidas.length, 'Parcelas liquidadas e parcelas com data já passada'),
    item('Extrato das carteiras', extrato, brutoInterno, 'Soma dos repasses nos extratos das duas empresas'),
  ];
  const situacao: SituacaoConciliacaoSplit = divergencias.length ? 'divergencia' : liquidadas.length < validas.length ? 'pendente' : 'conciliado';
  return { vendaId: d.vendaId, situacao, itens, divergencias };
}

export const ROTULO_SITUACAO_DISTRIBUICAO: Record<SituacaoDistribuicao, string> = {
  pendente: 'Aguardando pagamento',
  prevista: 'Prevista',
  parcial: 'Parcialmente liquidada',
  concluida: 'Concluída (simulada)',
  bloqueada: 'Reservada',
  cancelada: 'Sem valor a distribuir',
  incompativel: 'Incompatível',
};

export const TOM_SITUACAO_DISTRIBUICAO: Record<SituacaoDistribuicao, 'sucesso' | 'atencao' | 'erro' | 'informacao' | 'neutro'> = {
  pendente: 'neutro',
  prevista: 'informacao',
  parcial: 'informacao',
  concluida: 'sucesso',
  bloqueada: 'atencao',
  cancelada: 'neutro',
  incompativel: 'erro',
};

export const ROTULO_STATUS_LANCAMENTO: Record<StatusLancamento, string> = {
  pendente: 'Aguardando pagamento',
  previsto: 'A receber',
  disponivel: 'Disponível',
  reservado: 'Reservado pelo prazo de reembolso',
  bloqueado: 'Reservado',
  em_processamento: 'Em processamento',
  transferido: 'Transferido',
  cancelado: 'Cancelado',
  informativo: 'Informativo',
};

export const ROTULO_TIPO_LANCAMENTO: Record<TipoLancamento, string> = {
  venda_pendente: 'Venda aguardando pagamento',
  repasse: 'Repasse',
  tarifa: 'Tarifa',
  imposto: 'Imposto da 365',
  reserva_tarifa: 'Reserva de tarifa',
  saque: 'Saque',
  ajuste: 'Ajuste',
};

export const nomeBeneficiario = (b: BeneficiarioChave) => NOME_BENEFICIARIO[b];
