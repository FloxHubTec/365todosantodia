/**
 * Central financeira (PROMPT 12; RN-17). Telas chamam só este serviço. Vendas e cobranças são os
 * pagamentos do checkout (mesma base); cálculos ficam em utils/financeiro. Cada ação confere a
 * permissão, guarda histórico e deixa registro da operação. Ocultar na interface não é segurança:
 * na Fase 2 o servidor e o provedor decidem (RN-10.6).
 */
import { repositorios } from '@/adapters';
import { AVISO_GERENCIAL, PARAMETROS_DEMONSTRATIVOS, ROTULO_ESTADO_FINANCEIRO, ROTULO_LIQUIDACAO, ROTULO_STATUS_CUPOM, ROTULO_TARIFA, ROTULO_TIPO_TRANSACAO } from '@/config/financeiro';
import { clienteConsulta } from '@/lib/consulta';
import type { AjusteFinanceiro, Centavos, Cupom, DataCivil, EstadoFinanceiro, HistoricoFinanceiro, Id, MetodoPagamento, OcorrenciaFinanceira, OperacaoAssinatura, Pagamento, Plano, RegistroCRM, StatusCupom, TipoTransacao } from '@/types';
import { ErroAcesso, ErroEditorial } from '@/types/erros';
import { gerarCsvTabela, type ColunaCsv } from '@/utils/csv';
import { somarDias } from '@/utils/datas';
import {
  avaliarCupom,
  cobrancaEmAberto,
  conciliar,
  contasAReceber,
  mesesEntre,
  montarVendas,
  ROTULO_CONCILIACAO,
  rotuloCobranca,
  somar,
  transacoesDe,
  validarCupom,
  valorElegivelReembolso,
  vendaConfirmada,
  type AvaliacaoCupom,
  type Conciliacao,
  type ParcelaComSituacao,
  type SituacaoConciliacao,
  type TransacaoFinanceira,
  type VendaFinanceira,
} from '@/utils/financeiro';
import { dataCivil, formatarData, formatarMoeda, formatarNumero } from '@/utils/formatacao';
import { listarCancelamentos, type PontoSerie } from '@/utils/indicadores';
import { formatarDataCivil, noPeriodo } from '@/utils/periodos';
import { carregarBaseAdministrativa, exigir, registrarOperacao, type Operador } from './gestao';

export { ROTULO_CONCILIACAO, valorElegivelReembolso };
export type { SituacaoConciliacao };

/* ---------- Carga única ---------- */

interface Contexto {
  vendas: VendaFinanceira[];
  transacoes: TransacaoFinanceira[];
  pessoas: Map<Id, RegistroCRM>;
  planos: Plano[];
  ocorrencias: OcorrenciaFinanceira[];
  historico: HistoricoFinanceiro[];
  base: Awaited<ReturnType<typeof carregarBaseAdministrativa>>;
}

/** Mesma carga da central financeira, reaproveitada pelo split (PROMPT 13): uma base só. */
export const carregarContextoFinanceiro = (agora: Date) => carregar(agora);

async function carregar(agora: Date): Promise<Contexto> {
  // Uma carga por dia para a central financeira e o split: as duas leem a mesma base.
  return clienteConsulta.fetchQuery({
    queryKey: ['base', 'financeiro', dataCivil(agora)],
    queryFn: async () => {
      const [base, ocorrencias, externos, ajustes, historico, regras] = await Promise.all([
        carregarBaseAdministrativa(),
        repositorios.financeiro.listarOcorrencias(),
        repositorios.financeiro.listarRegistrosExternos(agora),
        repositorios.financeiro.listarAjustes(),
        repositorios.financeiro.listarHistorico(),
        repositorios.split.listarRegras(),
      ]);
      const vendas = montarVendas({ pagamentos: base.pagamentos, ocorrencias, externos, ajustes, regras });
      return { vendas, transacoes: transacoesDe(vendas), pessoas: new Map(base.registros.map((r) => [r.assinante.id, r])), planos: base.planos, ocorrencias, historico, base };
    },
  });
}

const pessoaDe = (ctx: Contexto, id: Id) => {
  const r = ctx.pessoas.get(id);
  return { nome: r?.assinante.nome ?? 'Conta removida', numero: r?.assinante.numeroPublico ?? '' };
};

/* ---------- Filtros (seção 3) ---------- */

export type CriterioData = 'contratacao' | 'pagamento' | 'vencimento' | 'liquidacao';
export const ROTULO_CRITERIO: Record<CriterioData, string> = {
  contratacao: 'Data da contratação',
  pagamento: 'Data do pagamento (confirmação)',
  vencimento: 'Data de vencimento da assinatura',
  liquidacao: 'Data de liquidação',
};

export interface FiltroVendas {
  de: DataCivil;
  ate: DataCivil;
  criterio: CriterioData;
  planoId?: Id | null;
  metodo?: MetodoPagamento | null;
  /** Só cartão: parcelado (true) ou à vista (false). */
  parcelado?: boolean | null;
  estado?: EstadoFinanceiro | null;
  /** Só as que chegaram a ter pagamento confirmado. */
  confirmadas?: boolean;
  operacao?: OperacaoAssinatura | null;
  busca?: string;
}

export interface LinhaVenda extends VendaFinanceira {
  nome: string;
  numero: string;
  /** Vencimento da assinatura quando esta é a venda vigente da pessoa. */
  vigenciaAte: string | null;
}

const normalizar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function vigenciaDe(ctx: Contexto, v: VendaFinanceira): string | null {
  const r = ctx.pessoas.get(v.assinanteId);
  if (!r?.assinatura || !v.pagamento || v.estado === 'estornado') return null;
  const atual = ctx.vendas.filter((x) => x.assinanteId === v.assinanteId && x.pagamento && x.estado !== 'estornado').sort((a, b) => (b.confirmadaEm ?? '').localeCompare(a.confirmadaEm ?? ''))[0];
  return atual?.id === v.id ? r.assinatura.vencimento : null;
}

function linhasVenda(ctx: Contexto): LinhaVenda[] {
  return ctx.vendas.map((v) => ({ ...v, ...pessoaDe(ctx, v.assinanteId), vigenciaAte: vigenciaDe(ctx, v) }));
}

export function filtrarVendas(linhas: LinhaVenda[], f: FiltroVendas): LinhaVenda[] {
  const periodo = { de: f.de, ate: f.ate };
  const termo = normalizar(f.busca?.trim() ?? '');
  return linhas.filter((v) => {
    const naData =
      f.criterio === 'contratacao'
        ? noPeriodo(v.criadaEm, periodo)
        : f.criterio === 'pagamento'
          ? noPeriodo(v.confirmadaEm, periodo)
          : f.criterio === 'vencimento'
            ? noPeriodo(v.vigenciaAte, periodo)
            : v.parcelasFinanceiras.some((p) => p.externo?.liquidadoEm && p.externo.liquidadoEm >= f.de && p.externo.liquidadoEm <= f.ate);
    if (!naData) return false;
    if (f.planoId && v.condicoes.planoId !== f.planoId) return false;
    if (f.metodo && v.metodo !== f.metodo) return false;
    if (f.parcelado != null && (v.metodo !== 'cartao' || v.parcelas > 1 !== f.parcelado)) return false;
    if (f.estado && v.estado !== f.estado) return false;
    if (f.confirmadas && !vendaConfirmada(v)) return false;
    if (f.operacao && v.operacao !== f.operacao) return false;
    if (termo && !normalizar(`${v.nome} ${v.numero} ${v.id} ${v.cobrancas.map((c) => c.codigo).join(' ')}`).includes(termo)) return false;
    return true;
  });
}

export interface FiltroTransacoes {
  de: DataCivil;
  ate: DataCivil;
  tipo?: TipoTransacao | null;
  /** Chave da situação; "pendente" reúne criada, pendente e em processamento. */
  situacao?: string | null;
  metodo?: MetodoPagamento | null;
  busca?: string;
  vendaId?: Id | null;
}

export interface LinhaTransacao extends TransacaoFinanceira {
  nome: string;
  numero: string;
}

const PENDENTES = ['iniciado', 'aguardando', 'processando'];

export function filtrarTransacoes(lista: LinhaTransacao[], f: FiltroTransacoes): LinhaTransacao[] {
  const termo = normalizar(f.busca?.trim() ?? '');
  return lista.filter((t) => {
    if (!noPeriodo(t.data, { de: f.de, ate: f.ate })) return false;
    if (f.tipo && t.tipo !== f.tipo) return false;
    if (f.situacao && (f.situacao === 'pendente' ? !PENDENTES.includes(t.situacaoChave) : t.situacaoChave !== f.situacao)) return false;
    if (f.metodo && t.metodo !== f.metodo) return false;
    if (f.vendaId && t.vendaId !== f.vendaId) return false;
    if (termo && !normalizar(`${t.nome} ${t.numero} ${t.descricao} ${t.id}`).includes(termo)) return false;
    return true;
  });
}

const linhasTransacao = (ctx: Contexto): LinhaTransacao[] => ctx.transacoes.map((t) => ({ ...t, ...pessoaDe(ctx, t.assinanteId) }));

/** Link para uma lista filtrada. Com de e ate, o período vai como personalizado. */
const busca = (base: string, params: Record<string, string | number | boolean | null | undefined>) => {
  const q = new URLSearchParams();
  if (params.de && params.ate) q.set('periodo', 'personalizado');
  for (const [k, v] of Object.entries(params)) if (v !== null && v !== undefined && v !== '' && v !== false) q.set(k, v === true ? '1' : String(v));
  return `${base}?${q}`;
};

/* ---------- Central financeira (seções 2 a 4) ---------- */

export interface IndicadorFinanceiro {
  chave: string;
  titulo: string;
  valor: number;
  formato: 'moeda' | 'numero';
  /** Texto depois do valor: "em 3 cobranças". */
  complemento?: string;
  definicao: string;
  criterio: string;
  para: string;
}

export interface GraficoFinanceiro {
  chave: string;
  titulo: string;
  legenda: string;
  unidade: string;
  formato: 'moeda' | 'numero';
  categorico?: boolean;
  pontos: PontoSerie[];
}

export interface CentralFinanceira {
  indicadores: IndicadorFinanceiro[];
  graficos: GraficoFinanceiro[];
  alertas: Array<{ texto: string; para: string }>;
  parametrosVersao: string;
}

