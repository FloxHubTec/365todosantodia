import type { Centavos, DataISO, Id } from './comum';

/** Recorrente: renova sozinha se a pessoa quiser. Única: paga o período, à vista ou parcelado. */
export type CobrancaPlano = 'recorrente' | 'unica';
export type MetodoPagamento = 'pix' | 'cartao';

/**
 * Plano configurável (RN-02.1). Fase 1: base demonstrativa; Fase 2: gestão de planos.
 * Conteúdos incluídos e exclusivos não ficam aqui: vêm dos `planosAutorizados` do acervo.
 */
export interface Plano {
  id: Id;
  nome: string;
  descricao: string;
  meses: number;
  precoCentavos: Centavos;
  beneficios: string[];
  /** Status comercial: plano inativo não aparece para novas contratações. */
  ativo: boolean;
  /** Preço ainda não aprovado comercialmente (RN-02.1). Ligado no modo simulado; desligado nos planos aprovados (PD-135). */
  ilustrativo: boolean;
  /** Versão das condições comerciais. Muda quando preço, benefícios ou condições mudam (RN-02.11). */
  versao: number;
  cobranca: CobrancaPlano;
  metodos: MetodoPagamento[];
  /** Parcelas no cartão. 1: sem parcelamento. Parcelar não é cobrança recorrente. */
  parcelasMaximas: number;
  /** Condições de renovação em linguagem simples. */
  renovacao: string;
  /** Arquivado: fora do catálogo e da gestão do dia a dia; assinaturas existentes seguem (seção 20). */
  arquivadoEm?: DataISO | null;
  /** Início da versão atual das condições comerciais. */
  vigenteDesde?: DataISO;
}

/**
 * Condições guardadas no momento da contratação (RN-02.11). Mudanças posteriores no plano
 * ou na regra financeira nunca alteram este registro.
 */
export interface CondicoesContratadas {
  planoId: Id;
  planoNome: string;
  planoVersao: number;
  meses: number;
  valorCentavos: Centavos;
  beneficios: string[];
  cobranca: CobrancaPlano;
  metodo: MetodoPagamento;
  parcelas: number;
  /** Versão da regra financeira vigente na contratação (RN-11.3). Nunca exibida ao assinante. */
  regraFinanceiraVersao: string;
  contratadaEm: DataISO;
  /** Cupom usado na contratação, quando houve. O desconto fica congelado no pagamento. */
  cupomCodigo?: string;
  cupomDescontoCentavos?: Centavos;
}

/** Estados propostos (RN-02.2). */
export type SituacaoAssinatura = 'pendente' | 'ativa' | 'em_atraso' | 'expirada' | 'cancelada' | 'suspensa';

/** Troca de plano que começa quando o período atual termina (RN-02.6, PD-022). */
export interface MudancaProgramada {
  planoId: Id;
  aPartirDe: DataISO;
  pagamentoId: Id;
  condicoes: CondicoesContratadas;
}

export interface Assinatura {
  id: Id;
  assinanteId: Id;
  planoId: Id;
  situacao: SituacaoAssinatura;
  inicio: DataISO;
  vencimento: DataISO;
  /** Renovação automática. Só em planos de cobrança recorrente. */
  recorrente: boolean;
  canceladaEm: DataISO | null;
  /** Preenchida quando uma assinatura expirada ou cancelada volta a valer (RN-02.5). */
  reativadaEm: DataISO | null;
  /** Null nos registros anteriores ao PROMPT 08 sem condições guardadas. */
  condicoes: CondicoesContratadas | null;
  mudancaProgramada?: MudancaProgramada | null;
  /** Liberação excepcional feita pela equipe, com justificativa e sem pagamento (PROMPT 09, seção 22). */
  origem?: 'pagamento' | 'liberacao_excepcional';
  /** Período grátis: quando a pessoa confirmou que entrou no grupo do WhatsApp. */
  grupoConfirmadoEm?: DataISO | null;
}

/** Operação que originou o pagamento. */
export type OperacaoAssinatura = 'contratacao' | 'renovacao' | 'alteracao' | 'reativacao';

