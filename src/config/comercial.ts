/**
 * Parâmetros comerciais da Fase 1 em um só lugar. Propostas a validar com a responsável;
 * na Fase 2 vêm da configuração administrativa (PROMPTS 09 e 12) e do servidor.
 */

/** Regra financeira vigente (RN-11). Gravada em cada contratação; nunca exibida ao assinante. */
export const REGRA_FINANCEIRA_VIGENTE = { versao: 'demonstracao-1', valorMesFloxhubCentavos: 4500 } as const;

/**
 * Renovação automática à vista do assinante. Desligada em 23/12/2026 pela responsável: o botão
 * só gravava a escolha e nenhuma cobrança era criada. Ligar somente quando a cobrança existir.
 */
export const RENOVACAO_AUTOMATICA_DISPONIVEL: boolean = false;

/** Validade do código PIX demonstrativo, em minutos (proposta, PD-122). */
export const VALIDADE_PIX_MINUTOS = 30;

/**
 * Início da nova vigência (PD-123). Renovação antes do vencimento soma ao período que falta;
 * contratação e reativação começam na confirmação; troca de plano começa no fim do período atual.
 */
export const POLITICA_VIGENCIA = {
  renovacaoAntecipada: 'somar_ao_vencimento',
  alteracaoDePlano: 'fim_do_periodo_atual',
} as const;

/** Motivos opcionais de cancelamento. Nenhum é obrigatório (PROMPT 08, seção 29). */
export const MOTIVOS_CANCELAMENTO = [
  'Não estou usando o aplicativo',
  'O valor não cabe no meu orçamento agora',
  'Tive dificuldade para usar',
  'Prefiro outro plano',
  'Outro motivo',
] as const;