const qtd = (n: number, um: string, varios: string) => `em ${formatarNumero(n)} ${n === 1 ? um : varios}`;
const ROTA_VENDAS = '/admin/financeiro/vendas';
const ROTA_TRANSACOES = '/admin/financeiro/transacoes';
const ROTA_RECEBER = '/admin/financeiro/a-receber';

export async function obterCentralFinanceira(op: Operador | null, periodo: { de: DataCivil; ate: DataCivil }, agora: Date = new Date()): Promise<CentralFinanceira> {
  exigir(op, 'financeiro', 'visualizar');
  const ctx = await carregar(agora);
  const vendas = linhasVenda(ctx);
  const transacoes = linhasTransacao(ctx);
  const { de, ate } = periodo;
  const p = { de, ate };
  const v = (f: Omit<FiltroVendas, 'de' | 'ate'>) => filtrarVendas(vendas, { ...p, ...f });
  const t = (f: Omit<FiltroTransacoes, 'de' | 'ate'>) => filtrarTransacoes(transacoes, { ...p, ...f });
  const soma = (l: Array<{ valorCentavos: Centavos }>) => somar(l.map((x) => x.valorCentavos));
  const linkV = (f: Partial<FiltroVendas>) => busca(ROTA_VENDAS, { de, ate, ...f });
  const linkT = (f: Partial<FiltroTransacoes>) => busca(ROTA_TRANSACOES, { de, ate, ...f });

  const todas = v({ criterio: 'contratacao' });
  const contratadas = v({ criterio: 'contratacao', confirmadas: true });
  const pagamentos = t({ tipo: 'pagamento' });
  const pendentes = t({ tipo: 'cobranca', situacao: 'pendente' });
  const recusados = t({ tipo: 'cobranca', situacao: 'recusado' });
  const expirados = t({ tipo: 'cobranca', situacao: 'expirado' });
  const renovacoes = v({ criterio: 'pagamento', operacao: 'renovacao' });
  const reativacoes = v({ criterio: 'pagamento', operacao: 'reativacao' });
  const reembolsos = t({ tipo: 'reembolso' });
  const estornos = t({ tipo: 'estorno' });
  const contestacoes = t({ tipo: 'chargeback' });
  const liquidacoes = t({ tipo: 'liquidacao' });
  const tarifas = t({ tipo: 'tarifa', situacao: 'registrada' });
  const confirmadasNoPeriodo = v({ criterio: 'pagamento' });
  const cancelamentos = listarCancelamentos(ctx.base, { periodo: { chave: 'personalizado', de, ate } }, agora);
  const receber = contasAReceber(ctx.vendas, 0);
  const hoje = dataCivil(agora);
  const limiteProjecao = somarDias(hoje, 90);
  const projetadas = receber.parcelasAReceber.filter((x) => x.situacao === 'prevista' && x.liquidacaoPrevista <= limiteProjecao);
  const liquidaEstimado = confirmadasNoPeriodo.some((x) => !x.liquidoDefinitivo);

  const indicadores: IndicadorFinanceiro[] = [
    { chave: 'vendas', titulo: 'Total de vendas', valor: todas.length, formato: 'numero', definicao: 'Vendas iniciadas no período, em qualquer situação. Tentativas da mesma contratação contam uma vez.', criterio: 'Data da contratação', para: linkV({ criterio: 'contratacao' }) },
    { chave: 'contratado', titulo: 'Valor contratado', valor: soma(contratadas.map((x) => ({ valorCentavos: x.valorFinalCentavos }))), formato: 'moeda', complemento: qtd(contratadas.length, 'venda', 'vendas'), definicao: 'Soma das condições guardadas na contratação das vendas que tiveram pagamento confirmado.', criterio: 'Data da contratação', para: linkV({ criterio: 'contratacao', confirmadas: true }) },
    { chave: 'bruta', titulo: 'Receita bruta confirmada', valor: soma(pagamentos), formato: 'moeda', complemento: qtd(pagamentos.length, 'pagamento', 'pagamentos'), definicao: 'Pagamentos confirmados, antes de tarifas, reembolsos e estornos. Confirmado não é liquidado.', criterio: 'Data do pagamento', para: linkT({ tipo: 'pagamento' }) },
    { chave: 'pendentes', titulo: 'Pagamentos pendentes', valor: soma(pendentes), formato: 'moeda', complemento: qtd(pendentes.length, 'cobrança', 'cobranças'), definicao: 'Cobranças criadas no período e ainda sem resposta do banco. Não é receita.', criterio: 'Data da cobrança', para: linkT({ tipo: 'cobranca', situacao: 'pendente' }) },
    { chave: 'confirmados', titulo: 'Pagamentos confirmados', valor: pagamentos.length, formato: 'numero', definicao: 'Quantidade de pagamentos confirmados.', criterio: 'Data do pagamento', para: linkT({ tipo: 'pagamento' }) },
    { chave: 'recusados', titulo: 'Pagamentos recusados', valor: recusados.length, formato: 'numero', definicao: 'Cobranças no cartão que o banco recusou.', criterio: 'Data da cobrança', para: linkT({ tipo: 'cobranca', situacao: 'recusado' }) },
    { chave: 'expirados', titulo: 'Pagamentos expirados', valor: expirados.length, formato: 'numero', definicao: 'Códigos PIX que venceram sem pagamento.', criterio: 'Data da cobrança', para: linkT({ tipo: 'cobranca', situacao: 'expirado' }) },
    { chave: 'renovacoes', titulo: 'Renovações', valor: soma(renovacoes.map((x) => ({ valorCentavos: x.valorPagoCentavos }))), formato: 'moeda', complemento: qtd(renovacoes.length, 'renovação', 'renovações'), definicao: 'Renovações com pagamento confirmado.', criterio: 'Data do pagamento', para: linkV({ criterio: 'pagamento', operacao: 'renovacao' }) },
    { chave: 'reativacoes', titulo: 'Reativações', valor: soma(reativacoes.map((x) => ({ valorCentavos: x.valorPagoCentavos }))), formato: 'moeda', complemento: qtd(reativacoes.length, 'reativação', 'reativações'), definicao: 'Assinaturas que voltaram a valer com pagamento confirmado.', criterio: 'Data do pagamento', para: linkV({ criterio: 'pagamento', operacao: 'reativacao' }) },
    { chave: 'cancelamentos', titulo: 'Cancelamentos', valor: cancelamentos.length, formato: 'numero', definicao: 'Pedidos de cancelamento de assinatura. Cancelar não devolve valores sozinho.', criterio: 'Data do pedido', para: busca('/admin/assinaturas/cancelamentos', { periodo: 'personalizado', de, ate }) },
    { chave: 'reembolsos', titulo: 'Reembolsos', valor: soma(reembolsos), formato: 'moeda', complemento: qtd(reembolsos.length, 'reembolso', 'reembolsos'), definicao: 'Reembolsos aprovados pela equipe e registrados em simulação. Nenhuma devolução real.', criterio: 'Data da decisão', para: linkT({ tipo: 'reembolso' }) },
    { chave: 'estornos', titulo: 'Estornos', valor: soma(estornos), formato: 'moeda', complemento: qtd(estornos.length, 'estorno', 'estornos'), definicao: 'Transações de cartão revertidas, como o provedor informou.', criterio: 'Data do estorno', para: linkT({ tipo: 'estorno' }) },
    { chave: 'contestacoes', titulo: 'Em contestação', valor: soma(contestacoes), formato: 'moeda', complemento: qtd(contestacoes.length, 'contestação', 'contestações'), definicao: 'Contestações abertas pelo titular do cartão junto ao banco. A decisão é do banco emissor.', criterio: 'Data da abertura', para: linkT({ tipo: 'chargeback' }) },
    { chave: 'a_receber', titulo: 'Valores a receber', valor: receber.naoLiquidadoCentavos, formato: 'moeda', complemento: qtd(receber.parcelasAReceber.filter((x) => x.situacao === 'prevista').length, 'parcela', 'parcelas'), definicao: 'Valor líquido estimado de parcelas confirmadas ainda não liquidadas. Posição de hoje, sem as retidas por contestação.', criterio: `Posição em ${formatarDataCivil(hoje)}`, para: ROTA_RECEBER },
    { chave: 'liquidados', titulo: 'Valores liquidados', valor: soma(liquidacoes), formato: 'moeda', complemento: qtd(liquidacoes.length, 'liquidação', 'liquidações'), definicao: 'Valor líquido que o provedor simulado liberou.', criterio: 'Data de liquidação', para: linkT({ tipo: 'liquidacao' }) },
    { chave: 'tarifas', titulo: 'Tarifas registradas', valor: soma(tarifas), formato: 'moeda', definicao: 'Tarifas informadas pelo provedor simulado nas liquidações. Tarifas estimadas ficam fora.', criterio: 'Data de liquidação', para: linkT({ tipo: 'tarifa', situacao: 'registrada' }) },
    { chave: 'liquida', titulo: liquidaEstimado ? 'Receita líquida (estimada)' : 'Receita líquida', valor: somar(confirmadasNoPeriodo.map((x) => x.liquidoCentavos)), formato: 'moeda', complemento: qtd(confirmadasNoPeriodo.length, 'venda', 'vendas'), definicao: 'Vendas confirmadas no período, descontadas tarifas, reembolsos e estornos, somados os ajustes. Estimada enquanto alguma tarifa ainda não foi registrada.', criterio: 'Data do pagamento', para: linkV({ criterio: 'pagamento' }) },
    { chave: 'projecao', titulo: 'Projeção de recebimento', valor: somar(projetadas.map((x) => x.liquidoEstimadoCentavos)), formato: 'moeda', complemento: qtd(projetadas.length, 'parcela', 'parcelas'), definicao: 'Parcelas confirmadas com liquidação prevista nos próximos 90 dias, pelos prazos demonstrativos. Não inclui renovações futuras.', criterio: `De ${formatarDataCivil(hoje)} a ${formatarDataCivil(limiteProjecao)}`, para: busca(ROTA_RECEBER, { ate: limiteProjecao }) },
  ];

  const meses = mesesEntre(de, ate);
  const rotuloMes = (chave: string) => {
    const [a, m] = chave.split('-');
    return `${m}/${a}`;
  };
  const cancelamentosMes = (m: { de: DataCivil; ate: DataCivil }) => listarCancelamentos(ctx.base, { periodo: { chave: 'personalizado', de: m.de, ate: m.ate } }, agora).length;
  const futuros = mesesEntre(hoje, somarDias(hoje, 365)).map((m) => ({ ...m, valor: somar(receber.parcelasAReceber.filter((x) => x.situacao === 'prevista' && x.liquidacaoPrevista >= m.de && x.liquidacaoPrevista <= m.ate).map((x) => x.liquidoEstimadoCentavos)) })).filter((m) => m.valor > 0);
  const confirmadas = v({ criterio: 'pagamento' });
  const graficos: GraficoFinanceiro[] = [
    { chave: 'evolucao', titulo: 'Evolução das vendas', legenda: 'Vendas iniciadas por mês, pela data da contratação.', unidade: 'vendas', formato: 'numero', pontos: meses.map((m) => ({ rotulo: rotuloMes(m.chave), valor: filtrarVendas(vendas, { de: m.de, ate: m.ate, criterio: 'contratacao' }).length, para: busca(ROTA_VENDAS, { de: m.de, ate: m.ate, criterio: 'contratacao' }) })) },
    { chave: 'receita', titulo: 'Receita bruta por mês', legenda: 'Pagamentos confirmados por mês, pela data da confirmação.', unidade: 'reais', formato: 'moeda', pontos: meses.map((m) => ({ rotulo: rotuloMes(m.chave), valor: soma(filtrarTransacoes(transacoes, { de: m.de, ate: m.ate, tipo: 'pagamento' })), para: busca(ROTA_TRANSACOES, { de: m.de, ate: m.ate, tipo: 'pagamento' }) })) },
    { chave: 'planos', titulo: 'Vendas confirmadas por plano', legenda: 'Vendas com pagamento confirmado no período, por plano contratado.', unidade: 'vendas', formato: 'numero', categorico: true, pontos: ctx.planos.map((pl) => ({ rotulo: pl.nome, valor: confirmadas.filter((x) => x.condicoes.planoId === pl.id).length, para: linkV({ criterio: 'pagamento', planoId: pl.id }) })) },
    {
      chave: 'formas',
      titulo: 'Vendas por forma de pagamento',
      legenda: 'Vendas com pagamento confirmado no período. Parcelar é diferente de renovação automática.',
      unidade: 'vendas',
      formato: 'numero',
      categorico: true,
      pontos: [
        { rotulo: 'PIX', valor: confirmadas.filter((x) => x.metodo === 'pix').length, para: linkV({ criterio: 'pagamento', metodo: 'pix' }) },
        { rotulo: 'Cartão à vista', valor: confirmadas.filter((x) => x.metodo === 'cartao' && x.parcelas === 1).length, para: busca(ROTA_VENDAS, { de, ate, criterio: 'pagamento', metodo: 'cartao', parcelado: '0' }) },
        { rotulo: 'Cartão parcelado', valor: confirmadas.filter((x) => x.metodo === 'cartao' && x.parcelas > 1).length, para: linkV({ criterio: 'pagamento', metodo: 'cartao', parcelado: true }) },
      ],
    },
    { chave: 'renovacoes', titulo: 'Renovações por mês', legenda: 'Renovações com pagamento confirmado, por mês.', unidade: 'renovações', formato: 'numero', pontos: meses.map((m) => ({ rotulo: rotuloMes(m.chave), valor: filtrarVendas(vendas, { de: m.de, ate: m.ate, criterio: 'pagamento', operacao: 'renovacao' }).length, para: busca(ROTA_VENDAS, { de: m.de, ate: m.ate, criterio: 'pagamento', operacao: 'renovacao' }) })) },
    { chave: 'cancelamentos', titulo: 'Cancelamentos por mês', legenda: 'Pedidos de cancelamento de assinatura, por mês.', unidade: 'cancelamentos', formato: 'numero', pontos: meses.map((m) => ({ rotulo: rotuloMes(m.chave), valor: cancelamentosMes(m), para: busca('/admin/assinaturas/cancelamentos', { periodo: 'personalizado', de: m.de, ate: m.ate }) })) },
    {
      chave: 'pendentes',
      titulo: 'Pagamentos pendentes',
      legenda: 'Cobranças criadas no período ainda sem resposta, por forma de pagamento.',
      unidade: 'cobranças',
      formato: 'numero',
      categorico: true,
      pontos: (['pix', 'cartao'] as const).map((metodo) => ({ rotulo: metodo === 'pix' ? 'PIX' : 'Cartão', valor: pendentes.filter((x) => x.metodo === metodo).length, para: linkT({ tipo: 'cobranca', situacao: 'pendente', metodo }) })),
    },
    { chave: 'futuros', titulo: 'Recebimentos futuros', legenda: 'Valor líquido estimado a liquidar por mês, a partir de hoje, pelos prazos demonstrativos.', unidade: 'reais', formato: 'moeda', pontos: futuros.map((m) => ({ rotulo: rotuloMes(m.chave), valor: m.valor, para: busca(ROTA_RECEBER, { de: m.de, ate: m.ate }) })) },
    {
      chave: 'devolucoes',
      titulo: 'Reembolsos, estornos e contestações',
      legenda: 'Valores no período, cada um com registro próprio.',
      unidade: 'reais',
      formato: 'moeda',
      categorico: true,
      pontos: [
        { rotulo: 'Reembolsos', valor: soma(reembolsos), para: linkT({ tipo: 'reembolso' }) },
        { rotulo: 'Estornos', valor: soma(estornos), para: linkT({ tipo: 'estorno' }) },
        { rotulo: 'Contestações', valor: soma(contestacoes), para: linkT({ tipo: 'chargeback' }) },
      ],
    },
  ];

  const alertas: CentralFinanceira['alertas'] = [];
  const planosIncompativeis = ctx.planos.filter((pl) => pl.ativo && !avaliarCupom({ tipo: 'valor', valor: 0 }, pl).compativel);
  for (const pl of planosIncompativeis) alertas.push({ texto: `O plano ${pl.nome} tem valor abaixo do repasse previsto na regra financeira. Novas contratações dele ficam impedidas até a correção.`, para: `/admin/planos/${pl.id}` });
  const emAnalise = ctx.vendas.filter((x) => x.reembolsoPendente).length;
  if (emAnalise) alertas.push({ texto: `${formatarNumero(emAnalise)} ${emAnalise === 1 ? 'pedido de reembolso aguarda' : 'pedidos de reembolso aguardam'} decisão.`, para: '/admin/financeiro/reembolsos?situacao=em_analise' });
  const comAcessoEmRisco = ctx.vendas.filter((x) => (x.estado === 'em_contestacao' || x.estado === 'contestado' || x.estado === 'estornado') && x.cobrancas.every((c) => c.situacao !== 'confirmado') && ctx.pessoas.get(x.assinanteId)?.assinatura?.situacao === 'ativa').length;
  if (comAcessoEmRisco) alertas.push({ texto: `${formatarNumero(comAcessoEmRisco)} ${comAcessoEmRisco === 1 ? 'assinatura ativa tem' : 'assinaturas ativas têm'} pagamento contestado ou estornado. O efeito no acesso depende de regra ainda não aprovada.`, para: '/admin/financeiro/ocorrencias' });
  return { indicadores, graficos, alertas, parametrosVersao: PARAMETROS_DEMONSTRATIVOS.versao };
}

