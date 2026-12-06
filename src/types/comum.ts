/** Identificador técnico (UUID). Nunca exibido ao assinante. */
export type Id = string;

/** Data e hora em ISO 8601 UTC. Exibição sempre em America/Recife (utils/formatacao). */
export type DataISO = string;

/** Data civil no formato AAAA-MM-DD. */
export type DataCivil = string;

/** Valor monetário em centavos inteiros (DT-006). */
export type Centavos = number;

export interface Paginacao {
  pagina: number;
  tamanho: number;
}

export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
  tamanho: number;
}

export interface Ordenacao<C extends string = string> {
  campo: C;
  direcao: 'asc' | 'desc';
}
