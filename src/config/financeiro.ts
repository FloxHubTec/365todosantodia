/**
 * Parâmetros e nomes da central financeira (PROMPT 12). Os valores de tarifa e de prazo são
 * demonstrativos, redondos de propósito e não correspondem a nenhum provedor (seções 12 e 16,
 * PD-153). Na Fase 2 vêm do contrato com o provedor escolhido, configurado pelo ADM Master.
 */
import type { EstadoFinanceiro, ParametrosFinanceiros, SituacaoLiquidacao, SituacaoOcorrencia, StatusCupom, TipoOcorrencia, TipoTarifa, TipoTransacao } from '@/types';

export const PARAMETROS_DEMONSTRATIVOS: ParametrosFinanceiros = {
  versao: 'demonstracao-1',
  tarifas: {
    processamento: { fixoCentavos: 0, percentualBp: 0, aplicada: false },
    pix: { fixoCentavos: 100, percentualBp: 0, aplicada: true },
    cartao: { fixoCentavos: 0, percentualBp: 300, aplicada: true },
    parcelamento: { fixoCentavos: 0, percentualBp: 100, aplicada: true },
    antecipacao: { fixoCentavos: 0, percentualBp: 0, aplicada: false },
    transferencia: { fixoCentavos: 0, percentualBp: 0, aplicada: false },
    outros: { fixoCentavos: 0, percentualBp: 0, aplicada: false },
  },
  liquidacaoPixDias: 1,
  liquidacaoCartaoDias: 30,
  vigenteDesde: '2026-01-01T03:00:00.000Z',
};

/**
 * Tarifas reais da conta Asaas, consultadas pelo endpoint `/v3/myAccount/fees/` em 17/12/2026.
 * Valores em reais para leitura; a tela do Master deve sincronizar de novo, porque as promoções
 * vencem em 07/03/2027. O cálculo usa `PARAMETROS_ASAAS`; este registro guarda o que o modelo
 * atual não expressa (nota fiscal, notificações, TED).
 */
export const TARIFAS_ASAAS = {
  consultadoEm: '2026-12-17',
  promocaoAte: '2027-03-07',
  pix: { fixoReais: 1.99, promocionalReais: 0.99, gratisPorMes: 100 },
  cartaoCredito: { operacaoReais: 0.49, percentualBp: { '1': 299, '2-6': 349, '7-12': 399, '13-21': 429 }, promoBp: { '1': 199, '2-6': 249, '7-12': 299, '13-21': 329 }, diasParaReceber: 32 },
  cartaoDebito: { operacaoReais: 0.35, percentualBp: 189, diasParaReceber: 1 },
  boleto: { fixoReais: 1.99, promocionalReais: 0.99, diasParaReceber: 1 },
  transferencia: { pixReais: 2, tedReais: 5, gratisPorMes: 30 },
  notaFiscal: { fixoReais: 0.49 },
  antecipacao: { cartaoAvistaPercentualMes: 1.15, cartaoParceladoPercentualMes: 1.6, boletoPixPercentualMes: 5.79 },
  notificacao: { emailSmsReais: 0.99, whatsappVozReais: 0.55 },
} as const;

/**
 * Parâmetros com as tarifas reais do Asaas. Aproximação no parcelamento: o modelo atual tem um
 * percentual único; as faixas por número de parcelas estão em TARIFAS_ASAAS.
 */
export const PARAMETROS_ASAAS: ParametrosFinanceiros = {
  versao: 'asaas-2026-12',
  tarifas: {
    processamento: { fixoCentavos: 0, percentualBp: 0, aplicada: false },
    pix: { fixoCentavos: 199, percentualBp: 0, aplicada: true },
    cartao: { fixoCentavos: 49, percentualBp: 299, aplicada: true },
    parcelamento: { fixoCentavos: 0, percentualBp: 0, aplicada: false },
    antecipacao: { fixoCentavos: 0, percentualBp: 115, aplicada: true },
    transferencia: { fixoCentavos: 200, percentualBp: 0, aplicada: true },
    outros: { fixoCentavos: 0, percentualBp: 0, aplicada: false },
  },
  liquidacaoPixDias: 1,
  liquidacaoCartaoDias: 32,
  faixasParcelamentoCartao: [
    { ateParcelas: 1, percentualBp: 299 },
    { ateParcelas: 6, percentualBp: 349 },
    { ateParcelas: 12, percentualBp: 399 },
    { ateParcelas: 21, percentualBp: 429 },
  ],
  vigenteDesde: '2026-12-17T00:00:00.000Z',
};