/* ---------- Vendas (seções 5 e 6) ---------- */

export async function listarVendas(op: Operador | null, f: FiltroVendas, agora: Date = new Date()): Promise<LinhaVenda[]> {
  exigir(op, 'vendas', 'visualizar');
  const ctx = await carregar(agora);
  return filtrarVendas(linhasVenda(ctx), f);
}

export interface FichaVenda {
  venda: LinhaVenda;
  plano: Plano | null;
  situacaoAssinatura: string | null;
  transacoes: LinhaTransacao[];
  historico: HistoricoFinanceiro[];
  eventosAssinatura: Array<{ em: string; texto: string }>;
  conciliacao: Conciliacao;
  elegivelReembolsoCentavos: Centavos;
  podeCancelarCobranca: Pagamento | null;
}

const TEXTO_EVENTO: Record<string, string> = {
  contratacao: 'Contratação registrada na assinatura',
  renovacao: 'Renovação registrada na assinatura',
  reativacao: 'Reativação registrada na assinatura',
  alteracao_programada: 'Troca de plano programada',
  alteracao_aplicada: 'Troca de plano aplicada',
};

export async function obterVenda(op: Operador | null, id: Id, agora: Date = new Date()): Promise<FichaVenda | null> {
  exigir(op, 'vendas', 'visualizar');
  const ctx = await carregar(agora);
  const venda = linhasVenda(ctx).find((v) => v.id === id);
  if (!venda) return null;
  const ids = new Set([venda.id, ...venda.cobrancas.map((c) => c.id), ...venda.ocorrencias.map((o) => o.id), ...venda.ajustes.map((a) => a.id)]);
  const analises = await repositorios.financeiro.listarAnalises();
  const r = ctx.pessoas.get(venda.assinanteId);
  return {
    venda,
    plano: ctx.planos.find((p) => p.id === venda.condicoes.planoId) ?? null,
    situacaoAssinatura: r?.assinatura ? r.assinatura.situacao : null,
    transacoes: linhasTransacao(ctx).filter((t) => t.vendaId === id).sort((a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id)),
    historico: ctx.historico.filter((h) => ids.has(h.alvoId)),
    eventosAssinatura: ctx.base.eventos.filter((e) => e.pagamentoId && ids.has(e.pagamentoId)).map((e) => ({ em: e.em, texto: TEXTO_EVENTO[e.tipo] ?? 'Evento da assinatura' })),
    conciliacao: conciliar(venda, analises.find((a) => a.vendaId === id) ?? null, formatarMoeda),
    elegivelReembolsoCentavos: venda.pagamento ? valorElegivelReembolso(venda.pagamento, ctx.ocorrencias) : 0,
    podeCancelarCobranca: venda.cobrancas.find(cobrancaEmAberto) ?? null,
  };
}

/* ---------- Transações (seção 7) ---------- */

export async function listarTransacoes(op: Operador | null, f: FiltroTransacoes, agora: Date = new Date()): Promise<LinhaTransacao[]> {
  exigir(op, 'transacoes', 'visualizar');
  const ctx = await carregar(agora);
  return filtrarTransacoes(linhasTransacao(ctx), f);
}

