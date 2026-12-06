/** Ponto único de seleção de adaptadores (ARQUITETURA seção 3). Fase 1: apenas mock. */
import { repositoriosMock } from './mock';
import type { Repositorios } from './contratos';

export const repositorios: Repositorios = repositoriosMock;
export type * from './contratos';
