/**
 * Canais oficiais de atendimento da "Ajuda com o aplicativo" (suporte técnico).
 * Vazio de propósito: nenhum número, e-mail ou horário foi aprovado (PD-088).
 * Preencher só com dados oficiais. Na Fase 2 virão da configuração administrativa.
 */
export interface CanalSuporte {
  tipo: 'whatsapp' | 'email' | 'telefone';
  rotulo: string;
  /** Endereço do link (wa.me, mailto: ou tel:). */
  endereco: string;
  horario?: string;
}

export const CANAIS_SUPORTE: CanalSuporte[] = [];