/* ---------- Cobranças PIX e cartão (seções 9 e 10) ---------- */

export interface ResumoCobrancas {
  metodo: MetodoPagamento;
  numeros: Array<{ chave: string; titulo: string; valor: number; formato: 'moeda' | 'numero'; para: string }>;
  cobrancas: Array<Pagamento & { nome: string; numero: string; vendaId: Id; parcelamento: string }>;
}

export async function obterCobrancas(op: Operador | null, metodo: MetodoPagamento, periodo: { de: DataCivil; ate: DataCivil }, agora: Date = new Date()): Promise<ResumoCobrancas> {
  exigir(op, 'transacoes', 'visualizar');
  const ctx = await carregar(agora);
  const { de, ate } = periodo;
  const transacoes = linhasTransacao(ctx);
  const t = (f: Omit<FiltroTransacoes, 'de' | 'ate'>) => filtrarTransacoes(transacoes, { de, ate, metodo, ...f });
  const linkT = (f: Partial<FiltroTransacoes>) => busca(ROTA_TRANSACOES, { de, ate, metodo, ...f });
  const doMetodo = ctx.vendas.flatMap((v) => v.cobrancas.map((c) => ({ ...c, ...pessoaDe(ctx, c.assinanteId), vendaId: v.id, parcelamento: c.parcelas > 1 ? `${c.parcelas} parcelas` : 'À vista' }))).filter((c) => c.metodo === metodo && noPeriodo(c.criadoEm, periodo));
  const cobrancas = t({ tipo: 'cobranca' });
  const numeros: ResumoCobrancas['numeros'] =
    metodo === 'pix'
      ? [
          { chave: 'criadas', titulo: 'Cobranças criadas', valor: cobrancas.length, formato: 'numero', para: linkT({ tipo: 'cobranca' }) },
          { chave: 'pendentes', titulo: 'Pendentes', valor: t({ tipo: 'cobranca', situacao: 'pendente' }).length, formato: 'numero', para: linkT({ tipo: 'cobranca', situacao: 'pendente' }) },
          { chave: 'confirmadas', titulo: 'Confirmadas', valor: t({ tipo: 'pagamento' }).length, formato: 'numero', para: linkT({ tipo: 'pagamento' }) },
          { chave: 'expiradas', titulo: 'Expiradas', valor: t({ tipo: 'cobranca', situacao: 'expirado' }).length, formato: 'numero', para: linkT({ tipo: 'cobranca', situacao: 'expirado' }) },
          { chave: 'canceladas', titulo: 'Canceladas', valor: t({ tipo: 'cobranca', situacao: 'cancelado' }).length, formato: 'numero', para: linkT({ tipo: 'cobranca', situacao: 'cancelado' }) },
          { chave: 'reembolsos', titulo: 'Reembolsos relacionados', valor: t({ tipo: 'reembolso' }).length, formato: 'numero', para: linkT({ tipo: 'reembolso' }) },
        ]
      : [
          { chave: 'aprovadas', titulo: 'Aprovadas', valor: t({ tipo: 'pagamento' }).length, formato: 'numero', para: linkT({ tipo: 'pagamento' }) },
          { chave: 'recusadas', titulo: 'Recusadas', valor: t({ tipo: 'cobranca', situacao: 'recusado' }).length, formato: 'numero', para: linkT({ tipo: 'cobranca', situacao: 'recusado' }) },
          { chave: 'parcelas', titulo: 'Parcelas registradas', valor: t({ tipo: 'parcela' }).length, formato: 'numero', para: linkT({ tipo: 'parcela' }) },
          { chave: 'liquidadas', titulo: 'Liquidações', valor: somar(t({ tipo: 'liquidacao' }).map((x) => x.valorCentavos)), formato: 'moeda', para: linkT({ tipo: 'liquidacao' }) },
          { chave: 'estornos', titulo: 'Estornos', valor: t({ tipo: 'estorno' }).length, formato: 'numero', para: linkT({ tipo: 'estorno' }) },
          { chave: 'contestacoes', titulo: 'Contestações', valor: t({ tipo: 'chargeback' }).length, formato: 'numero', para: linkT({ tipo: 'chargeback' }) },
        ];
  return { metodo, numeros, cobrancas: doMetodo.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)) };
}

const MINIMO_JUSTIFICATIVA = 10;

/** Erro de preenchimento com o campo a corrigir. */
const falha = (texto: string, campo: string) => new ErroEditorial(texto, [{ campo, texto }]);

function exigirJustificativa(texto: string, campo = 'justificativa') {
  if (texto.trim().length < MINIMO_JUSTIFICATIVA) throw falha(`Escreva a ${campo} com pelo menos ${MINIMO_JUSTIFICATIVA} caracteres.`, campo);
}

/** Cancela uma cobrança ainda em aberto. Confirmada não se cancela: vira pedido de reembolso. */
export async function cancelarCobranca(op: Operador | null, pagamentoId: Id, justificativa: string): Promise<Pagamento> {
  exigir(op, 'transacoes', 'gerenciar');
  exigirJustificativa(justificativa);
  const atual = (await carregarBaseAdministrativa()).pagamentos.find((p) => p.id === pagamentoId);
  if (!atual) throw new ErroAcesso('dados_invalidos');
  if (!cobrancaEmAberto(atual)) throw falha('Só cobranças ainda em aberto podem ser canceladas. Pagamento confirmado segue pelo pedido de reembolso.', 'situacao');
  const salvo = await repositorios.financeiro.atualizarCobranca(pagamentoId, { situacao: 'cancelado' });
  await repositorios.financeiro.registrarHistorico({ por: op.autor.nome, acao: 'cobranca_cancelada', alvoId: pagamentoId, de: atual.situacao, para: 'cancelado', detalhe: justificativa.trim() });
  await registrarOperacao(op, 'transacoes', 'gerenciar', { tipo: 'cobranca', id: pagamentoId, rotulo: `Cobrança ${atual.codigo}` }, `Cancelada: ${justificativa.trim()}`);
  return salvo;
}

/* ---------- Recorrência (seção 11) ---------- */

export type SituacaoRecorrencia = 'ativa' | 'desligada' | 'falhou' | 'encerrada';
export const ROTULO_RECORRENCIA: Record<SituacaoRecorrencia, string> = { ativa: 'Ativa', desligada: 'Desligada pela pessoa', falhou: 'Última cobrança falhou', encerrada: 'Encerrada' };

export interface LinhaRecorrencia {
  assinanteId: Id;
  nome: string;
  numero: string;
  plano: string;
  periodicidade: string;
  valorCentavos: Centavos;
  proximaCobranca: string | null;
  ultimaCobranca: Pagamento | null;
  situacao: SituacaoRecorrencia;
  situacaoAssinatura: string;
  historico: Array<{ em: string; texto: string }>;
}

export async function obterRecorrencia(op: Operador | null, agora: Date = new Date()): Promise<{ linhas: LinhaRecorrencia[]; previstoCentavos: Centavos }> {
  exigir(op, 'recebimentos', 'visualizar');
  const ctx = await carregar(agora);
  const linhas: LinhaRecorrencia[] = [];
  for (const r of ctx.base.registros) {
    const a = r.assinatura;
    if (!a?.condicoes || a.condicoes.cobranca !== 'recorrente' || a.situacao === 'pendente') continue;
    const cobrancas = ctx.base.pagamentos.filter((p) => p.assinanteId === r.assinante.id).sort((x, y) => y.criadoEm.localeCompare(x.criadoEm));
    const ultima = cobrancas[0] ?? null;
    const situacao: SituacaoRecorrencia = a.situacao === 'cancelada' || a.situacao === 'expirada' ? 'encerrada' : ultima?.situacao === 'recusado' ? 'falhou' : a.recorrente ? 'ativa' : 'desligada';
    const eventos = ctx.base.eventos.filter((e) => e.assinanteId === r.assinante.id && (e.tipo === 'renovacao_automatica_ligada' || e.tipo === 'renovacao_automatica_desligada' || e.tipo === 'renovacao' || e.tipo === 'cancelamento')).sort((x, y) => y.em.localeCompare(x.em));
    linhas.push({
      assinanteId: r.assinante.id,
      nome: r.assinante.nome,
      numero: r.assinante.numeroPublico,
      plano: a.condicoes.planoNome,
      periodicidade: a.condicoes.meses === 1 ? 'Mensal' : `A cada ${a.condicoes.meses} meses`,
      valorCentavos: a.condicoes.valorCentavos,
      proximaCobranca: situacao === 'ativa' ? a.vencimento : null,
      ultimaCobranca: ultima,
      situacao,
      situacaoAssinatura: a.situacao,
      historico: eventos.map((e) => ({ em: e.em, texto: { renovacao_automatica_ligada: 'Renovação automática ligada', renovacao_automatica_desligada: 'Renovação automática desligada', renovacao: 'Renovação confirmada', cancelamento: 'Assinatura cancelada' }[e.tipo as 'renovacao'] ?? 'Evento' })),
    });
  }
  linhas.sort((a, b) => (a.proximaCobranca ?? '9').localeCompare(b.proximaCobranca ?? '9') || a.nome.localeCompare(b.nome));
  return { linhas, previstoCentavos: somar(linhas.filter((l) => l.situacao === 'ativa').map((l) => l.valorCentavos)) };
}

/* ---------- Contas a receber (seção 12) ---------- */

export interface LinhaReceber extends ParcelaComSituacao {
  vendaId: Id;
  nome: string;
  assinanteId: Id;
  /** Número público do assinante (numero é o da parcela). */
  numeroAssinante: string;
  metodo: MetodoPagamento;
}

const pessoaDaParcela = (ctx: Contexto, id: Id) => {
  const { nome, numero } = pessoaDe(ctx, id);
  return { assinanteId: id, nome, numeroAssinante: numero };
};

