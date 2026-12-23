import type { TomStatus } from '@/components/ui/SeloStatus';
import type { MetodoPagamento, OperacaoAssinatura, SituacaoAssinatura, SituacaoPagamento, SituacaoUsuario, TipoEventoAssinatura } from '@/types';

/** Situação da conta, separada da assinatura (PROMPT 08, seção 16). */
export const SITUACAO_CONTA: Record<SituacaoUsuario, string> = { ativo: 'Ativa', suspenso: 'Suspensa' };

/** Texto e tom de cada situação da assinatura (RN-02.2). Fonte única para app e admin. */
export const SITUACAO_ASSINATURA: Record<SituacaoAssinatura, { texto: string; tom: TomStatus }> = {
  ativa: { texto: 'Ativa', tom: 'sucesso' },
  pendente: { texto: 'Aguardando pagamento', tom: 'informacao' },
  em_atraso: { texto: 'Pagamento em atraso', tom: 'atencao' },
  expirada: { texto: 'Expirada', tom: 'erro' },
  cancelada: { texto: 'Cancelada', tom: 'neutro' },
  suspensa: { texto: 'Suspensa', tom: 'erro' },
};

/** Situação do pagamento em linguagem simples (PROMPT 08, seção 23). Fonte única. */
export const SITUACAO_PAGAMENTO: Record<SituacaoPagamento, { texto: string; tom: TomStatus }> = {
  iniciado: { texto: 'Iniciado', tom: 'informacao' },
  aguardando: { texto: 'Aguardando pagamento', tom: 'informacao' },
  processando: { texto: 'Em processamento', tom: 'informacao' },
  confirmado: { texto: 'Pagamento confirmado', tom: 'sucesso' },
  recusado: { texto: 'Pagamento recusado', tom: 'erro' },
  expirado: { texto: 'Prazo encerrado', tom: 'neutro' },
  cancelado: { texto: 'Cancelado', tom: 'neutro' },
  estornado: { texto: 'Estornado', tom: 'neutro' },
  reembolsado: { texto: 'Reembolsado', tom: 'neutro' },
  contestacao: { texto: 'Em contestação', tom: 'atencao' },
};

export const METODO_PAGAMENTO: Record<MetodoPagamento, string> = { pix: 'PIX', cartao: 'Cartão de crédito' };

export const OPERACAO_PAGAMENTO: Record<OperacaoAssinatura, string> = {
  contratacao: 'Contratação',
  renovacao: 'Renovação',
  alteracao: 'Troca de plano',
  reativacao: 'Reativação',
};

export const EVENTO_ASSINATURA: Record<TipoEventoAssinatura, string> = {
  periodo_gratis: 'Começo dos 3 dias grátis',
  contratacao: 'Assinatura contratada',
  renovacao: 'Assinatura renovada',
  alteracao_programada: 'Troca de plano programada',
  alteracao_aplicada: 'Plano trocado',
  reativacao: 'Assinatura reativada',
  cancelamento: 'Cancelamento pedido',
  renovacao_automatica_ligada: 'Renovação automática ligada',
  renovacao_automatica_desligada: 'Renovação automática desligada',
};