/** Versões conhecidas. Um pagamento sem versão usa a primeira (todos os anteriores ao PROMPT 12). */
export const PARAMETROS_POR_VERSAO: Record<string, ParametrosFinanceiros> = {
  [PARAMETROS_DEMONSTRATIVOS.versao]: PARAMETROS_DEMONSTRATIVOS,
  [PARAMETROS_ASAAS.versao]: PARAMETROS_ASAAS,
};

export const ROTULO_TARIFA: Record<TipoTarifa, string> = {
  processamento: 'Processamento',
  pix: 'PIX',
  cartao: 'Cartão',
  parcelamento: 'Parcelamento',
  antecipacao: 'Antecipação',
  transferencia: 'Transferência',
  outros: 'Outros encargos',
};

export const DESCRICAO_TARIFA: Record<TipoTarifa, string> = {
  processamento: 'Valor por cobrança processada. Não aplicada na demonstração.',
  pix: 'Valor fixo por PIX confirmado.',
  cartao: 'Percentual sobre cada parcela confirmada no cartão.',
  parcelamento: 'Percentual adicional quando a venda é parcelada.',
  antecipacao: 'Cobrada só quando há antecipação de recebíveis. Nenhuma antecipação é feita na demonstração.',
  transferencia: 'Cobrada nas transferências para a conta bancária. Chega com saques e carteiras.',
  outros: 'Outros encargos autorizados. Nenhum na demonstração.',
};

export const ROTULO_ESTADO_FINANCEIRO: Record<EstadoFinanceiro, string> = {
  criado: 'Criado',
  pendente: 'Pendente',
  em_processamento: 'Em processamento',
  confirmado: 'Confirmado',
  liquidado: 'Liquidado',
  recusado: 'Recusado',
  expirado: 'Expirado',
  cancelado: 'Cancelado',
  reembolsado_parcial: 'Reembolsado parcialmente',
  reembolsado_integral: 'Reembolsado integralmente',
  estornado: 'Estornado',
  em_contestacao: 'Em contestação',
  contestado: 'Contestado',
};

export const TOM_ESTADO_FINANCEIRO: Record<EstadoFinanceiro, 'sucesso' | 'atencao' | 'erro' | 'informacao' | 'neutro'> = {
  criado: 'neutro',
  pendente: 'informacao',
  em_processamento: 'informacao',
  confirmado: 'sucesso',
  liquidado: 'sucesso',
  recusado: 'erro',
  expirado: 'neutro',
  cancelado: 'neutro',
  reembolsado_parcial: 'atencao',
  reembolsado_integral: 'atencao',
  estornado: 'erro',
  em_contestacao: 'erro',
  contestado: 'atencao',
};

export const ROTULO_TIPO_TRANSACAO: Record<TipoTransacao, string> = {
  contratacao: 'Contratação',
  cobranca: 'Cobrança',
  pagamento: 'Pagamento',
  parcela: 'Parcela',
  liquidacao: 'Liquidação',
  tarifa: 'Tarifa',
  reembolso: 'Reembolso',
  estorno: 'Estorno',
  chargeback: 'Contestação (chargeback)',
  ajuste: 'Ajuste financeiro',
  transferencia: 'Transferência',
};

export const ROTULO_LIQUIDACAO: Record<SituacaoLiquidacao, string> = {
  prevista: 'A liquidar',
  liquidada: 'Liquidada',
  retida: 'Retida por contestação',
  cancelada: 'Não será liquidada',
};

export const ROTULO_OCORRENCIA: Record<TipoOcorrencia, string> = { estorno: 'Estorno', chargeback: 'Contestação (chargeback)' };

export const ROTULO_SITUACAO_OCORRENCIA: Record<SituacaoOcorrencia, string> = {
  registrado: 'Registrado pelo provedor',
  em_contestacao: 'Em contestação',
  contestado: 'Contestado, aguardando decisão',
  encerrado: 'Encerrado',
};

export const ROTULO_STATUS_CUPOM: Record<StatusCupom, string> = { rascunho: 'Rascunho', ativo: 'Ativo', pausado: 'Pausado', encerrado: 'Encerrado' };
export const TOM_STATUS_CUPOM: Record<StatusCupom, 'sucesso' | 'atencao' | 'neutro' | 'informacao'> = { rascunho: 'informacao', ativo: 'sucesso', pausado: 'atencao', encerrado: 'neutro' };

/** Aviso fixo dos relatórios (seção 18). */
export const AVISO_GERENCIAL = 'Relatório gerencial da demonstração. Não é documento contábil nem fiscal.';