export async function obterContasAReceber(op: Operador | null, f: { de?: DataCivil | null; ate?: DataCivil | null }, agora: Date = new Date()) {
  exigir(op, 'recebimentos', 'visualizar');
  const ctx = await carregar(agora);
  const { previstoCentavos } = await obterRecorrencia(op, agora);
  const resumo = contasAReceber(ctx.vendas, previstoCentavos);
  const venda = new Map(ctx.vendas.flatMap((v) => v.cobrancas.map((c) => [c.id, v] as const)));
  const parcelas: LinhaReceber[] = resumo.parcelasAReceber
    .filter((p) => (!f.de || p.liquidacaoPrevista >= f.de) && (!f.ate || p.liquidacaoPrevista <= f.ate))
    .map((p) => {
      const v = venda.get(p.pagamentoId) as VendaFinanceira;
      return { ...p, vendaId: v.id, metodo: v.metodo, ...pessoaDaParcela(ctx, v.assinanteId) };
    });
  return { resumo, parcelas, parametros: PARAMETROS_DEMONSTRATIVOS };
}

/* ---------- Reembolsos (seção 14) ---------- */

export interface LinhaReembolso {
  pagamento: Pagamento;
  vendaId: Id;
  nome: string;
  numero: string;
  elegivelCentavos: Centavos;
  historico: HistoricoFinanceiro[];
}

export async function listarReembolsos(op: Operador | null, situacao: 'em_analise' | 'aprovado' | 'recusado' | null, agora: Date = new Date()): Promise<LinhaReembolso[]> {
  exigir(op, 'reembolsos', 'visualizar');
  const ctx = await carregar(agora);
  return ctx.vendas
    .flatMap((v) => v.cobrancas.filter((c) => c.reembolso && (!situacao || c.reembolso.situacao === situacao)).map((c) => ({ pagamento: c, vendaId: v.id, ...pessoaDe(ctx, c.assinanteId), elegivelCentavos: valorElegivelReembolso(c, ctx.ocorrencias), historico: ctx.historico.filter((h) => h.alvoId === c.id) })))
    .sort((a, b) => (b.pagamento.reembolso?.solicitadaEm ?? '').localeCompare(a.pagamento.reembolso?.solicitadaEm ?? ''));
}

/** Pagamentos confirmados que ainda podem ter pedido de reembolso, para a equipe registrar. */
export async function pagamentosParaReembolso(op: Operador | null, agora: Date = new Date()) {
  exigir(op, 'reembolsos', 'criar');
  const ctx = await carregar(agora);
  return ctx.base.pagamentos
    .filter((p) => p.situacao === 'confirmado' && !p.reembolso && valorElegivelReembolso(p, ctx.ocorrencias) > 0)
    .map((p) => ({ id: p.id, pagamento: p, elegivelCentavos: valorElegivelReembolso(p, ctx.ocorrencias), rotulo: `${pessoaDe(ctx, p.assinanteId).nome}, ${p.codigo}, ${formatarMoeda(p.valorCentavos)} em ${formatarData(p.confirmadoEm ?? p.criadoEm)}` }))
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo));
}

/** Pedido registrado pela equipe (demonstrativo). Não decide nem devolve nada. */
export async function solicitarReembolsoEquipe(op: Operador | null, pagamentoId: Id, valorCentavos: Centavos, motivo: string, agora: Date = new Date()): Promise<Pagamento> {
  exigir(op, 'reembolsos', 'criar');
  exigirJustificativa(motivo, 'motivo');
  const ctx = await carregar(agora);
  const p = ctx.base.pagamentos.find((x) => x.id === pagamentoId);
  if (!p || p.reembolso) throw falha('Este pagamento já tem pedido de reembolso ou não existe.', 'pagamento');
  const elegivel = valorElegivelReembolso(p, ctx.ocorrencias);
  if (!Number.isInteger(valorCentavos) || valorCentavos <= 0 || valorCentavos > elegivel) throw falha(`Informe um valor entre R$ 0,01 e ${formatarMoeda(elegivel)}.`, 'valor');
  const salvo = await repositorios.financeiro.atualizarCobranca(pagamentoId, { reembolso: { solicitadaEm: agora.toISOString(), motivo: motivo.trim(), situacao: 'em_analise', origem: 'equipe', valorSolicitadoCentavos: valorCentavos } });
  await repositorios.financeiro.registrarHistorico({ por: op.autor.nome, acao: 'reembolso_solicitado', alvoId: pagamentoId, de: null, para: 'em_analise', detalhe: `Pedido da equipe: ${formatarMoeda(valorCentavos)}. ${motivo.trim()}` });
  await registrarOperacao(op, 'reembolsos', 'criar', { tipo: 'reembolso', id: pagamentoId, rotulo: `Reembolso da cobrança ${p.codigo}` }, `Pedido de ${formatarMoeda(valorCentavos)}`);
  return salvo;
}

/**
 * Aprova (integral ou parcial, até o elegível) ou recusa, com justificativa. Nada é devolvido; o
 * efeito sobre o acesso e quem arca com o valor seguem pendentes de regra (PD-124, PD-054).
 */
export async function decidirReembolso(op: Operador | null, pagamentoId: Id, d: { aprovar: boolean; valorCentavos: Centavos | null; justificativa: string }, agora: Date = new Date()): Promise<Pagamento> {
  exigir(op, 'reembolsos', 'aprovar');
  exigirJustificativa(d.justificativa);
  const ctx = await carregar(agora);
  const p = ctx.base.pagamentos.find((x) => x.id === pagamentoId);
  if (!p?.reembolso || p.reembolso.situacao !== 'em_analise') throw falha('Este pedido já foi decidido ou não existe.', 'situacao');
  const elegivel = valorElegivelReembolso(p, ctx.ocorrencias);
  const valor = d.aprovar ? (d.valorCentavos ?? p.reembolso.valorSolicitadoCentavos ?? elegivel) : null;
  if (d.aprovar && (valor === null || !Number.isInteger(valor) || valor <= 0 || valor > elegivel)) throw falha(`Aprove um valor entre R$ 0,01 e ${formatarMoeda(elegivel)}.`, 'valor');
  const integral = valor !== null && valor >= p.valorCentavos;
  const reembolso = { ...p.reembolso, situacao: d.aprovar ? ('aprovado' as const) : ('recusado' as const), valorAprovadoCentavos: valor, decididoEm: agora.toISOString(), decididoPor: op.autor.nome, justificativa: d.justificativa.trim() };
  const salvo = await repositorios.financeiro.atualizarCobranca(pagamentoId, { reembolso, ...(integral ? { situacao: 'reembolsado' as const } : {}) });
  const detalhe = d.aprovar ? `${integral ? 'Integral' : 'Parcial'}: ${formatarMoeda(valor ?? 0)} de ${formatarMoeda(p.valorCentavos)}. ${d.justificativa.trim()} Estorno enviado ao provedor de pagamento.` : `Recusado. ${d.justificativa.trim()}`;
  await repositorios.financeiro.registrarHistorico({ por: op.autor.nome, acao: d.aprovar ? 'reembolso_aprovado' : 'reembolso_recusado', alvoId: pagamentoId, de: 'em_analise', para: d.aprovar ? 'aprovado' : 'recusado', detalhe });
  await registrarOperacao(op, 'reembolsos', 'aprovar', { tipo: 'reembolso', id: pagamentoId, rotulo: `Reembolso da cobrança ${p.codigo}` }, detalhe);
  return salvo;
}

/* ---------- Estornos e contestações (seção 15) ---------- */

export async function listarOcorrenciasFinanceiras(op: Operador | null, agora: Date = new Date()) {
  exigir(op, 'transacoes', 'visualizar');
  const ctx = await carregar(agora);
  const venda = new Map(ctx.vendas.flatMap((v) => v.cobrancas.map((c) => [c.id, v] as const)));
  return ctx.ocorrencias
    .map((o) => {
      const v = venda.get(o.pagamentoId);
      const r = ctx.pessoas.get(o.assinanteId);
      return { ocorrencia: o, vendaId: v?.id ?? null, codigo: v?.cobrancas.find((c) => c.id === o.pagamentoId)?.codigo ?? '', ...pessoaDe(ctx, o.assinanteId), situacaoAssinatura: r?.assinatura?.situacao ?? null, historico: ctx.historico.filter((h) => h.alvoId === o.pagamentoId && h.acao === 'ocorrencia_registrada') };
    })
    .sort((a, b) => b.ocorrencia.ocorridaEm.localeCompare(a.ocorrencia.ocorridaEm));
}

/* ---------- Tarifas (seção 16) ---------- */

export async function obterTarifas(op: Operador | null, periodo: { de: DataCivil; ate: DataCivil }, agora: Date = new Date()) {
  exigir(op, 'tarifas', 'visualizar');
  const ctx = await carregar(agora);
  const linhas = ctx.vendas
    .flatMap((v) => v.parcelasFinanceiras.filter((p) => p.situacao !== 'cancelada').map((p) => ({ ...p, vendaId: v.id, metodo: v.metodo, ...pessoaDaParcela(ctx, v.assinanteId), registrada: p.externo?.liquidadoEm ? p.externo.tarifaCentavos : null })))
    .filter((l) => noPeriodo(`${l.liquidacaoPrevista}T15:00:00.000Z`, periodo))
    .sort((a, b) => b.liquidacaoPrevista.localeCompare(a.liquidacaoPrevista) || a.vendaId.localeCompare(b.vendaId) || a.numero - b.numero);
  return {
    parametros: PARAMETROS_DEMONSTRATIVOS,
    linhas,
    estimadaCentavos: somar(linhas.map((l) => l.tarifaEstimadaCentavos)),
    registradaCentavos: somar(linhas.map((l) => l.registrada ?? 0)),
    divergentes: linhas.filter((l) => l.registrada !== null && l.registrada !== l.tarifaEstimadaCentavos).length,
  };
}

/* ---------- Conciliação (seção 13) ---------- */

export interface LinhaConciliacao extends Conciliacao {
  venda: LinhaVenda;
}

export async function obterConciliacao(op: Operador | null, situacao: SituacaoConciliacao | null, agora: Date = new Date()) {
  exigir(op, 'conciliacao', 'visualizar');
  const ctx = await carregar(agora);
  const analises = await repositorios.financeiro.listarAnalises();
  const todas: LinhaConciliacao[] = linhasVenda(ctx)
    .filter(vendaConfirmada)
    .map((v) => ({ ...conciliar(v, analises.find((a) => a.vendaId === v.id) ?? null, formatarMoeda), venda: v }));
  const contagem = Object.fromEntries((Object.keys(ROTULO_CONCILIACAO) as SituacaoConciliacao[]).map((s) => [s, todas.filter((l) => l.situacao === s).length])) as Record<SituacaoConciliacao, number>;
  const ordem: SituacaoConciliacao[] = ['ausente', 'divergencia', 'em_analise', 'pendente', 'conciliado'];
  const linhas = todas.filter((l) => !situacao || l.situacao === situacao).sort((a, b) => ordem.indexOf(a.situacao) - ordem.indexOf(b.situacao) || b.venda.criadaEm.localeCompare(a.venda.criadaEm));
  return { linhas, contagem };
}

