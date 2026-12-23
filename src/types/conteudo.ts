import type { DataCivil, DataISO, Id } from './comum';

/** Módulos que organizam categorias de conteúdo. */
export type ModuloConteudo = 'espiritualidade' | 'mente' | 'escola' | 'pausa' | 'explorar';

/**
 * Categoria cadastrável (RN-03.4). `icone` é uma chave do mapa de ícones da interface,
 * para a administração escolher sem mexer no código. `paiId` faz dela uma subcategoria.
 */
export interface Categoria {
  id: Id;
  modulo: ModuloConteudo;
  nome: string;
  /** Parte da rota. Estável e sem acentos. */
  slug: string;
  descricao: string | null;
  icone: string | null;
  /** Imagem autorizada da categoria. Sem imagem, a interface usa o ícone. */
  imagemUrl?: string | null;
  paiId: Id | null;
  ordem: number;
  ativa: boolean;
  /** Fora da gestão do dia a dia e do aplicativo; os vínculos antigos continuam. */
  arquivada?: boolean;
}

export type TipoMidia = 'audio' | 'video' | 'texto' | 'pdf' | 'exercicio';
export type ClassificacaoTemporal = 'atemporal' | 'sazonal' | 'data_especifica' | 'sequencial' | 'exclusivo';

/**
 * Estado editorial (RN-03.3, PROMPT 06). Diferente da situação de acesso do assinante:
 * o assinante só vê `publicado` e `programado` cuja data já chegou.
 */
export type StatusEditorial = 'rascunho' | 'incompleto' | 'aguardando_publicacao' | 'programado' | 'publicado' | 'despublicado' | 'arquivado';

/** Bibliotecas do Explorar (A56). Um conteúdo pode estar em várias, sem cópia do arquivo. */
export type Biblioteca = 'audios' | 'videos' | 'leituras' | 'ebooks' | 'ferramentas';

/** Espaços em que o motor de distribuição entrega conteúdo (RN-04.9). */
export type EspacoDistribuicao = 'audio_do_dia' | 'boas_vindas';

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

/** Papel de quem aparece nos créditos (PROMPT 10, seção 16). */
export type PapelAutor = 'autor' | 'colaborador' | 'apresentador' | 'professor';

export interface Autor {
  id: Id;
  nome: string;
  /** Somente fotografia autorizada. Sem foto, a interface mostra um ícone neutro. */
  fotoUrl: string | null;
  apresentacao: string | null;
  /** Sem valor: autor. */
  papeis?: PapelAutor[];
  /** Inativo não aparece para novas escolhas; os créditos antigos continuam. Sem valor: ativo. */
  ativo?: boolean;
}

/**
 * Arquivo da biblioteca centralizada de mídias (PROMPT 06, seção 28). O conteúdo editorial
 * aponta para o arquivo pelo id: o mesmo arquivo serve a várias experiências sem cópia.
 */
export interface ArquivoMidia {
  id: Id;
  tipo: 'audio' | 'video' | 'pdf' | 'legenda' | 'imagem';
  nome: string;
  /** Tipo MIME. */
  formato: string;
  tamanhoBytes: number | null;
  duracaoSegundos: number | null;
  paginas: number | null;
  /** Localização demonstrativa (pasta pública). Fase 2: armazenamento remoto. */
  url: string;
  origem: string;
  direitos: string;
  versao: number;
  status: 'ativo' | 'substituido' | 'removido';
  permiteDownload: boolean;
  /** Autor ou responsável pelo material, quando informado. */
  autor?: string | null;
  cadastradoEm?: DataISO | null;
  /** Arquivo enviado pela equipe e guardado neste aparelho (Fase 1). */
  local?: boolean;
}

export interface Legenda {
  idioma: string;
  rotulo: string;
  midiaId: Id;
  url: string;
}

/** Conteúdo do acervo (RN-03.1). */
export interface Conteudo {
  id: Id;
  titulo: string;
  autorId: Id;
  descricao: string;
  /** Categoria principal (define o módulo de origem). */
  categoriaId: Id;
  /** Outras áreas onde o mesmo conteúdo aparece, com o mesmo id e o mesmo arquivo. */
  categoriasSecundarias: Id[];
  palavrasChave: string[];
  tipoMidia: TipoMidia;
  /** Arquivo na biblioteca de mídias. Null quando o conteúdo é só texto. */
  midiaId: Id | null;
  /** Endereço do arquivo, resolvido a partir de `midiaId`. */
  arquivoUrl: string | null;
  formato: string | null;
  tamanhoBytes: number | null;
  paginas: number | null;
  legendas: Legenda[];
  capaUrl: string | null;
  /** Capa da biblioteca de mídias: o endereço vem sempre da mídia atual (PROMPT 10). */
  capaMidiaId?: Id | null;
  duracaoSegundos: number | null;
  /** Texto para leitura, em parágrafos. */
  texto: string[] | null;
  /** Fonte do texto, quando aplicável. */
  fonte: string | null;
  /** Roteiro em etapas (exame de consciência, exercícios). */
  roteiro: EtapaRoteiro[] | null;
  /** Itens de um checklist interativo (ferramentas práticas). */
  checklist: string[] | null;
  /** Prática que este conteúdo conduz, quando houver. */
  pratica: TipoPratica | null;
  /** Materiais complementares (outros conteúdos, em geral PDF). */
  materiais: Id[];
  bibliotecas: Biblioteca[];
  /** Vinculado a uma jornada: não aparece sozinho em listas, bibliotecas e busca. */
  somenteEmColecao: boolean;
  /** Data de produção. Nunca exibida em conteúdo atemporal (RN-03.7). */
  dataProducao: DataCivil;
  dataPublicacao: DataCivil;
  classificacaoTemporal: ClassificacaoTemporal;
  dataEspecifica: DataCivil | null;
  janela: JanelaSazonal | null;
  reutilizavel: boolean;
  espacos: EspacoDistribuicao[];
  statusEditorial: StatusEditorial;
  /**
   * Cadastrado como conteúdo novo a partir deste (PROMPT 11, seção 4). Só por ação editorial
   * autorizada; trocar arquivo, capa ou texto nunca cria conteúdo inédito sozinho.
   */
  derivadoDe?: Id | null;
  /** Quando `programado`, a partir de quando fica visível. */
  publicarEm: DataISO | null;
  /** Vazio significa todos os planos. */
  planosAutorizados: Id[];
  permiteDownload: boolean;
  validadeAte: DataCivil | null;
  /** Temporariamente fora do ar, com explicação simples ao assinante. */
  indisponivel: boolean;
  /** Conteúdo de homologação, identificado como demonstração na interface. */
  demonstrativo: boolean;
}

