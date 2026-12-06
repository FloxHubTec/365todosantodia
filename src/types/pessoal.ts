/**
 * PROMPT 07: Meu Diário e Meu Planner. Três classes de dados, nunca misturadas
 * (MATRIZ_DE_CONTEUDOS seção 10):
 * 1. Editorial, gerido pela administração: perguntas do dia, modelos, categorias de metas.
 * 2. Pessoal e privado do titular (RN-05): registros do diário, humor, tarefas, metas,
 *    hábitos, lembretes, observações. Nunca aparece em administração, relatórios ou logs.
 * 3. Técnico, sem conteúdo: estado do armazenamento, fila de sincronização, ocorrências.
 */
import type { DataCivil, DataISO, Id } from './comum';
import type { StatusEditorial } from './conteudo';

/* ---------- 1. Editorial ---------- */

/** Como a pergunta chega à pessoa (PROMPT 07, seção 7). Ordem de prioridade no motor. */
export type ModoPergunta = 'data_especifica' | 'calendario' | 'jornada' | 'tematica' | 'atemporal';

export interface PerguntaDiario {
  id: Id;
  titulo: string | null;
  texto: string;
  descricao: string | null;
  categoriaId: Id;
  modo: ModoPergunta;
  /** `data_especifica`: o dia exato. */
  dataReferencia: DataCivil | null;
  /** `tematica`: período em que vale (ex.: Advento). */
  janela: { nome: string; inicio: DataCivil; fim: DataCivil } | null;
  /** `jornada`: aparece para quem participa da coleção. */
  jornadaId: Id | null;
  autorId: Id | null;
  statusEditorial: StatusEditorial;
  publicarEm: DataISO | null;
  planosAutorizados: Id[];
  materiais: Id[];
  demonstrativo: boolean;
}

export interface CategoriaPergunta {
  id: Id;
  nome: string;
}

/** Calendário editorial das perguntas: um dia, uma pergunta (programada pela administração). */
export interface ProgramacaoPergunta {
  data: DataCivil;
  perguntaId: Id;
}

/**
 * A pergunta entregue à pessoa num dia. Gravada para ficar estável: recarregar a página não
 * troca a pergunta, e a resposta guarda o texto exibido (seção 7).
 */
export interface AtribuicaoPergunta {
  data: DataCivil;
  perguntaId: Id;
  texto: string;
  regra: ModoPergunta;
  atribuidaEm: DataISO;
}

export type TipoModeloPlanner = 'semana' | 'mes' | 'reflexao' | 'checklist' | 'metas' | 'habitos';

/** Modelo opcional oferecido pela administração. Usar cria uma cópia pessoal independente. */
export interface ModeloPlanner {
  id: Id;
  tipo: TipoModeloPlanner;
  titulo: string;
  descricao: string;
  itens: string[];
  /** Para `metas`: categoria sugerida. */
  categoriaMeta: string | null;
  statusEditorial: StatusEditorial;
  publicarEm: DataISO | null;
  versao: number;
  demonstrativo: boolean;
}

/* ---------- 2. Pessoal e privado ---------- */

export type TipoRegistroDiario = 'pergunta' | 'livre' | 'jornada' | 'aula' | 'gratidao';

/** Contexto de origem guardado como foi visto, para não mudar se o editorial mudar depois. */
export interface VinculoRegistro {
  jornadaId: Id | null;
  etapaId: Id | null;
  conteudoId: Id | null;
  titulo: string;
  rota: string | null;
}

export interface RegistroDiario {
  id: Id;
  tipo: TipoRegistroDiario;
  titulo: string | null;
  texto: string;
  /** Dia a que o registro se refere. Vários registros no mesmo dia são permitidos. */
  data: DataCivil;
  pergunta: { id: Id; texto: string } | null;
  vinculo: VinculoRegistro | null;
  criadoEm: DataISO;
  atualizadoEm: DataISO;
}

