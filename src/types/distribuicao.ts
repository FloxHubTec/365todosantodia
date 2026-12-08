/**
 * Motor de distribuição (PROMPT 11, seções 2 a 10; RN-04 e RN-16). Configuração versionada,
 * avaliação explicada de cada conteúdo e registro das execuções do processamento diário.
 * Distribuição, reprodução e publicação são registros diferentes (seção 4).
 */
import type { DataCivil, DataISO, Id } from './comum';
import type { EspacoDistribuicao } from './conteudo';
import type { RegraDistribuicao } from './uso';

/** Híbrido: calendário editorial e histórico individual (RN-04.11). */
export type ModoDistribuicao = 'hibrido' | 'calendario' | 'historico';
/** Entre inéditos do mesmo passo: do mais antigo ao mais novo, ou ordem própria de cada pessoa. */
export type OrdemReutilizacao = 'mais_antigo' | 'variado';

export interface ConfiguracaoDistribuicao {
  versao: number;
  modo: ModoDistribuicao;
  ordem: OrdemReutilizacao;
  /** Com menos inéditos do que isto, a pessoa aparece como perto de esgotar o acervo. */
  alertaDias: number;
  /** Janela das projeções de cobertura e das datas sem programação. */
  horizonteDias: number;
  alteradaEm: DataISO;
  alteradaPor: string;
  motivo: string | null;
}

/** Por que um conteúdo não entra para uma pessoa numa data (simulador, seção 10). */
export type MotivoExclusao =
  | 'nao_publicado'
  | 'publicacao_futura'
  | 'vencido'
  | 'indisponivel'
  | 'fora_do_espaco'
  | 'plano'
  | 'ja_recebido'
  | 'outra_data'
  | 'fora_da_janela'
  | 'nao_reutilizavel'
  | 'sequencial'
  | 'fora_do_modo'
  | 'fora_do_filtro';

export interface ConteudoAvaliado {
  conteudoId: Id;
  /** Vazio: elegível. */
  motivos: MotivoExclusao[];
  /** Passo da ordem de decisão em que o conteúdo se encaixa, quando elegível. */
  passo: Exclude<RegraDistribuicao, 'sem_inedito'> | null;
}

/** Uma rodada do processamento diário demonstrativo (seção 6). */
export interface ExecucaoDistribuicao {
  id: Id;
  data: DataCivil;
  espaco: EspacoDistribuicao;
  iniciadaEm: DataISO;
  por: string;
  configuracaoVersao: number;
  /** Assinantes com acesso ao conteúdo na data. */
  elegiveis: number;
  /** Distribuições novas com conteúdo. */
  criadas: number;
  /** Distribuições novas sem conteúdo inédito elegível (RN-04.10). */
  semConteudo: number;
  /** Já havia distribuição para a mesma pessoa, data e espaço: nada foi criado de novo (RN-04.9). */
  duplicidadesImpedidas: number;
}
