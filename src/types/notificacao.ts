import type { DataISO, Id } from './comum';

export type TipoNotificacao = 'audio_diario' | 'conteudo' | 'reflexao' | 'jornada' | 'retiro' | 'lembrete' | 'assinatura' | 'sistema';

export interface Notificacao {
  id: Id;
  usuarioId: Id;
  tipo: TipoNotificacao;
  titulo: string;
  corpo: string;
  /** Rota interna de destino, quando houver. */
  destino: string | null;
  criadaEm: DataISO;
  lidaEm: DataISO | null;
}
