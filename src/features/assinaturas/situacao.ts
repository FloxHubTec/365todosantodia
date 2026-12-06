import type { TomStatus } from '@/components/ui/SeloStatus';
import type { SituacaoAssinatura } from '@/types';

/** Texto e tom de cada situação da assinatura (RN-02.2). Fonte única para app e admin. */
export const SITUACAO_ASSINATURA: Record<SituacaoAssinatura, { texto: string; tom: TomStatus }> = {
  ativa: { texto: 'Ativa', tom: 'sucesso' },
  pendente: { texto: 'Aguardando pagamento', tom: 'informacao' },
  em_atraso: { texto: 'Pagamento em atraso', tom: 'atencao' },
  expirada: { texto: 'Expirada', tom: 'erro' },
  cancelada: { texto: 'Cancelada', tom: 'neutro' },
  suspensa: { texto: 'Suspensa', tom: 'erro' },
};
