/** Ponto único de seleção de adaptadores (ARQUITETURA seção 3). Fase 1: apenas mock. */
import { repositoriosMock } from './mock';
import type { Repositorios } from './contratos';
import { comPrevia } from './previa';

/** Na pré-visualização administrativa, os mesmos repositórios sem gravar uso (adapters/previa.ts). */
export const repositorios: Repositorios = comPrevia(repositoriosMock);
export type * from './contratos';