/** Marca para análise. A diferença continua visível e nenhum valor muda. */
export async function marcarConciliacaoEmAnalise(op: Operador | null, vendaId: Id, observacao: string, agora: Date = new Date()) {
  exigir(op, 'conciliacao', 'gerenciar');
  exigirJustificativa(observacao, 'observação');
  await repositorios.financeiro.salvarAnalise({ vendaId, situacao: 'em_analise', observacao: observacao.trim(), em: agora.toISOString(), por: op.autor.nome });
  await repositorios.financeiro.registrarHistorico({ por: op.autor.nome, acao: 'conciliacao_em_analise', alvoId: vendaId, de: null, para: 'em_analise', detalhe: observacao.trim() });
  await registrarOperacao(op, 'conciliacao', 'gerenciar', { tipo: 'venda', id: vendaId, rotulo: 'Conciliação da venda' }, `Em análise: ${observacao.trim()}`);
}

/** Ajuste financeiro: evento próprio, com motivo; o registro original nunca é editado (seção 19). */
export async function registrarAjuste(op: Operador | null, pedido: { vendaId: Id; valorCentavos: Centavos; sentido: 'credito' | 'debito'; motivo: string }, agora: Date = new Date()): Promise<AjusteFinanceiro> {
  exigir(op, 'ajustes_financeiros', 'criar');
  exigirJustificativa(pedido.motivo, 'motivo');
  if (!Number.isInteger(pedido.valorCentavos) || pedido.valorCentavos <= 0 || pedido.valorCentavos > 100_000_00) throw falha('Informe um valor positivo em reais.', 'valor');
  const ctx = await carregar(agora);
  const venda = ctx.vendas.find((v) => v.id === pedido.vendaId);
  if (!venda) throw new ErroAcesso('dados_invalidos');
  const ajuste: AjusteFinanceiro = { id: crypto.randomUUID(), vendaId: venda.id, pagamentoId: venda.pagamento?.id ?? null, valorCentavos: pedido.sentido === 'credito' ? pedido.valorCentavos : -pedido.valorCentavos, motivo: pedido.motivo.trim(), registradoEm: agora.toISOString(), registradoPor: op.autor.nome };
  await repositorios.financeiro.registrarAjuste(ajuste);
  const detalhe = `${pedido.sentido === 'credito' ? 'Crédito' : 'Débito'} de ${formatarMoeda(pedido.valorCentavos)}. ${ajuste.motivo}`;
  await repositorios.financeiro.registrarHistorico({ por: op.autor.nome, acao: 'ajuste_registrado', alvoId: venda.id, de: null, para: null, detalhe });
  await registrarOperacao(op, 'ajustes_financeiros', 'criar', { tipo: 'ajuste', id: ajuste.id, rotulo: 'Ajuste financeiro' }, detalhe);
  return ajuste;
}

/* ---------- Cupons (seção 17) ---------- */

export async function listarCupons(op: Operador | null) {
  exigir(op, 'cupons', 'visualizar');
  const [cupons, base] = await Promise.all([repositorios.financeiro.listarCupons(), carregarBaseAdministrativa()]);
  const planos = base.planos.filter((p) => !p.arquivadoEm);
  return {
    planos,
    cupons: cupons
      .sort((a, b) => a.codigo.localeCompare(b.codigo))
      .map((c) => ({ cupom: c, avaliacoes: c.planosElegiveis.map((id) => planos.find((p) => p.id === id)).filter((p): p is Plano => Boolean(p)).map((p) => avaliarCupom(c, p)), usos: base.pagamentos.filter((p) => p.condicoes?.cupomCodigo === c.codigo).length })),
  };
}

export const cupomEmBranco = (hoje: DataCivil): Cupom => ({ id: `cupom-${crypto.randomUUID()}`, codigo: '', descricao: '', tipo: 'percentual', valor: 1000, vigenciaInicio: hoje, vigenciaFim: somarDias(hoje, 30), planosElegiveis: [], limiteUsos: null, limitePorPessoa: 1, status: 'rascunho', versao: 0, atualizadoEm: '', atualizadoPor: '' });

/** Simulação pura para a tela: preço, desconto, final e divisão por plano. */
export const simularCupom = (c: Pick<Cupom, 'tipo' | 'valor'>, planos: Plano[]): AvaliacaoCupom[] => planos.map((p) => avaliarCupom(c, p));

export async function salvarCupom(op: Operador | null, c: Cupom, agora: Date = new Date()): Promise<Cupom> {
  const existentes = await repositorios.financeiro.listarCupons();
  const anterior = existentes.find((x) => x.id === c.id);
  exigir(op, 'cupons', anterior ? 'editar' : 'criar');
  if (anterior && (anterior.status === 'ativo' || anterior.status === 'encerrado')) throw falha(anterior.status === 'ativo' ? 'Pause o cupom antes de editar.' : 'Cupom encerrado não é editado.', 'status');
  const base = await carregarBaseAdministrativa();
  const limpo: Cupom = { ...c, codigo: c.codigo.trim().toUpperCase(), descricao: c.descricao.trim(), status: anterior?.status ?? 'rascunho', versao: (anterior?.versao ?? 0) + 1, atualizadoEm: agora.toISOString(), atualizadoPor: op.autor.nome };
  const erros = validarCupom(limpo, base.planos, existentes, false);
  if (erros.length) throw new ErroEditorial(erros.map((e) => e.texto).join(' '), erros);
  await repositorios.financeiro.salvarCupom(limpo);
  await repositorios.financeiro.registrarHistorico({ por: op.autor.nome, acao: 'cupom_salvo', alvoId: limpo.id, de: null, para: limpo.status, detalhe: `${limpo.codigo}, versão ${limpo.versao}` });
  await registrarOperacao(op, 'cupons', anterior ? 'editar' : 'criar', { tipo: 'cupom', id: limpo.id, rotulo: limpo.codigo }, `Versão ${limpo.versao}`);
  return limpo;
}

const TRANSICOES_CUPOM: Record<StatusCupom, StatusCupom[]> = { rascunho: ['ativo', 'encerrado'], ativo: ['pausado', 'encerrado'], pausado: ['ativo', 'encerrado'], encerrado: [] };

/** Ativar exige compatibilidade com a regra financeira em todos os planos (seção 17). */
export async function alterarStatusCupom(op: Operador | null, id: Id, para: StatusCupom, agora: Date = new Date()): Promise<Cupom> {
  exigir(op, 'cupons', 'gerenciar');
  const existentes = await repositorios.financeiro.listarCupons();
  const c = existentes.find((x) => x.id === id);
  if (!c) throw new ErroAcesso('dados_invalidos');
  if (!TRANSICOES_CUPOM[c.status].includes(para)) throw falha(`Um cupom ${ROTULO_STATUS_CUPOM[c.status].toLowerCase()} não passa a ${ROTULO_STATUS_CUPOM[para].toLowerCase()}.`, 'status');
  if (para === 'ativo') {
    const erros = validarCupom(c, (await carregarBaseAdministrativa()).planos, existentes, true);
    if (erros.length) throw new ErroEditorial(erros.map((e) => e.texto).join(' '), erros);
  }
  const novo: Cupom = { ...c, status: para, atualizadoEm: agora.toISOString(), atualizadoPor: op.autor.nome };
  await repositorios.financeiro.salvarCupom(novo);
  await repositorios.financeiro.registrarHistorico({ por: op.autor.nome, acao: 'cupom_status', alvoId: id, de: c.status, para, detalhe: c.codigo });
  await registrarOperacao(op, 'cupons', 'gerenciar', { tipo: 'cupom', id, rotulo: c.codigo }, `${ROTULO_STATUS_CUPOM[c.status]} para ${ROTULO_STATUS_CUPOM[para]}`);
  return novo;
}

/* ---------- Consolidado do ADM Master (C18) ---------- */

export async function obterConsolidado(op: Operador | null, periodo: { de: DataCivil; ate: DataCivil }, agora: Date = new Date()) {
  exigir(op, 'split', 'visualizar');
  const ctx = await carregar(agora);
  const confirmadas = filtrarVendas(linhasVenda(ctx), { ...periodo, criterio: 'pagamento' });
  const receber = contasAReceber(ctx.vendas, 0);
  return {
    vendas: confirmadas.length,
    brutoCentavos: somar(confirmadas.map((v) => v.valorPagoCentavos)),
    floxhubCentavos: somar(confirmadas.map((v) => v.distribuicao.floxhubCentavos)),
    casa365Centavos: somar(confirmadas.map((v) => v.distribuicao.casa365Centavos)),
    tarifaEstimadaCentavos: somar(confirmadas.map((v) => v.tarifaEstimadaCentavos)),
    tarifaRegistradaCentavos: somar(confirmadas.map((v) => v.tarifaRegistradaCentavos ?? 0)),
    aReceberCentavos: receber.naoLiquidadoCentavos,
    contestacaoCentavos: receber.contestacaoCentavos,
    invalidas: confirmadas.filter((v) => !v.distribuicao.valida).length,
    historico: ctx.historico.slice(0, 30),
  };
}

/* ---------- Exportação (seção 18) ---------- */

export type ColunaVenda = 'id' | 'data' | 'numero' | 'nome' | 'plano' | 'versao' | 'operacao' | 'metodo' | 'parcelas' | 'bruto' | 'desconto' | 'final' | 'pago' | 'situacao';
export const COLUNAS_EXPORTACAO_VENDAS: Array<{ chave: ColunaVenda; titulo: string }> = [
  { chave: 'id', titulo: 'Venda' },
  { chave: 'data', titulo: 'Contratação' },
  { chave: 'numero', titulo: 'Número do assinante' },
  { chave: 'nome', titulo: 'Assinante' },
  { chave: 'plano', titulo: 'Plano' },
  { chave: 'versao', titulo: 'Versão contratada' },
  { chave: 'operacao', titulo: 'Operação' },
  { chave: 'metodo', titulo: 'Forma de pagamento' },
  { chave: 'parcelas', titulo: 'Parcelas' },
  { chave: 'bruto', titulo: 'Valor bruto' },
  { chave: 'desconto', titulo: 'Desconto' },
  { chave: 'final', titulo: 'Valor final' },
  { chave: 'pago', titulo: 'Valor pago' },
  { chave: 'situacao', titulo: 'Situação' },
];

