import type { Conteudo } from '@/types';

/** Tela que abre cada conteúdo: ouvir, ler ou assistir. */
export const destinoConteudo = (c: Pick<Conteudo, 'id' | 'tipoMidia'>) =>
  c.tipoMidia === 'audio' ? `/app/ouvir/${c.id}` : c.tipoMidia === 'texto' || c.tipoMidia === 'pdf' ? `/app/conteudo/${c.id}/ler` : `/app/conteudo/${c.id}`;
