/**
 * Estado editorial (RN-03.3). O assinante vê só o que está publicado, ou programado com a
 * data já alcançada. A pré-visualização administrativa (PROMPTS 10 e 14) pede os demais
 * com `incluirNaoPublicados`, usando as mesmas telas. Fase 2: regra executada no servidor.
 */
import type { StatusEditorial } from '@/types';

export function visivelAoAssinante(item: { statusEditorial: StatusEditorial; publicarEm: string | null }, agora: Date = new Date()): boolean {
  if (item.statusEditorial === 'publicado') return true;
  if (item.statusEditorial === 'programado') return item.publicarEm !== null && Date.parse(item.publicarEm) <= agora.getTime();
  return false;
}