export const ROTULO_OPERACAO: Record<OperacaoAssinatura, string> = { contratacao: 'Contratação', renovacao: 'Renovação', alteracao: 'Troca de plano', reativacao: 'Reativação' };
const reais = (c: Centavos) => (c / 100).toFixed(2).replace('.', ',');

export async function exportarVendas(op: Operador | null, f: FiltroVendas, colunas: ColunaVenda[], descricao: string, agora: Date = new Date()) {
  exigir(op, 'vendas', 'exportar');
  if (!colunas.length) throw new ErroAcesso('dados_invalidos');
  const lista = await listarVendas(op, f, agora);
  if (!lista.length) throw new ErroAcesso('dados_invalidos');
  const valores: Record<ColunaVenda, (v: LinhaVenda) => string | number> = {
    id: (v) => v.id,
    data: (v) => formatarData(v.criadaEm),
    numero: (v) => v.numero,
    nome: (v) => v.nome,
    plano: (v) => v.condicoes.planoNome,
    versao: (v) => v.condicoes.planoVersao,
    operacao: (v) => ROTULO_OPERACAO[v.operacao],
    metodo: (v) => (v.metodo === 'pix' ? 'PIX' : 'Cartão'),
    parcelas: (v) => v.parcelas,
    bruto: (v) => reais(v.valorBrutoCentavos),
    desconto: (v) => reais(v.descontoCentavos),
    final: (v) => reais(v.valorFinalCentavos),
    pago: (v) => reais(v.valorPagoCentavos),
    situacao: (v) => ROTULO_ESTADO_FINANCEIRO[v.estado],
  };
  const escolhidas: ColunaCsv<LinhaVenda>[] = COLUNAS_EXPORTACAO_VENDAS.filter((c) => colunas.includes(c.chave)).map((c) => ({ chave: c.chave, titulo: c.titulo, valor: valores[c.chave] }));
  const conteudo = gerarCsvTabela(escolhidas, lista);
  await registrarOperacao(op, 'vendas', 'exportar', { tipo: 'exportacao', id: null, rotulo: 'Vendas (CSV)' }, `${lista.length} registros; filtros: ${descricao}; colunas: ${escolhidas.map((c) => c.titulo).join(', ')}`);
  return { nome: `vendas-365-${dataCivil(agora)}.csv`, conteudo, quantidade: lista.length };
}

export type ColunaTransacao = 'id' | 'data' | 'tipo' | 'numero' | 'nome' | 'metodo' | 'parcela' | 'valor' | 'sentido' | 'situacao' | 'descricao';
export const COLUNAS_EXPORTACAO_TRANSACOES: Array<{ chave: ColunaTransacao; titulo: string }> = [
  { chave: 'id', titulo: 'Identificador interno' },
  { chave: 'data', titulo: 'Data' },
  { chave: 'tipo', titulo: 'Tipo' },
  { chave: 'numero', titulo: 'Número do assinante' },
  { chave: 'nome', titulo: 'Assinante' },
  { chave: 'metodo', titulo: 'Forma de pagamento' },
  { chave: 'parcela', titulo: 'Parcela' },
  { chave: 'valor', titulo: 'Valor' },
  { chave: 'sentido', titulo: 'Entrada ou saída' },
  { chave: 'situacao', titulo: 'Situação' },
  { chave: 'descricao', titulo: 'Descrição' },
];

export async function exportarTransacoes(op: Operador | null, f: FiltroTransacoes, colunas: ColunaTransacao[], descricao: string, agora: Date = new Date()) {
  exigir(op, 'transacoes', 'exportar');
  if (!colunas.length) throw new ErroAcesso('dados_invalidos');
  const lista = await listarTransacoes(op, f, agora);
  if (!lista.length) throw new ErroAcesso('dados_invalidos');
  const valores: Record<ColunaTransacao, (t: LinhaTransacao) => string | number> = {
    id: (t) => t.id,
    data: (t) => formatarData(t.data),
    tipo: (t) => ROTULO_TIPO_TRANSACAO[t.tipo],
    numero: (t) => t.numero,
    nome: (t) => t.nome,
    metodo: (t) => (t.metodo === 'pix' ? 'PIX' : 'Cartão'),
    parcela: (t) => (t.parcela ? `${t.parcela.numero} de ${t.parcela.de}` : ''),
    valor: (t) => reais(t.valorCentavos),
    sentido: (t) => ({ entrada: 'Entrada', saida: 'Saída', informativo: 'Informativo' })[t.sentido],
    situacao: (t) => t.situacao,
    descricao: (t) => t.descricao,
  };
  const escolhidas: ColunaCsv<LinhaTransacao>[] = COLUNAS_EXPORTACAO_TRANSACOES.filter((c) => colunas.includes(c.chave)).map((c) => ({ chave: c.chave, titulo: c.titulo, valor: valores[c.chave] }));
  const conteudo = gerarCsvTabela(escolhidas, lista);
  await registrarOperacao(op, 'transacoes', 'exportar', { tipo: 'exportacao', id: null, rotulo: 'Transações (CSV)' }, `${lista.length} registros; filtros: ${descricao}; colunas: ${escolhidas.map((c) => c.titulo).join(', ')}`);
  return { nome: `transacoes-365-${dataCivil(agora)}.csv`, conteudo, quantidade: lista.length };
}

/* ---------- Relatórios financeiros (seção 18) ---------- */

export type TipoRelatorioFinanceiro = 'fin_vendas_periodo' | 'fin_vendas_plano' | 'fin_receita_bruta' | 'fin_pagamentos' | 'fin_a_receber' | 'fin_liquidacoes' | 'fin_renovacoes' | 'fin_cancelamentos' | 'fin_reembolsos' | 'fin_estornos' | 'fin_tarifas' | 'fin_conciliacao';

export const RELATORIOS_FINANCEIROS: Record<TipoRelatorioFinanceiro, { titulo: string; descricao: string; modulo: 'vendas' | 'transacoes' | 'recebimentos' | 'reembolsos' | 'tarifas' | 'conciliacao' }> = {
  fin_vendas_periodo: { titulo: 'Vendas por período', descricao: 'Vendas iniciadas no período, com situação e valores.', modulo: 'vendas' },
  fin_vendas_plano: { titulo: 'Vendas por plano', descricao: 'Vendas confirmadas no período, somadas por plano.', modulo: 'vendas' },
  fin_receita_bruta: { titulo: 'Receita bruta', descricao: 'Pagamentos confirmados no período, por mês.', modulo: 'transacoes' },
  fin_pagamentos: { titulo: 'Pagamentos', descricao: 'Todas as cobranças do período e a situação de cada uma.', modulo: 'transacoes' },
  fin_a_receber: { titulo: 'Contas a receber', descricao: 'Parcelas confirmadas ainda não liquidadas, por data prevista.', modulo: 'recebimentos' },
  fin_liquidacoes: { titulo: 'Liquidações', descricao: 'Valores líquidos liberados pelo provedor simulado no período.', modulo: 'recebimentos' },
  fin_renovacoes: { titulo: 'Renovações (valores)', descricao: 'Renovações confirmadas no período, com valor pago.', modulo: 'vendas' },
  fin_cancelamentos: { titulo: 'Cancelamentos (valores)', descricao: 'Cancelamentos de assinatura no período e o último valor pago.', modulo: 'vendas' },
  fin_reembolsos: { titulo: 'Reembolsos', descricao: 'Pedidos de reembolso e decisões do período.', modulo: 'reembolsos' },
  fin_estornos: { titulo: 'Estornos e contestações', descricao: 'Estornos e contestações informados no período.', modulo: 'transacoes' },
  fin_tarifas: { titulo: 'Tarifas', descricao: 'Tarifas estimadas e registradas por parcela.', modulo: 'tarifas' },
  fin_conciliacao: { titulo: 'Conciliação', descricao: 'Situação da conciliação de cada venda confirmada.', modulo: 'conciliacao' },
};

export interface TabelaRelatorioFinanceiro {
  colunas: Array<{ chave: string; titulo: string; numero?: boolean }>;
  linhas: Array<{ id: string; assinanteId: string | null; celulas: Record<string, string> }>;
  indicadores: Array<{ rotulo: string; valor: string }>;
  aviso: string;
}