/** Rascunho guardado sozinho enquanto a pessoa escreve. Fica só no aparelho. */
export interface RascunhoDiario {
  chave: string;
  registroId: Id | null;
  tipo: TipoRegistroDiario;
  titulo: string;
  texto: string;
  data: DataCivil;
  pergunta: RegistroDiario['pergunta'];
  vinculo: VinculoRegistro | null;
  atualizadoEm: DataISO;
}

export type StatusTarefa = 'pendente' | 'concluida' | 'reprogramada' | 'cancelada';
export type Recorrencia = 'nenhuma' | 'diaria' | 'semanal' | 'mensal';

export interface Tarefa {
  id: Id;
  tipo: 'tarefa' | 'compromisso';
  titulo: string;
  descricao: string | null;
  data: DataCivil | null;
  horario: string | null;
  prioridade: boolean;
  /** Ordem manual entre as prioridades e as demais tarefas do dia. */
  ordem: number;
  categoria: string | null;
  status: StatusTarefa;
  recorrencia: Recorrencia;
  /** Recorrentes: dias em que a ocorrência foi marcada como realizada. */
  ocorrenciasConcluidas: Record<DataCivil, DataISO>;
  /** Data original quando a tarefa foi reprogramada. */
  dataOriginal: DataCivil | null;
  origem: VinculoRegistro | null;
  criadaEm: DataISO;
  atualizadaEm: DataISO;
  concluidaEm: DataISO | null;
}

export type StatusMeta = 'ativa' | 'pausada' | 'concluida' | 'arquivada';

export interface EtapaMeta {
  id: Id;
  titulo: string;
  concluidaEm: DataISO | null;
}

export interface Meta {
  id: Id;
  titulo: string;
  descricao: string | null;
  categoria: string;
  inicio: DataCivil;
  prazo: DataCivil | null;
  /** Etapas: progresso pelas etapas concluídas. Manual: a pessoa informa (0 a 100). */
  acompanhamento: 'etapas' | 'manual';
  etapas: EtapaMeta[];
  progressoManual: number;
  status: StatusMeta;
  origem: VinculoRegistro | null;
  criadaEm: DataISO;
  atualizadaEm: DataISO;
  concluidaEm: DataISO | null;
}

/** Diária: todos os dias. Dias: dias da semana escolhidos. Semanal: algumas vezes por semana, em qualquer dia. */
export type FrequenciaHabito = 'diaria' | 'dias' | 'semanal';

export interface Habito {
  id: Id;
  titulo: string;
  descricao: string | null;
  frequencia: FrequenciaHabito;
  /** 0 = domingo. Usado em `dias`. */
  diasSemana: number[];
  /** Usado em `semanal`. */
  vezesPorSemana: number;
  horario: string | null;
  inicio: DataCivil;
  status: 'ativo' | 'pausado';
  /** Dias em que a pessoa registrou o hábito. Corrigir é desmarcar o dia. */
  registros: DataCivil[];
  pausas: Array<{ de: DataCivil; ate: DataCivil | null }>;
  criadoEm: DataISO;
  atualizadoEm: DataISO;
}

export type TipoLembrete = 'tarefa' | 'compromisso' | 'habito' | 'meta' | 'oracao' | 'pessoal';
export type RecorrenciaLembrete = 'nenhuma' | 'diaria' | 'semanal';

export interface Lembrete {
  id: Id;
  titulo: string;
  tipo: TipoLembrete;
  /** Sem recorrência: o dia. Semanal: o dia da semana vem desta data. */
  data: DataCivil;
  horario: string;
  recorrencia: RecorrenciaLembrete;
  ativo: boolean;
  criadoEm: DataISO;
  atualizadoEm: DataISO;
}

/** Espaço livre de observações de um dia do planner. */
export interface ObservacaoDia {
  id: DataCivil;
  texto: string;
  atualizadoEm: DataISO;
}

/* ---------- 3. Técnico ---------- */

/** Estado técnico para o suporte (PROMPT 14). Nenhum texto pessoal. */
export interface EstadoTecnicoLocal {
  armazenamentoDisponivel: boolean;
  operacoesPendentes: number;
  online: boolean;
  versaoAplicacao: string;
  verificadoEm: DataISO;
}
