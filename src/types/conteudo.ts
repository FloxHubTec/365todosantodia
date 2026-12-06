import type { Id } from './comum';

/** Módulos que organizam categorias de conteúdo. */
export type ModuloConteudo = 'espiritualidade' | 'mente' | 'escola' | 'pausa' | 'explorar';

export interface Categoria {
  id: Id;
  modulo: ModuloConteudo;
  nome: string;
  paiId: Id | null;
  ordem: number;
  ativa: boolean;
}

export type TipoMidia = 'audio' | 'video' | 'texto' | 'pdf' | 'exercicio';
export type ClassificacaoTemporal = 'atemporal' | 'sazonal' | 'data_especifica' | 'sequencial' | 'exclusivo';
export type StatusEditorial = 'rascunho' | 'em_revisao' | 'aprovado' | 'agendado' | 'publicado' | 'arquivado';

/** Contrato inicial de conteúdo. Campos completos (RN-03.1) entram no PROMPT 10. */
export interface Conteudo {
  id: Id;
  titulo: string;
  autorId: Id;
  descricao: string;
  categoriaId: Id;
  tipoMidia: TipoMidia;
  duracaoSegundos: number | null;
  classificacaoTemporal: ClassificacaoTemporal;
  statusEditorial: StatusEditorial;
  planosAutorizados: Id[];
  permiteDownload: boolean;
}
