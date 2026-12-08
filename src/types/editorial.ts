/**
 * Base editorial compartilhada (PROMPT 10 e diretriz de gestão integral). Uma só base para o
 * aplicativo, a Administração 365 e o ADM Master: o que a equipe cadastra aparece no app pelas
 * mesmas leituras. Fase 1: sementes de demonstração mais as alterações gravadas no aparelho.
 * Fase 2: servidor e armazenamento definitivo, mesmo contrato.
 */
import type { DataCivil, DataISO, Id } from './comum';
import type { ArquivoMidia, Autor, Categoria, Conteudo, EvangelhoDoDia, Jornada, VitrineExplorar } from './conteudo';
import type { CategoriaPergunta, ModeloPlanner, PerguntaDiario, ProgramacaoPergunta } from './pessoal';

/** Canal oficial da "Ajuda com o aplicativo" (suporte técnico). */
export interface CanalSuporte {
  tipo: 'whatsapp' | 'email' | 'telefone';
  rotulo: string;
  /** Endereço do link (https://wa.me/, mailto: ou tel:). */
  endereco: string;
  horario?: string;
}

/** Programação editorial do áudio do dia (RN-04, passo 3): um conteúdo numa data. */
export interface ProgramacaoAudio {
  data: DataCivil;
  espaco: 'audio_do_dia';
  conteudoId: Id;
}

export interface BaseEditorial {
  conteudos: Conteudo[];
  jornadas: Jornada[];
  categorias: Categoria[];
  autores: Autor[];
  midias: ArquivoMidia[];
  evangelhos: EvangelhoDoDia[];
  mensagens: string[];
  perguntas: PerguntaDiario[];
  categoriasPergunta: CategoriaPergunta[];
  programacaoPerguntas: ProgramacaoPergunta[];
  modelos: ModeloPlanner[];
  categoriasMeta: string[];
  vitrine: VitrineExplorar;
  calendarioAudio: ProgramacaoAudio[];
  canaisSuporte: CanalSuporte[];
  /** Última alteração feita pela equipe, por item (`tipo:id`). Sementes não têm. */
  atualizacoes: Record<string, { em: DataISO; por: string }>;
}

export type TipoItemEditorial =
  | 'conteudo'
  | 'jornada'
  | 'categoria'
  | 'autor'
  | 'midia'
  | 'evangelho'
  | 'mensagens'
  | 'pergunta'
  | 'categoria_pergunta'
  | 'programacao_pergunta'
  | 'modelo'
  | 'categorias_meta'
  | 'vitrine'
  | 'calendario_audio'
  | 'canais';

/** Quem fez a alteração. Sem dados pessoais além do nome de trabalho. */
export interface AutorEditorial {
  id: Id;
  nome: string;
  perfil: 'administrador' | 'master';
}

/** Linha do histórico editorial. Preparação dos eventos da auditoria (PROMPT 14). */
export interface AlteracaoEditorial {
  id: Id;
  em: DataISO;
  tipo: TipoItemEditorial;
  itemId: Id;
  /** Por exemplo: criar, editar, publicar, programar, despublicar, arquivar, restaurar, substituir_arquivo. */
  acao: string;
  resumo: string;
  autor: AutorEditorial;
  /** Versão do item depois da alteração, quando ele é versionado. */
  versao: number | null;
}

/** Versão anterior preservada: substituir o material não apaga o que já foi distribuído. */
export interface VersaoEditorial<T> {
  versao: number;
  em: DataISO;
  autorNome: string;
  resumo: string;
  dados: T;
}

/** Arquivo enviado pela equipe, guardado neste aparelho na Fase 1. */
export interface ArquivoEnviado {
  nome: string;
  tipo: string;
  tamanhoBytes: number;
  conteudo: ArrayBuffer;
}
