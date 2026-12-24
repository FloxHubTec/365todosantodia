/**
 * Acesso do assinante conforme a assinatura (RN-02). Regra pura, usada por guardas e telas.
 * Fase 1: decide só a navegação demonstrativa. Fase 2: o servidor decide (RN-02.7).
 */
import type { Assinatura } from '@/types';
import { PLANO_GRATIS } from './acessoInstitucional';

export type CondicaoAcesso =
  | 'sem_assinatura'
  | 'periodo_gratis'
  | 'periodo_gratis_encerrado'
  | 'aguardando_pagamento'
  | 'ativa'
  | 'proxima_do_vencimento'
  | 'em_atraso'
  | 'cancelada_com_acesso'
  | 'expirada'
  | 'cancelada'
  | 'suspensa';

export interface SituacaoAcesso {
  condicao: CondicaoAcesso;
  /** Pode abrir os conteúdos (Hoje, Explorar e demais módulos de conteúdo). */
  acessoConteudo: boolean;
  /** Dias até o vencimento; negativo quando já venceu. Null sem assinatura. */
  diasParaVencer: number | null;
  reativada: boolean;
}

/** Aviso de vencimento próximo, em dias (proposta, a validar com a responsável). */
export const DIAS_AVISO_VENCIMENTO = 7;

const DIA_MS = 86_400_000;

export function avaliarAcesso(assinatura: Assinatura | null, agora: Date = new Date()): SituacaoAcesso {
  if (!assinatura) return { condicao: 'sem_assinatura', acessoConteudo: false, diasParaVencer: null, reativada: false };
  // O banco guarda só a data: o último dia vale até o fim, no horário de Recife.
  const fim = assinatura.vencimento?.length === 10 ? `${assinatura.vencimento}T23:59:59-03:00` : assinatura.vencimento;
  const dias = Math.ceil((new Date(fim).getTime() - agora.getTime()) / DIA_MS);
  const vigente = dias > 0;
  const reativada = assinatura.reativadaEm !== null;
  const resultado = (condicao: CondicaoAcesso, acessoConteudo: boolean): SituacaoAcesso => ({ condicao, acessoConteudo, diasParaVencer: dias, reativada });

  if (assinatura.planoId === PLANO_GRATIS && assinatura.situacao !== 'suspensa') {
    const aberto = vigente && assinatura.situacao === 'ativa';
    return resultado(aberto ? 'periodo_gratis' : 'periodo_gratis_encerrado', aberto);
  }

  switch (assinatura.situacao) {
    case 'pendente':
      return resultado('aguardando_pagamento', false);
    case 'ativa':
      if (!vigente) return resultado('expirada', false);
      return resultado(dias <= DIAS_AVISO_VENCIMENTO ? 'proxima_do_vencimento' : 'ativa', true);
    // Carência ainda não definida (PD-021). Proposta: manter acesso com aviso.
    case 'em_atraso':
      return resultado('em_atraso', true);
    // Proposta RN-02.3 (PD-020): cancelamento mantém o acesso até o fim do período pago.
    case 'cancelada':
      return vigente ? resultado('cancelada_com_acesso', true) : resultado('cancelada', false);
    case 'expirada':
      return resultado('expirada', false);
    case 'suspensa':
      return resultado('suspensa', false);
  }
}

/** Nos 3 dias grátis, o aplicativo só abre depois do convite ao grupo do WhatsApp. */
export function faltaEntrarNoGrupo(assinatura: Assinatura | null, agora: Date = new Date()): boolean {
  return avaliarAcesso(assinatura, agora).condicao === 'periodo_gratis' && !assinatura?.grupoConfirmadoEm;
}
