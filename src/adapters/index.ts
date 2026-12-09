/** Ponto único de seleção de adaptadores (ARQUITETURA seção 3). Fase 1: apenas mock. */
import { repositoriosMock } from './mock';
import type { Repositorios } from './contratos';
import { comPrevia } from './previa';
import { comSuporte } from './suporte';

/**
 * Na pré-visualização administrativa e na sessão de suporte do ADM Master, os mesmos repositórios
 * sem gravar uso; na sessão de suporte, também sem registros íntimos (adapters/previa.ts e suporte.ts).
 */
export const repositorios: Repositorios = comSuporte(comPrevia(repositoriosMock));
export type * from './contratos';