export async function gerarTabelaFinanceira(op: Operador | null, tipo: TipoRelatorioFinanceiro, periodo: { de: DataCivil; ate: DataCivil }, agora: Date = new Date()): Promise<TabelaRelatorioFinanceiro> {
  exigir(op, RELATORIOS_FINANCEIROS[tipo].modulo, 'visualizar');
  const ctx = await carregar(agora);
  const vendas = linhasVenda(ctx);
  const transacoes = linhasTransacao(ctx);
  const m = formatarMoeda;
  const pessoa = [
    { chave: 'numero', titulo: 'Número' },
    { chave: 'nome', titulo: 'Assinante' },
  ];
  const resultado = (colunas: TabelaRelatorioFinanceiro['colunas'], linhas: TabelaRelatorioFinanceiro['linhas'], indicadores: TabelaRelatorioFinanceiro['indicadores']) => ({ colunas, linhas, indicadores, aviso: AVISO_GERENCIAL });
  const linhaVenda = (v: LinhaVenda, extra: Record<string, string> = {}) => ({ id: v.id, assinanteId: v.assinanteId, celulas: { data: formatarData(v.criadaEm), numero: v.numero, nome: v.nome, plano: v.condicoes.planoNome, operacao: ROTULO_OPERACAO[v.operacao], metodo: v.metodo === 'pix' ? 'PIX' : v.parcelas > 1 ? `Cartão, ${v.parcelas}x` : 'Cartão', valor: m(v.valorFinalCentavos), pago: m(v.valorPagoCentavos), situacao: ROTULO_ESTADO_FINANCEIRO[v.estado], ...extra } });
  const linhaTransacao = (t: LinhaTransacao) => ({ id: t.id, assinanteId: t.assinanteId, celulas: { data: formatarData(t.data), numero: t.numero, nome: t.nome, tipo: ROTULO_TIPO_TRANSACAO[t.tipo], metodo: t.metodo === 'pix' ? 'PIX' : 'Cartão', valor: m(t.valorCentavos), situacao: t.situacao, descricao: t.descricao } });
  const colsT = [{ chave: 'data', titulo: 'Data' }, ...pessoa, { chave: 'tipo', titulo: 'Tipo' }, { chave: 'metodo', titulo: 'Forma' }, { chave: 'valor', titulo: 'Valor', numero: true }, { chave: 'situacao', titulo: 'Situação' }];
  const somaT = (l: LinhaTransacao[]) => m(somar(l.map((x) => x.valorCentavos)));
  switch (tipo) {
    case 'fin_vendas_periodo':
    case 'fin_renovacoes': {
      const lista = filtrarVendas(vendas, { ...periodo, criterio: tipo === 'fin_vendas_periodo' ? 'contratacao' : 'pagamento', operacao: tipo === 'fin_renovacoes' ? 'renovacao' : null });
      return resultado(
        [{ chave: 'data', titulo: 'Contratação' }, ...pessoa, { chave: 'plano', titulo: 'Plano' }, { chave: 'operacao', titulo: 'Operação' }, { chave: 'metodo', titulo: 'Forma' }, { chave: 'valor', titulo: 'Valor final', numero: true }, { chave: 'pago', titulo: 'Pago', numero: true }, { chave: 'situacao', titulo: 'Situação' }],
        lista.map((v) => linhaVenda(v)),
        [{ rotulo: 'Vendas', valor: formatarNumero(lista.length) }, { rotulo: 'Valor pago', valor: m(somar(lista.map((v) => v.valorPagoCentavos))) }],
      );
    }
    case 'fin_vendas_plano': {
      const lista = filtrarVendas(vendas, { ...periodo, criterio: 'pagamento' });
      const linhas = ctx.planos.map((p) => {
        const doPlano = lista.filter((v) => v.condicoes.planoId === p.id);
        return { id: p.id, assinanteId: null, celulas: { plano: p.nome, vendas: formatarNumero(doPlano.length), pago: m(somar(doPlano.map((v) => v.valorPagoCentavos))) } };
      });
      return resultado([{ chave: 'plano', titulo: 'Plano' }, { chave: 'vendas', titulo: 'Vendas', numero: true }, { chave: 'pago', titulo: 'Valor pago', numero: true }], linhas, [{ rotulo: 'Vendas confirmadas', valor: formatarNumero(lista.length) }]);
    }
    case 'fin_receita_bruta': {
      const lista = filtrarTransacoes(transacoes, { ...periodo, tipo: 'pagamento' });
      const linhas = mesesEntre(periodo.de, periodo.ate).map((mes) => {
        const doMes = lista.filter((t) => noPeriodo(t.data, mes));
        return { id: mes.chave, assinanteId: null, celulas: { mes: `${mes.chave.slice(5)}/${mes.chave.slice(0, 4)}`, pagamentos: formatarNumero(doMes.length), valor: somaT(doMes) } };
      });
      return resultado([{ chave: 'mes', titulo: 'Mês' }, { chave: 'pagamentos', titulo: 'Pagamentos', numero: true }, { chave: 'valor', titulo: 'Receita bruta', numero: true }], linhas, [{ rotulo: 'Receita bruta confirmada', valor: somaT(lista) }]);
    }
    case 'fin_pagamentos': {
      const lista = filtrarTransacoes(transacoes, { ...periodo, tipo: 'cobranca' });
      return resultado(colsT, lista.map(linhaTransacao), [{ rotulo: 'Cobranças', valor: formatarNumero(lista.length) }, { rotulo: 'Valor cobrado', valor: somaT(lista) }]);
    }
    case 'fin_liquidacoes': {
      const lista = filtrarTransacoes(transacoes, { ...periodo, tipo: 'liquidacao' });
      return resultado(colsT, lista.map(linhaTransacao), [{ rotulo: 'Liquidações', valor: formatarNumero(lista.length) }, { rotulo: 'Valor líquido', valor: somaT(lista) }]);
    }
    case 'fin_estornos': {
      const lista = filtrarTransacoes(transacoes, periodo).filter((t) => t.tipo === 'estorno' || t.tipo === 'chargeback');
      return resultado([...colsT, { chave: 'descricao', titulo: 'Motivo reportado' }], lista.map(linhaTransacao), [{ rotulo: 'Registros', valor: formatarNumero(lista.length) }, { rotulo: 'Valor', valor: somaT(lista) }]);
    }
    case 'fin_a_receber': {
      const r = contasAReceber(ctx.vendas, 0);
      const venda = new Map(ctx.vendas.flatMap((v) => v.cobrancas.map((c) => [c.id, v] as const)));
      const linhas = r.parcelasAReceber.map((p) => {
        const v = venda.get(p.pagamentoId) as VendaFinanceira;
        const pes = pessoaDe(ctx, v.assinanteId);
        return { id: `${p.pagamentoId}:${p.numero}`, assinanteId: v.assinanteId, celulas: { data: formatarDataCivil(p.liquidacaoPrevista), numero: pes.numero, nome: pes.nome, parcela: `${p.numero} de ${p.de}`, valor: m(p.liquidoEstimadoCentavos), situacao: ROTULO_LIQUIDACAO[p.situacao] } };
      });
      return resultado([{ chave: 'data', titulo: 'Liquidação prevista' }, ...pessoa, { chave: 'parcela', titulo: 'Parcela' }, { chave: 'valor', titulo: 'Líquido estimado', numero: true }, { chave: 'situacao', titulo: 'Situação' }], linhas, [{ rotulo: 'A liquidar', valor: m(r.naoLiquidadoCentavos) }, { rotulo: 'Retido por contestação', valor: m(r.contestacaoCentavos) }]);
    }
    case 'fin_cancelamentos': {
      const lista = listarCancelamentos(ctx.base, { periodo: { chave: 'personalizado', ...periodo } }, agora);
      const linhas = lista.map((l) => {
        const ultima = ctx.vendas.filter((v) => v.assinanteId === l.registro.assinante.id && v.pagamento).sort((a, b) => (b.confirmadaEm ?? '').localeCompare(a.confirmadaEm ?? ''))[0];
        return { id: l.evento.id, assinanteId: l.registro.assinante.id, celulas: { data: formatarData(l.evento.em), numero: l.registro.assinante.numeroPublico, nome: l.registro.assinante.nome, plano: l.registro.plano?.nome ?? 'Sem plano', pago: ultima ? m(ultima.valorPagoCentavos) : 'Sem pagamento', reembolso: ultima?.reembolsadoCentavos ? m(ultima.reembolsadoCentavos) : 'Nenhum' } };
      });
      return resultado([{ chave: 'data', titulo: 'Pedido' }, ...pessoa, { chave: 'plano', titulo: 'Plano' }, { chave: 'pago', titulo: 'Último valor pago', numero: true }, { chave: 'reembolso', titulo: 'Reembolsado', numero: true }], linhas, [{ rotulo: 'Cancelamentos', valor: formatarNumero(lista.length) }]);
    }
    case 'fin_reembolsos': {
      const lista = ctx.vendas.flatMap((v) => v.cobrancas.filter((c) => c.reembolso && (noPeriodo(c.reembolso.solicitadaEm, periodo) || noPeriodo(c.reembolso.decididoEm, periodo))).map((c) => ({ c, v })));
      const linhas = lista.map(({ c }) => {
        const pes = pessoaDe(ctx, c.assinanteId);
        const r = c.reembolso;
        return { id: c.id, assinanteId: c.assinanteId, celulas: { data: formatarData(r?.solicitadaEm ?? c.criadoEm), numero: pes.numero, nome: pes.nome, original: m(c.valorCentavos), aprovado: r?.valorAprovadoCentavos ? m(r.valorAprovadoCentavos) : '', situacao: r?.situacao === 'aprovado' ? 'Aprovado' : r?.situacao === 'recusado' ? 'Recusado' : 'Em análise' } };
      });
      return resultado([{ chave: 'data', titulo: 'Pedido' }, ...pessoa, { chave: 'original', titulo: 'Valor original', numero: true }, { chave: 'aprovado', titulo: 'Aprovado', numero: true }, { chave: 'situacao', titulo: 'Situação' }], linhas, [{ rotulo: 'Pedidos', valor: formatarNumero(lista.length) }]);
    }
    case 'fin_tarifas': {
      const t = await obterTarifas(op, periodo, agora);
      return resultado(
        [{ chave: 'data', titulo: 'Liquidação prevista' }, ...pessoa, { chave: 'parcela', titulo: 'Parcela' }, { chave: 'estimada', titulo: 'Estimada', numero: true }, { chave: 'registrada', titulo: 'Registrada', numero: true }],
        t.linhas.map((l) => ({ id: `${l.pagamentoId}:${l.numero}`, assinanteId: null, celulas: { data: formatarDataCivil(l.liquidacaoPrevista), numero: l.numeroAssinante, nome: l.nome, parcela: `${l.numero} de ${l.de}`, estimada: m(l.tarifaEstimadaCentavos), registrada: l.registrada === null ? 'Ainda não registrada' : m(l.registrada) } })),
        [{ rotulo: 'Estimadas', valor: m(t.estimadaCentavos) }, { rotulo: 'Registradas', valor: m(t.registradaCentavos) }],
      );
    }
    case 'fin_conciliacao': {
      const { linhas, contagem } = await obterConciliacao(op, null, agora);
      return resultado(
        [{ chave: 'data', titulo: 'Contratação' }, ...pessoa, { chave: 'situacao', titulo: 'Situação' }, { chave: 'motivos', titulo: 'Diferenças e motivos' }],
        linhas.map((l) => ({ id: l.vendaId, assinanteId: l.venda.assinanteId, celulas: { data: formatarData(l.venda.criadaEm), numero: l.venda.numero, nome: l.venda.nome, situacao: ROTULO_CONCILIACAO[l.situacao], motivos: l.motivos.join(' ') } })),
        (Object.keys(contagem) as SituacaoConciliacao[]).map((s) => ({ rotulo: ROTULO_CONCILIACAO[s], valor: formatarNumero(contagem[s]) })),
      );
    }
  }
}

export { ROTULO_TARIFA, rotuloCobranca };
