/**
 * Split financeiro, beneficiários, carteiras e saques (PROMPT 13; RN-11, RN-12 e RN-18).
 * Estrutura demonstrativa: nenhum valor é movimentado e nenhum dado bancário é real.
 */
import type { Centavos, DataCivil, DataISO, Id } from './comum';
import type { MetodoPagamento } from './assinatura';
import type { TipoTarifa } from './financeiro';

/** As duas beneficiárias iniciais (RN-11). */
export type BeneficiarioChave = 'floxhub' | 'casa365';

/** Quem arca com uma tarifa. `a_definir`: ninguém ainda; o valor fica sem responsável (seção 11). */
export type ResponsavelTarifa = 'floxhub' | 'casa365' | 'rateio' | 'a_definir';

/**
 * Modalidades configuráveis (seção 11). Nenhuma é definitiva: a regra inicial deixa as tarifas
 * sem responsável até a decisão da responsável (PD-154).
 */
export type ModalidadeTarifas = 'a_definir' | 'unica' | 'rateio' | 'por_forma' | 'por_tipo';

export interface ResponsabilidadeTarifas {
  modalidade: ModalidadeTarifas;
  /** Modalidade `unica`. */
  responsavel: 'floxhub' | 'casa365';
  /** Parte da FloxHub no rateio, em pontos-base (50% = 5000). Usada por `rateio` e por qualquer `rateio` das outras modalidades. */
  rateioFloxhubBp: number;
  /** Modalidade `por_forma`. */
  porForma: Record<MetodoPagamento, ResponsavelTarifa>;
  /** Modalidade `por_tipo`. Tipo ausente: sem responsável. */
  porTipo: Partial<Record<TipoTarifa, ResponsavelTarifa>>;
}

export type SituacaoRegraSplit = 'programada' | 'vigente' | 'encerrada';

/**
 * Parâmetros econômicos da versão da regra. Opcionais para não recalcular o passado:
 * uma versão sem eles vale como imposto zero e sem reserva.
 */
export interface ParametrosRegraSplit {
  /** Imposto da 365, em pontos-base, sobre o valor bruto da venda (600 = 6%). */
  impostoPercentualBp: number;
  /** Dias, a partir da compra, em que o repasse fica reservado para cobrir reembolso. */
  reservaReembolsoDias: number;
  /** Tabela de tarifas do provedor, sincronizada do Asaas (informativa no cálculo). */
  tarifasAsaas?: Record<string, unknown> | null;
  /** Custo cobrado pelo provedor por nota fiscal emitida, uma por venda. Ausente vale zero. */
  custoNotaFiscalCentavos?: Centavos;
  /** Emite nota fiscal automaticamente na confirmação; desligado, só a pedido. */
  emitirNfAutomaticamente?: boolean;
}

/** Versão da regra financeira (seção 3). Cada contratação guarda a versão; nada é recalculado. */
export interface RegraSplit {
  versao: string;
  valorMesFloxhubCentavos: Centavos;
  vigenteDesde: DataCivil;
  /** Último dia de vigência. Null enquanto não houver versão posterior. */
  vigenteAte: DataCivil | null;
  tarifas: ResponsabilidadeTarifas;
  parametros?: ParametrosRegraSplit;
  observacao: string;
  criadaEm: DataISO;
  criadaPor: string;
}

export type StatusCadastral = 'em_preparacao' | 'ativo' | 'suspenso';

/** Seção 6: estruturas diferentes, nunca tratadas como a mesma coisa. */
export interface EstruturaConta {
  tipo: 'conta_principal' | 'subconta' | 'carteira' | 'conta_beneficiaria' | 'conta_bancaria';
  /** Identificador de demonstração ou null quando depende do provedor. */
  identificador: string | null;
  situacao: string;
}

export interface Beneficiario {
  id: BeneficiarioChave;
  razaoSocial: string;
  nomeFantasia: string;
  /** Fictício na Fase 1. */
  cnpj: string;
  responsavelLegal: string;
  contatoEmail: string;
  contatoTelefone: string;
  contaGateway: string | null;
  carteiraId: string;
  statusCadastral: StatusCadastral;
  /** Conta bancária de destino, sempre mascarada e fictícia. */
  contaDestino: { id: Id; descricao: string; titular: string; validada: boolean };
  chavePix: string | null;
  /** Ids de administradores autorizados a ver a carteira e pedir saques desta beneficiária. */
  administradoresFinanceiros: Id[];
  estruturas: EstruturaConta[];
  atualizadoEm: DataISO;
  atualizadoPor: string;
}

export type SituacaoSaque = 'em_processamento' | 'concluido' | 'recusado' | 'cancelado';

/** Saque demonstrativo (seção 18): nenhuma transferência real. */
export interface Saque {
  id: Id;
  codigo: string;
  beneficiarioId: BeneficiarioChave;
  valorCentavos: Centavos;
  contaDestinoId: Id;
  contaDestinoDescricao: string;
  situacao: SituacaoSaque;
  solicitadoEm: DataISO;
  solicitadoPor: string;
  /** Impede o mesmo pedido duas vezes (duplo clique ou nova tentativa). */
  chaveIdempotencia: string;
  concluidoEm: DataISO | null;
  historico: Array<{ em: DataISO; situacao: SituacaoSaque; texto: string }>;
}

export type SituacaoVerificacao = 'a_verificar' | 'verificado' | 'nao_suportado';

export type CapacidadeGateway =
  | 'split_valor_fixo'
  | 'recorrencia'
  | 'parcelamento'
  | 'subcontas'
  | 'liquidacao'
  | 'reembolsos'
  | 'responsabilidade_tarifas'
  | 'webhooks'
  | 'transferencias'
  | 'antecipacao'
  | 'conciliacao';

/** Seção 23. A credencial do provedor vive no cofre de integrações, fora deste registro. */
export interface ConfiguracaoGateway {
  provedorEmAvaliacao: 'asaas' | 'mercado_pago' | 'nao_definido';
  capacidades: Record<CapacidadeGateway, { situacao: SituacaoVerificacao; observacao: string }>;
  atualizadoEm: DataISO;
  atualizadoPor: string;
}

export type AcaoHistoricoSplit = 'regra_criada' | 'beneficiario_criado' | 'beneficiario_alterado' | 'saque_solicitado' | 'gateway_alterado';

/** Histórico do split: somente inserção (seções 3 e 19). */
export interface HistoricoSplit {
  id: Id;
  em: DataISO;
  por: string;
  acao: AcaoHistoricoSplit;
  alvoId: string;
  detalhe: string;
}
