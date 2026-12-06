import type { Centavos, DataISO, Id } from './comum';

export interface Plano {
  id: Id;
  nome: string;
  meses: number;
  precoCentavos: Centavos;
  beneficios: string[];
  ativo: boolean;
  /** Fase 1: todos os preços são ilustrativos (RN-02.1). */
  ilustrativo: boolean;
}

/** Estados propostos (RN-02.2). */
export type SituacaoAssinatura = 'pendente' | 'ativa' | 'em_atraso' | 'expirada' | 'cancelada' | 'suspensa';

export interface Assinatura {
  id: Id;
  assinanteId: Id;
  planoId: Id;
  situacao: SituacaoAssinatura;
  inicio: DataISO;
  vencimento: DataISO;
  recorrente: boolean;
  canceladaEm: DataISO | null;
  /** Preenchida quando uma assinatura expirada ou cancelada volta a valer (RN-02.5). */
  reativadaEm: DataISO | null;
}
