import type { TipoMidia, TipoPratica } from '@/types';

export const TIPO_MIDIA: Record<TipoMidia, string> = { audio: 'Áudio', video: 'Vídeo', texto: 'Leitura', pdf: 'Material', exercicio: 'Exercício' };

export const PRATICA: Record<TipoPratica, { titulo: string; rota: string }> = {
  oracao_manha: { titulo: 'Oração da manhã', rota: '/app/espiritualidade/oracao/manha' },
  oracao_noite: { titulo: 'Oração da noite', rota: '/app/espiritualidade/oracao/noite' },
  exame_consciencia: { titulo: 'Exame de consciência', rota: '/app/espiritualidade/exame' },
};