/**
 * Estados do pagamento (PROMPT 08, seção 23). Confirmado não é liquidado: a liquidação é do
 * provedor e chega na Fase 2.
 */
export type SituacaoPagamento = 'iniciado' | 'aguardando' | 'processando' | 'confirmado' | 'recusado' | 'expirado' | 'cancelado' | 'estornado' | 'reembolsado' | 'contestacao';

/** Em análise até a equipe decidir (PROMPT 12, seção 14). */
export type SituacaoReembolso = 'em_analise' | 'aprovado' | 'recusado';

/** Execução do estorno no provedor de pagamento, depois da aprovação. */
export interface ExecucaoEstorno {
  situacao: 'processando' | 'concluido' | 'falhou';
  idExterno?: string | null;
  solicitadoEm?: DataISO | null;
  concluidoEm?: DataISO | null;
  /** Motivo curto da falha, sem dados do provedor. */
  mensagem?: string | null;
}

export interface SolicitacaoReembolso {
  solicitadaEm: DataISO;
  motivo: string | null;
  situacao: SituacaoReembolso;
  /** Quem pediu: a própria pessoa no app ou a equipe pela central financeira. */
  origem?: 'assinante' | 'equipe';
  /** Valor pedido. Sem valor: o total pago. */
  valorSolicitadoCentavos?: Centavos | null;
  /** Valor aprovado: igual ao pedido (integral) ou menor (parcial). */
  valorAprovadoCentavos?: Centavos | null;
  decididoEm?: DataISO | null;
  decididoPor?: string | null;
  /** Justificativa da decisão, obrigatória. */
  justificativa?: string | null;
  /** Andamento do estorno no provedor. */
  estorno?: ExecucaoEstorno | null;
}

/**
 * Pagamento do assinante. Na Fase 1 é simulado no aparelho; nunca há cobrança real.
 * Guarda as condições contratadas, não as do catálogo atual.
 */
export interface Pagamento {
  id: Id;
  /** Identificação da cobrança exibida ao assinante. */
  codigo: string;
  assinanteId: Id;
  operacao: OperacaoAssinatura;
  condicoes: CondicoesContratadas;
  metodo: MetodoPagamento;
  parcelas: number;
  valorCentavos: Centavos;
  situacao: SituacaoPagamento;
  criadoEm: DataISO;
  atualizadoEm: DataISO;
  confirmadoEm: DataISO | null;
  /** PIX: fim da validade do código. */
  expiraEm: DataISO | null;
  /** Mesma chave, mesmo pagamento: toques repetidos não duplicam (seção 23). */
  chaveIdempotencia: string;
  /** Somente cartão fictício de demonstração. Nunca número real. */
  cartaoFinal: string | null;
  motivoRecusa: string | null;
  reembolso: SolicitacaoReembolso | null;
  /** Fase 2: identificador no provedor de pagamento. */
  idExterno: string | null;
  /**
   * Venda a que a cobrança pertence (PROMPT 12, seção 5). Tentativas da mesma contratação
   * (cartão recusado, PIX expirado e nova tentativa) são cobranças da mesma venda.
   * Sem valor: a própria cobrança é a venda.
   */
  vendaId?: Id;
  /** Onde a contratação começou. Sem valor: no aplicativo. */
  origem?: 'aplicativo' | 'demonstracao';
  /** Versão dos parâmetros financeiros demonstrativos usada nas estimativas (tarifas e liquidação). */
  parametrosVersao?: string;
}

export type TipoEventoAssinatura =
  | 'periodo_gratis'
  | 'contratacao'
  | 'renovacao'
  | 'alteracao_programada'
  | 'alteracao_aplicada'
  | 'reativacao'
  | 'cancelamento'
  | 'renovacao_automatica_ligada'
  | 'renovacao_automatica_desligada';

/** Histórico de alterações da assinatura (MODELO_DE_DADOS, historico_assinaturas). */
export interface EventoAssinatura {
  id: Id;
  assinanteId: Id;
  tipo: TipoEventoAssinatura;
  em: DataISO;
  planoDe: Id | null;
  planoPara: Id | null;
  pagamentoId: Id | null;
  /** Motivo opcional do cancelamento, escolhido pela pessoa. */
  motivo?: string | null;
}