/** Séries, cursos e treinamentos (Escola da Vida) e Travessias e retiros: a mesma estrutura (DT-044). */
export type TipoJornada = 'retiro' | 'travessia' | 'treinamento' | 'serie' | 'curso';

/**
 * Modalidades de liberação das etapas (PROMPT 06, seção 16). "diaria" conta a partir do dia
 * em que a pessoa começou; "calendario_coletivo", a partir de uma data igual para todos.
 */
export type ModoLiberacao = 'imediata' | 'diaria' | 'datas' | 'sequencial' | 'calendario_coletivo';

export interface RegraLiberacao {
  modo: ModoLiberacao;
  /** Somente em "calendario_coletivo": dia da etapa 1. */
  inicioColetivo: DataCivil | null;
}

export interface ModuloJornada {
  id: Id;
  titulo: string;
  descricao: string | null;
}

/** Etapa de jornada ou aula de série. */
export interface EtapaJornada {
  id: Id;
  numero: number;
  titulo: string;
  descricao: string | null;
  /** Módulo intermediário, quando a coleção tem módulos. */
  moduloId: Id | null;
  /** Texto curto da própria etapa. */
  texto: string[] | null;
  /** Mídias, leituras e exercícios da etapa, na ordem de apresentação. */
  conteudoIds: Id[];
  pergunta: string | null;
  materiais: Id[];
  /** Somente no modo "datas". */
  liberaEm: DataCivil | null;
  /** Vazio: os mesmos planos da coleção. Preenchido: restringe esta etapa. */
  planosAutorizados: Id[];
  /** Anotações pessoais, guardadas só no aparelho. */
  permiteAnotacoes: boolean;
}

export interface Jornada {
  id: Id;
  tipo: TipoJornada;
  modulo: ModuloConteudo;
  slug: string;
  titulo: string;
  subtitulo: string | null;
  descricao: string;
  /** Objetivo. */
  finalidade: string;
  autorId: Id;
  apresentadorId: Id | null;
  categoriaId: Id | null;
  capaUrl: string | null;
  capaMidiaId?: Id | null;
  /** Duração em dias, quando a jornada é contada em dias. Nunca fixa no código (RF-167). */
  duracaoDias: number | null;
  /** Duração estimada de estudo. Sem valor, a interface soma as mídias. */
  duracaoEstimadaMinutos: number | null;
  modulos: ModuloJornada[];
  etapas: EtapaJornada[];
  materiais: Id[];
  liberacao: RegraLiberacao;
  palavrasChave: string[];
  planosAutorizados: Id[];
  /** Período de realização (retiros, edições). */
  janela: JanelaSazonal | null;
  edicao: string | null;
  /** Depois do período, a edição continua aberta para rever. */
  acessoAposPeriodo: boolean;
  statusEditorial: StatusEditorial;
  publicarEm: DataISO | null;
  ordem: number;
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
  /** Assinatura do Evangelho (autor cadastrado). A fonte aparece como referência. */
  autorId: Id | null;
  demonstrativo: boolean;
}

/** Referência editorial a um conteúdo ou a uma coleção (destaques, recomendados). */
export interface ReferenciaItem {
  tipo: 'conteudo' | 'jornada';
  id: Id;
}

/** Área do Explorar, cadastrável (ordem, texto, ícone e destino). */
export interface AreaExplorar {
  id: Id;
  titulo: string;
  descricao: string;
  icone: string;
  destino: string;
  ordem: number;
  ativa: boolean;
}

/** Composição do Explorar (A54). Tudo vem de dados, nada fixo no código. */
export interface VitrineExplorar {
  areas: AreaExplorar[];
  destaques: ReferenciaItem[];
  recomendados: ReferenciaItem[];
  novidades: ReferenciaItem[];
}

/** Tipos de resultado da busca (A55). */
export type TipoResultadoBusca = 'audio' | 'video' | 'texto' | 'ebook' | 'ferramenta' | 'serie' | 'aula' | 'jornada' | 'retiro';
export type OrdemBusca = 'relevancia' | 'recentes' | 'alfabetica';

export interface ConsultaBusca {
  termo: string;
  tipos?: TipoResultadoBusca[];
  ordem?: OrdemBusca;
}

export interface ResultadoBusca {
  tipo: TipoResultadoBusca;
  id: Id;
  titulo: string;
  descricao: string;
  /** Onde o resultado está: nome da série, jornada ou categoria. */
  contexto: string | null;
  relevancia: number;
  data: DataCivil;
  conteudoId: Id | null;
  jornadaId: Id | null;
  etapaId: Id | null;
}
