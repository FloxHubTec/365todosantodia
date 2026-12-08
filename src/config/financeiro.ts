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

/** Versões conhecidas. Um pagamento sem versão usa a primeira (todos os anteriores ao PROMPT 12). */
export const PARAMETROS_POR_VERSAO: Record<string, ParametrosFinanceiros> = { [PARAMETROS_DEMONSTRATIVOS.versao]: PARAMETROS_DEMONSTRATIVOS };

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
