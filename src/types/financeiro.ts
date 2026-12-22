/**
 * Central financeira (PROMPT 12; RN-10 a RN-12 e RN-17). A venda e as cobranças são os
 * pagamentos do checkout: não há segunda base. Aqui ficam só o que o provedor informaria
 * (estornos, contestações, registro externo simulado), os ajustes da equipe, os cupons e o
 * histórico de cada alteração. Valores sempre em centavos inteiros. Nenhum dado de cartão.
 */
import type { Centavos, DataCivil, DataISO, Id } from './comum';

/** Seção 8. Situação da venda, diferente da situação do pagamento e da assinatura. */
export type EstadoFinanceiro =
  | 'criado'
  | 'pendente'
  | 'em_processamento'
  | 'confirmado'
  | 'liquidado'
  | 'recusado'
  | 'expirado'
  | 'cancelado'
  | 'reembolsado_parcial'
  | 'reembolsado_integral'
  | 'estornado'
  | 'em_contestacao'
  | 'contestado';

/** Seção 7. Cada tipo é um registro próprio, nunca o mesmo evento repetido. */
export type TipoTransacao = 'contratacao' | 'cobranca' | 'pagamento' | 'parcela' | 'liquidacao' | 'tarifa' | 'reembolso' | 'estorno' | 'chargeback' | 'ajuste' | 'transferencia';

/** Situação de cada parcela no provedor (seção 12). */
export type SituacaoLiquidacao = 'prevista' | 'liquidada' | 'retida' | 'cancelada';

export type TipoTarifa = 'processamento' | 'pix' | 'cartao' | 'parcelamento' | 'antecipacao' | 'transferencia' | 'outros';

/** Regra de uma tarifa demonstrativa: valor fixo por cobrança e percentual em pontos-base (1% = 100). */
export interface RegraTarifa {
  fixoCentavos: Centavos;
  percentualBp: number;
  /** Fora de uso na demonstração (por exemplo, antecipação não é feita). */
  aplicada: boolean;
}

/**
 * Parâmetros demonstrativos (seções 12 e 16). Não são tarifas nem prazos de nenhum provedor.
 * Cada pagamento guarda a versão usada; trocar os parâmetros nunca recalcula o passado.
 */
export interface ParametrosFinanceiros {
  versao: string;
  tarifas: Record<TipoTarifa, RegraTarifa>;
  /** Dias corridos entre a confirmação do PIX e a liquidação simulada. */
  liquidacaoPixDias: number;
  /** Dias corridos por parcela do cartão: a parcela n liquida em n × este prazo. */
  liquidacaoCartaoDias: number;
  /**
   * Faixas de percentual do cartão por número de parcelas, quando o provedor cobra por faixa.
   * Ausente: vale o percentual único de `tarifas.cartao` mais `tarifas.parcelamento`.
   */
  faixasParcelamentoCartao?: Array<{ ateParcelas: number; percentualBp: number }>;
  vigenteDesde: DataISO;
}

/** Estorno e contestação (chargeback) informados pelo provedor. Fase 1: registros de demonstração. */
export type TipoOcorrencia = 'estorno' | 'chargeback';
export type SituacaoOcorrencia = 'registrado' | 'em_contestacao' | 'contestado' | 'encerrado';

export interface OcorrenciaFinanceira {
  id: Id;
  tipo: TipoOcorrencia;
  pagamentoId: Id;
  assinanteId: Id;
  valorCentavos: Centavos;
  ocorridaEm: DataISO;
  /** Motivo como o provedor ou o banco emissor informou. */
  motivoReportado: string;
  situacao: SituacaoOcorrencia;
  /** Nomes dos documentos autorizados enviados ou a enviar. Nunca o conteúdo nem dados de cartão. */
  documentos: string[];
  /** Decisão do provedor ou do emissor. Null enquanto não houver: nada é inventado. */
  resultado: string | null;
  /** Fase 2: identificador no provedor. */
  idExterno: string | null;
}

/**
 * Seções de `/api/financeiro/dados`: cada tela pede só o que mostra.
 * Espelha `SECOES_FINANCEIRAS` em `servidor/lib/dadosFinanceiros.ts`.
 */
export type SecaoDadosFinanceiros =
  | 'conciliacao'
  | 'regras'
  | 'beneficiarios'
  | 'saques'
  | 'gateway'
  | 'historico_split'
  | 'ajustes'
  | 'analises'
  | 'cupons'
  | 'historico';

/** Registro do provedor simulado (seção 13): o que o extrato do gateway informaria por parcela. */
export interface RegistroExterno {
  id: Id;
  pagamentoId: Id;
  parcela: number;
  valorBrutoCentavos: Centavos;
  tarifaCentavos: Centavos;
  valorLiquidoCentavos: Centavos;
  liquidacaoPrevista: DataCivil;
  liquidadoEm: DataCivil | null;
}

/** Ajuste financeiro (seção 19): débito ou crédito registrado à parte, com motivo. Nunca edita o original. */
export interface AjusteFinanceiro {
  id: Id;
  vendaId: Id;
  pagamentoId: Id | null;
  /** Positivo: crédito; negativo: débito. */
  valorCentavos: Centavos;
  motivo: string;
  registradoEm: DataISO;
  registradoPor: string;
}

/** Marcação da conciliação feita pela equipe: a diferença continua visível. */
export interface AnaliseConciliacao {
  vendaId: Id;
  situacao: 'em_analise';
  observacao: string;
  em: DataISO;
  por: string;
}

/** Seção 17. Estrutura opcional; nenhum cupom é comercial definitivo na Fase 1. */
export type TipoCupom = 'percentual' | 'valor';
export type StatusCupom = 'rascunho' | 'ativo' | 'pausado' | 'encerrado';

export interface Cupom {
  id: Id;
  codigo: string;
  descricao: string;
  tipo: TipoCupom;
  /** Percentual em pontos-base (10% = 1000) ou valor em centavos. */
  valor: number;
  vigenciaInicio: DataCivil;
  vigenciaFim: DataCivil;
  /** Vazio: nenhum plano. Cupom sem plano não pode ser ativado. */
  planosElegiveis: Id[];
  limiteUsos: number | null;
  limitePorPessoa: number;
  /** Entra sozinho no PIX, sem código, e não vale no cartão. */
  automaticoPix?: boolean;
  status: StatusCupom;
  versao: number;
  atualizadoEm: DataISO;
  atualizadoPor: string;
}

/** Histórico financeiro (seção 23): somente inserção, sem edição silenciosa. */
export type AcaoHistoricoFinanceiro =
  | 'cobranca_cancelada'
  | 'reembolso_solicitado'
  | 'reembolso_aprovado'
  | 'reembolso_recusado'
  | 'ocorrencia_registrada'
  | 'documento_registrado'
  | 'ajuste_registrado'
  | 'conciliacao_em_analise'
  | 'cupom_salvo'
  | 'cupom_status';

export interface HistoricoFinanceiro {
  id: Id;
  em: DataISO;
  por: string;
  acao: AcaoHistoricoFinanceiro;
  /** Venda, pagamento, ocorrência ou cupom. */
  alvoId: Id;
  /** Situação antes e depois, quando houve mudança. */
  de: string | null;
  para: string | null;
  detalhe: string;
}
