import type { DataCivil, Id } from './comum';

/** Módulos que organizam categorias de conteúdo. */
export type ModuloConteudo = 'espiritualidade' | 'mente' | 'escola' | 'pausa' | 'explorar';

/**
 * Categoria cadastrável (RN-03.4). `icone` é uma chave do mapa de ícones da interface,
 * para a administração escolher sem mexer no código.
 */
export interface Categoria {
  id: Id;
  modulo: ModuloConteudo;
  nome: string;
  /** Parte da rota. Estável e sem acentos. */
  slug: string;
  descricao: string | null;
  icone: string | null;
  paiId: Id | null;
  ordem: number;
  ativa: boolean;
}

export type TipoMidia = 'audio' | 'video' | 'texto' | 'pdf' | 'exercicio';
export type ClassificacaoTemporal = 'atemporal' | 'sazonal' | 'data_especifica' | 'sequencial' | 'exclusivo';
export type StatusEditorial = 'rascunho' | 'em_revisao' | 'aprovado' | 'agendado' | 'publicado' | 'arquivado';

/** Espaços em que o motor de distribuição entrega conteúdo (RN-04.9). */
export type EspacoDistribuicao = 'audio_do_dia';

/** Práticas que o assinante marca como realizadas. */
export type TipoPratica = 'oracao_manha' | 'oracao_noite' | 'exame_consciencia';

export interface JanelaSazonal {
  /** Nome litúrgico ou editorial (ex.: "Advento"). */
  nome: string;
  inicio: DataCivil;
  fim: DataCivil;
}

export interface EtapaRoteiro {
  titulo: string;
  texto: string[];
}

export interface Autor {
  id: Id;
  nome: string;
  /** Somente fotografia autorizada. Sem foto, a interface mostra um ícone neutro. */
  fotoUrl: string | null;
  apresentacao: string | null;
}

/** Conteúdo do acervo (RN-03.1). */
export interface Conteudo {
  id: Id;
  titulo: string;
  autorId: Id;
  descricao: string;
  categoriaId: Id;
  palavrasChave: string[];
  tipoMidia: TipoMidia;
  /** Arquivo de mídia. Null quando o conteúdo é só texto. */
  arquivoUrl: string | null;
  capaUrl: string | null;
  duracaoSegundos: number | null;
  /** Texto para leitura, em parágrafos. */
  texto: string[] | null;
  /** Roteiro em etapas (exame de consciência, exercícios). */
  roteiro: EtapaRoteiro[] | null;
  /** Prática que este conteúdo conduz, quando houver. */
  pratica: TipoPratica | null;
  /** Data de produção. Nunca exibida em conteúdo atemporal (RN-03.7). */
  dataProducao: DataCivil;
  dataPublicacao: DataCivil;
  classificacaoTemporal: ClassificacaoTemporal;
  dataEspecifica: DataCivil | null;
  janela: JanelaSazonal | null;
  reutilizavel: boolean;
  espacos: EspacoDistribuicao[];
  statusEditorial: StatusEditorial;
  /** Vazio significa todos os planos. */
  planosAutorizados: Id[];
  permiteDownload: boolean;
  validadeAte: DataCivil | null;
  /** Conteúdo de homologação, identificado como demonstração na interface. */
  demonstrativo: boolean;
}

export type TipoJornada = 'retiro' | 'travessia' | 'treinamento';

export interface EtapaJornada {
  numero: number;
  titulo: string;
  conteudoIds: Id[];
}

/**
 * Estrutura única para retiros, Travessias e treinamentos como o Fortemente (DT-044).
 * A experiência completa das etapas chega no PROMPT 06.
 */
export interface Jornada {
  id: Id;
  tipo: TipoJornada;
  modulo: ModuloConteudo;
  slug: string;
  titulo: string;
  descricao: string;
  finalidade: string;
  autorId: Id;
  capaUrl: string | null;
  etapas: EtapaJornada[];
  planosAutorizados: Id[];
  janela: JanelaSazonal | null;
  demonstrativo: boolean;
}

/** Evangelho de uma data (A21). Nunca é distribuído como conteúdo atemporal. */
export interface EvangelhoDoDia {
  data: DataCivil;
  tempoLiturgico: string | null;
  referencia: string | null;
  /** Texto da tradução autorizada. Null enquanto a fonte não estiver definida (PD-032). */
  texto: string[] | null;
  fonte: string | null;
  traducao: string | null;
  reflexao: { autorId: Id; texto: string[] } | null;
  audioConteudoId: Id | null;
  demonstrativo: boolean;
}
