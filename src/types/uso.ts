/**
 * Uso do assinante (MODELO_DE_DADOS, seção Uso). Distribuição e consumo são registros
 * diferentes: receber um conteúdo não é o mesmo que ouvi-lo (RN-04).
 */
import type { DataCivil, DataISO, Id } from './comum';
import type { VinculoRegistro } from './pessoal';
import type { EspacoDistribuicao, TipoPratica } from './conteudo';

export type RegraDistribuicao = 'data_especifica' | 'calendario' | 'sazonal' | 'atemporal' | 'sem_inedito';

/** Único por assinante + data + espaço (RN-04.9). */
export interface Distribuicao {
  assinanteId: Id;
  data: DataCivil;
  espaco: EspacoDistribuicao;
  /** Null quando não havia conteúdo inédito elegível (RN-04.10). */
  conteudoId: Id | null;
  regra: RegraDistribuicao;
  criadaEm: DataISO;
  /** Versão do arquivo entregue: trocar o arquivo depois não reescreve o que a pessoa recebeu. */
  midiaVersao?: number | null;
  /**
   * Quem criou o registro: a abertura da tela Hoje, o processamento diário ou a semente da
   * demonstração. Reprodução voluntária nunca cria distribuição (RN-04.7).
   */
  origem?: 'acesso' | 'processamento' | 'semente';
  /** Versão da configuração do motor usada na decisão (RN-16.2). */
  configuracaoVersao?: number;
}

export interface ProgressoConteudo {
  conteudoId: Id;
  posicaoSegundos: number;
  duracaoSegundos: number;
  iniciadoEm: DataISO;
  atualizadoEm: DataISO;
  /** Preenchido pela regra de conclusão (DT-043), nunca só por abrir a página. */
  concluidoEm: DataISO | null;
  /** PDF e e-book: última página aberta pelos botões do leitor. */
  paginaAtual?: number | null;
  /** Texto: fração lida (0 a 1), para voltar ao mesmo ponto. */
  fracaoLeitura?: number | null;
}

/** Favoritos numa lista única para conteúdos e coleções (DT-045). */
export type TipoFavorito = 'conteudo' | 'jornada' | 'modelo';

/**
 * Participação numa série, Travessia, retiro ou treinamento. A conclusão de uma etapa é
 * própria daquela jornada: o mesmo conteúdo em outra jornada não conclui a etapa de lá.
 */
export interface ParticipacaoJornada {
  jornadaId: Id;
  iniciadaEm: DataISO;
  atualizadoEm: DataISO;
  /** Última etapa aberta, para "continuar de onde parei". */
  ultimaEtapaId: Id | null;
  /** Etapa e quando foi concluída por toque explícito. */
  etapasConcluidas: Record<Id, DataISO>;
  concluidaEm: DataISO | null;
}

/** Anotação pessoal de uma aula. Privada: nunca vai para administração ou diagnósticos. */
/** Anotação de aula. Desde o PROMPT 07 é um registro do diário (tipo `aula`), sem armazenamento próprio. */
export interface AnotacaoAula {
  etapaId: Id;
  texto: string;
  atualizadoEm: DataISO;
  /** Coleção e aula de origem, guardadas como foram vistas. */
  vinculo?: VinculoRegistro;
}

/**
 * Ocorrência técnica para diagnóstico futuro pelo ADM Master (PROMPT 06, seção 32).
 * Só identificadores e códigos: nunca anotações, diário ou registros emocionais.
 */
export type TipoOcorrenciaTecnica = 'falha_reproducao' | 'arquivo_indisponivel' | 'falha_download' | 'acesso_fora_do_plano' | 'falha_carregamento' | 'falha_salvamento_local' | 'armazenamento_indisponivel';

export interface OcorrenciaTecnica {
  tipo: TipoOcorrenciaTecnica;
  assinanteId: Id;
  planoId: Id | null;
  conteudoId: Id | null;
  jornadaId: Id | null;
  /** Código curto, sem texto livre do assinante. */
  codigo: string;
  online: boolean;
  ocorridaEm: DataISO;
}

export interface PraticaRealizada {
  tipo: TipoPratica;
  conteudoId: Id;
  data: DataCivil;
  realizadaEm: DataISO;
}

/** Registro emocional. Privado do titular (RN-05). */
export type Humor = 'muito_triste' | 'triste' | 'regular' | 'bem' | 'muito_bem';

export interface RegistroHumor {
  data: DataCivil;
  humor: Humor;
  registradoEm: DataISO;
}

export type SituacaoDownload = 'baixando' | 'concluido' | 'interrompido' | 'falha';

/** Metadados do download. O arquivo fica só no aparelho. */
export interface DownloadConteudo {
  conteudoId: Id;
  situacao: SituacaoDownload;
  bytes: number;
  baixadoEm: DataISO | null;
}
