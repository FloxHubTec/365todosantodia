/**
 * Uso do assinante (MODELO_DE_DADOS, seção Uso). Distribuição e consumo são registros
 * diferentes: receber um conteúdo não é o mesmo que ouvi-lo (RN-04).
 */
import type { DataCivil, DataISO, Id } from './comum';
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
}

export interface ProgressoConteudo {
  conteudoId: Id;
  posicaoSegundos: number;
  duracaoSegundos: number;
  iniciadoEm: DataISO;
  atualizadoEm: DataISO;
  /** Preenchido pela regra de conclusão (DT-043), nunca só por abrir a página. */
  concluidoEm: DataISO | null;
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
