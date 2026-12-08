/**
 * Parâmetros do split da Fase 1 (PROMPT 13). Demonstrativos: valores, limites e nomes aguardam a
 * decisão da responsável e o provedor escolhido (PD-160 a PD-166).
 */
import type {
  BeneficiarioChave,
  CapacidadeGateway,
  ModalidadeTarifas,
  RegraSplit,
  ResponsavelTarifa,
  SituacaoRegraSplit,
  SituacaoSaque,
  SituacaoVerificacao,
  StatusCadastral,
} from '@/types';
import { REGRA_FINANCEIRA_VIGENTE } from './comercial';

/** Primeira versão da regra (RN-11). As vendas já registradas guardam esta versão. */
export const REGRA_SPLIT_INICIAL: RegraSplit = {
  versao: REGRA_FINANCEIRA_VIGENTE.versao,
  valorMesFloxhubCentavos: REGRA_FINANCEIRA_VIGENTE.valorMesFloxhubCentavos,
  vigenteDesde: '2026-01-01',
  vigenteAte: null,
  tarifas: {
    modalidade: 'a_definir',
    responsavel: 'casa365',
    rateioFloxhubBp: 5000,
    porForma: { pix: 'a_definir', cartao: 'a_definir' },
    porTipo: {},
  },
  observacao: 'Regra inicial da demonstração: R$ 45,00 por mês contratado. Responsabilidade pelas tarifas a definir.',
  criadaEm: '2026-01-01T12:00:00.000Z',
  criadaPor: 'Operação FloxHub',
};

export const NOME_BENEFICIARIO: Record<BeneficiarioChave, string> = { floxhub: 'FloxHub', casa365: '365 Todo Santo Dia' };

export const ROTULO_RESPONSAVEL: Record<ResponsavelTarifa, string> = {
  floxhub: 'FloxHub',
  casa365: '365 Todo Santo Dia',
  rateio: 'Rateio',
  a_definir: 'Sem responsável definido',
};

export const ROTULO_MODALIDADE: Record<ModalidadeTarifas, string> = {
  a_definir: 'A definir (nenhuma empresa arca ainda)',
  unica: 'Uma empresa arca com todas',
  rateio: 'Rateio autorizado',
  por_forma: 'Por forma de pagamento',
  por_tipo: 'Por tipo de tarifa',
};

export const ROTULO_SITUACAO_REGRA: Record<SituacaoRegraSplit, string> = { programada: 'Programada', vigente: 'Vigente', encerrada: 'Encerrada' };

export const ROTULO_STATUS_CADASTRAL: Record<StatusCadastral, string> = { em_preparacao: 'Em preparação', ativo: 'Ativo', suspenso: 'Suspenso' };

export const ROTULO_SITUACAO_SAQUE: Record<SituacaoSaque, string> = {
  em_processamento: 'Em processamento (simulado)',
  concluido: 'Concluído (simulado)',
  recusado: 'Recusado',
  cancelado: 'Cancelado',
};

export const TOM_SITUACAO_SAQUE: Record<SituacaoSaque, 'sucesso' | 'atencao' | 'erro' | 'neutro'> = {
  em_processamento: 'atencao',
  concluido: 'sucesso',
  recusado: 'erro',
  cancelado: 'neutro',
};

/**
 * Limites demonstrativos de saque (seção 19). Configuráveis na Fase 2, com confirmação reforçada,
 * validação da conta e aprovação adicional definidas com o provedor (PD-163).
 */
export const LIMITES_SAQUE = {
  minimoCentavos: 1000,
  maximoPorSaqueCentavos: 500_000,
  maximoDiarioCentavos: 800_000,
  /** Dias corridos até a conclusão simulada. */
  diasParaConcluir: 1,
} as const;

export const ROTULO_PROVEDOR = { asaas: 'Asaas', mercado_pago: 'Mercado Pago', nao_definido: 'Não definido' } as const;

export const ROTULO_VERIFICACAO: Record<SituacaoVerificacao, string> = {
  a_verificar: 'A verificar',
  verificado: 'Confirmado na documentação',
  nao_suportado: 'Não suportado',
};

/** O que precisa ser confirmado no provedor antes da integração (seção 23). */
export const CAPACIDADES_GATEWAY: Array<{ chave: CapacidadeGateway; nome: string; pergunta: string }> = [
  { chave: 'split_valor_fixo', nome: 'Split de valor fixo', pergunta: 'Aceita repasse de valor fixo em reais por cobrança, e não só percentual?' },
  { chave: 'recorrencia', nome: 'Recorrência', pergunta: 'Cobrança recorrente mensal mantém o split em cada cobrança?' },
  { chave: 'parcelamento', nome: 'Parcelamento', pergunta: 'Como o split se aplica a cada parcela do cartão e ao arredondamento?' },
  { chave: 'subcontas', nome: 'Subcontas', pergunta: 'Permite subconta ou conta vinculada para cada beneficiária?' },
  { chave: 'liquidacao', nome: 'Liquidação', pergunta: 'Quais os prazos de liquidação por forma de pagamento e parcela?' },
  { chave: 'reembolsos', nome: 'Reembolsos e estornos', pergunta: 'Como o reembolso e o estorno são descontados de cada beneficiária?' },
  { chave: 'responsabilidade_tarifas', nome: 'Responsabilidade pelas tarifas', pergunta: 'Quem paga a tarifa no split e se ela pode ser dividida?' },
  { chave: 'webhooks', nome: 'Webhooks', pergunta: 'Quais eventos avisam confirmação, liquidação, estorno e transferência?' },
  { chave: 'transferencias', nome: 'Transferências e saques', pergunta: 'Como cada beneficiária transfere o próprio saldo e com quais limites?' },
  { chave: 'antecipacao', nome: 'Antecipação', pergunta: 'Oferece antecipação de recebíveis e com qual custo?' },
  { chave: 'conciliacao', nome: 'Conciliação', pergunta: 'Oferece extrato por beneficiária para conferir o que foi distribuído?' },
];

/** Itens que a configuração futura terá (seção 23). Nenhum é preenchido na Fase 1. */
export const ITENS_CONFIGURACAO_GATEWAY = [
  'Provedor',
  'Ambiente (testes ou produção)',
  'Conta principal',
  'Beneficiários',
  'Identificadores de carteira',
  'Situação da integração',
  'Formas de pagamento',
  'Split',
  'Tarifas',
  'Webhooks',
  'Liquidação',
  'Transferências',
  'Conciliação',
] as const;

export const URL_DOCUMENTACAO_ASAAS = 'https://docs.asaas.com/docs/visao-geral';
