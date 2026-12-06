import type { Conteudo, ModuloConteudo } from '@/types';
import { useCategorias } from './useAcervo';

/** Módulo de um conteúdo, pela categoria. Usado para ícone, avisos e relacionados. */
export function useModuloDe() {
  const { dados } = useCategorias();
  return (c: Pick<Conteudo, 'categoriaId'>): ModuloConteudo => dados?.find((cat) => cat.id === c.categoriaId)?.modulo ?? 'explorar';
}
