/**
 * Administração 365 (PROMPT 09): CRM, suporte técnico, gestão de acessos e registros
 * administrativos. Nenhum destes tipos carrega diário, humor, gratidão, metas, tarefas,
 * anotações, senhas ou dados de cartão (PROMPT 09, seção 35).
 */
import type { DataISO, Id } from './comum';
import type { ModuloChave } from './permissoes';
import type { Assinatura, EventoAssinatura, Pagamento, Plano, SituacaoAssinatura } from './assinatura';
import type { Assinante, SituacaoUsuario } from './identidade';

/** Quem fez a operação. Nome guardado para o histórico continuar legível. */
export interface AutorAdministrativo {
  id: Id;
  nome: string;
}

/* Suporte técnico (seções 27 a 31) */

export type StatusChamado =
  | 'aberto'
  | 'em_atendimento'
  | 'aguardando_informacoes'
  | 'encaminhado_floxhub'
  | 'em_analise_tecnica'
  | 'resolvido'
  | 'encerrado'
  | 'reaberto';

/** Só assuntos técnicos e de uso. Acolhimento é "Preciso de uma Pausa", nunca chamado. */
export type CategoriaChamado =
  | 'cadastro'
  | 'login'
  | 'recuperacao_acesso'
  | 'assinatura'
  | 'pagamento'
  | 'audio'
  | 'video'
  | 'ebook'
  | 'diario'
  | 'planner'
  | 'downloads'
  | 'instalacao'
  | 'acessibilidade'
  | 'navegacao'
  | 'outros';

export type PrioridadeChamado = 'baixa' | 'normal' | 'alta';

/** Aberto pelo próprio assinante no aplicativo ou registrado pela equipe a pedido dele. */
export type CanalChamado = 'aplicativo' | 'equipe';

/** Primeiro nível: equipe 365. Segundo: suporte tecnológico FloxHub. */
export type NivelSuporte = 'primeiro_nivel' | 'floxhub';

export type TipoInteracaoChamado = 'abertura' | 'mensagem' | 'nota_interna' | 'status' | 'atribuicao' | 'encaminhamento' | 'registro_tecnico';

/** Registro técnico da FloxHub no chamado (PROMPT 14, seção 15). Nunca visível à pessoa. */
export type CategoriaRegistroTecnico = 'classificacao' | 'analise' | 'evento' | 'correcao';

export interface InteracaoChamado {
  id: Id;
  em: DataISO;
  tipo: TipoInteracaoChamado;
  autor: { papel: 'assinante' | 'equipe_365' | 'floxhub'; id: Id; nome: string };
  texto: string | null;
  statusDe?: StatusChamado;
  statusPara?: StatusChamado;
  /** Visível ao assinante em "Meus pedidos de ajuda". Notas internas nunca são. */
  publica: boolean;
}

/**
 * Informações técnicas minimizadas enviadas pelo aparelho na abertura (seção 32). São o que o
 * aparelho informou naquele momento, não o estado atual nem uma verificação do servidor.
 */
export interface ContextoTecnico {
  versaoAplicativo: string;
  navegador: string;
  dispositivo: 'celular' | 'tablet' | 'computador';
  online: boolean;
  armazenamento: 'disponivel' | 'indisponivel' | 'desconhecido';
  reportadoEm: DataISO;
  /** PROMPT 15: só o que o navegador informa; ausente em pedidos antigos. */
  aplicativo?: {
    instalado: boolean;
    serviceWorker: 'ativo' | 'inativo' | 'indisponivel';
    versaoCache: string | null;
    downloads: number;
    bytesDownloads: number;
    espacoUsadoBytes: number | null;
    pendentesSincronizacao: number;
  };
}

export interface Chamado {
  id: Id;
  /** Número exibido para pessoas, por exemplo CH-000123. */
  numero: string;
  assinanteId: Id;
  assunto: string;
  descricao: string;
  categoria: CategoriaChamado;
  canal: CanalChamado;
  prioridade: PrioridadeChamado;
  status: StatusChamado;
  nivel: NivelSuporte;
  responsavel: AutorAdministrativo | null;
  abertoEm: DataISO;
  atualizadoEm: DataISO;
  resolvidoEm: DataISO | null;
  encerradoEm: DataISO | null;
  /** Só cresce: nenhuma interação é apagada (seção 29). */
  historico: InteracaoChamado[];
  contextoTecnico: ContextoTecnico | null;
  /**
   * Módulo do painel ao qual o pedido se refere, classificado pela equipe no atendimento.
   * Null em pedidos antigos ou ainda não classificados (PD-170).
   */
  moduloAfetado: ModuloChave | null;
  /** Administrador que registrou o pedido a pedido da pessoa (canal `equipe`). Null no aplicativo. */
  abertoPor: AutorAdministrativo | null;
}

/** Uma mudança no chamado. Cada uma vira uma linha do histórico, que nunca é apagado. */
export type MudancaChamado = { autor: InteracaoChamado['autor'] } & (
  | { tipo: 'mensagem'; texto: string }
  | { tipo: 'nota_interna'; texto: string }
  | { tipo: 'status'; para: StatusChamado; texto?: string }
  | { tipo: 'atribuicao'; responsavel: AutorAdministrativo | null }
  | { tipo: 'encaminhamento'; texto: string }
  | { tipo: 'prioridade'; prioridade: PrioridadeChamado }
  | { tipo: 'registro_tecnico'; categoria: CategoriaRegistroTecnico; texto: string }
  | { tipo: 'modulo'; modulo: ModuloChave | null }
);

/* CRM: etiquetas, segmentos e observações (seções 16 e 17) */

/**
 * Etiqueta manual, aplicada pela equipe. As calculadas (novo assinante, renovação próxima e
 * outras) vêm das regras em utils/crm e não são guardadas. Nunca classificam emoção, saúde,
 * fé, diário ou vulnerabilidade.
 */
export interface Etiqueta {
  id: Id;
  nome: string;
  descricao: string;
  criadaEm: DataISO;
  criadaPor: AutorAdministrativo;
  ativa: boolean;
}

export interface AtribuicaoEtiqueta {
  assinanteId: Id;
  etiquetaId: Id;
  em: DataISO;
  por: AutorAdministrativo;
}

/** Janela de vencimento, em dias a partir de hoje. */
export type JanelaVencimento = 0 | 7 | 15 | 30 | 60 | 90;

/** Critérios do CRM (seção 13). Os mesmos alimentam lista, indicador, segmento e exportação. */
export interface CriteriosCRM {
  busca?: string;
  planoId?: Id;
  situacao?: SituacaoAssinatura | 'sem_assinatura';
  cadastroDe?: string;
  cadastroAte?: string;
  contratacaoDe?: string;
  contratacaoAte?: string;
  vencimentoDe?: string;
  vencimentoAte?: string;
  venceEmDias?: JanelaVencimento;
  /** Último acesso conhecido: nos últimos N dias, ou "sem acesso nos últimos 30 dias". */
  acesso?: 'ultimos_7' | 'ultimos_30' | 'sem_acesso_30';
  renovacao?: 'realizada' | 'pendente';
  cancelamento?: boolean;
  reativacao?: boolean;
  segmentoId?: Id;
  etiquetaId?: Id;
  atendimento?: 'em_andamento' | 'sem_chamado_aberto';
  comunicacoes?: 'aceita' | 'nao_aceita';
}

export interface Segmento {
  id: Id;
  nome: string;
  descricao: string;
  /** Dinâmico: recalculado pelos critérios. Estático: lista fixa de pessoas escolhidas. */
  tipo: 'dinamico' | 'estatico';
  criterios: CriteriosCRM;
  membros: Id[];
  criadoEm: DataISO;
  criadoPor: AutorAdministrativo;
  atualizadoEm: DataISO;
}

export type CategoriaObservacao = 'atendimento' | 'relacionamento' | 'assinatura' | 'acesso' | 'outros';

/** Registro operacional da equipe. Não é diário do assinante nem lugar para dado íntimo. */
export interface ObservacaoAdministrativa {
  id: Id;
  assinanteId: Id;
  texto: string;
  categoria: CategoriaObservacao;
  /** Atendimento 365 e FloxHub, ou só FloxHub (suporte tecnológico). */
  visibilidade: 'equipe' | 'floxhub';
  autor: AutorAdministrativo;
  criadaEm: DataISO;
  alteradaEm: DataISO;
  /** Textos anteriores, preservados para a auditoria futura. */
  versoes: Array<{ texto: string; alteradaEm: DataISO; autorNome: string }>;
}

/* Gestão de acessos (seção 22) */

export type TipoAcaoAcesso = 'liberacao_excepcional' | 'suspensao' | 'restabelecimento' | 'ajuste_vigencia' | 'correcao_situacao';

/** Ação excepcional com justificativa. Não cria pagamento nem receita. */
export interface AcaoAcesso {
  id: Id;
  assinanteId: Id;
  tipo: TipoAcaoAcesso;
  justificativa: string;
  autor: AutorAdministrativo;
  em: DataISO;
  antes: { situacao: SituacaoAssinatura | null; vencimento: DataISO | null };
  depois: { situacao: SituacaoAssinatura; vencimento: DataISO };
}

/* Registros administrativos (preparação da auditoria, PROMPT 14) */

/** Linha do registro de operações. Sem conteúdo pessoal: só o que foi feito, por quem e em quê. */
export interface RegistroAdministrativo {
  id: Id;
  em: DataISO;
  autor: AutorAdministrativo & { perfil: 'administrador' | 'master' };
  modulo: ModuloChave;
  acao: string;
  alvo: { tipo: 'assinante' | 'plano' | 'chamado' | 'segmento' | 'etiqueta' | 'observacao' | 'relatorio' | 'exportacao' | 'administrador' | 'distribuicao' | 'configuracao' | 'automacao' | 'modelo' | 'canal' | 'notificacao' | 'venda' | 'cobranca' | 'reembolso' | 'cupom' | 'ajuste' | 'saque' | 'regra_split' | 'beneficiario' | 'integracao' | 'funcao' | 'sessao_suporte' | 'rota'; id: Id | null; rotulo: string };
  detalhe: string;
}

/* Catálogo de planos com versões (seções 18 a 20) */

/** Versão encerrada de um plano. Assinaturas contratadas nela guardam as próprias condições. */
export interface VersaoPlano {
  versao: number;
  plano: Plano;
  vigenteDesde: DataISO;
  vigenteAte: DataISO;
  alteradaPor: string;
}

export interface PlanoCatalogo {
  /** Versão comercializada agora (ou a última, se o plano estiver inativo ou arquivado). */
  atual: Plano;
  /** Nova versão já aprovada, que entra em vigor na data marcada. */
  futura: { plano: Plano; aPartirDe: DataISO; alteradaPor: string } | null;
  versoes: VersaoPlano[];
}

/** Item do acervo que pode ser vinculado a planos (seção 19). */
export interface ItemVinculavel {
  id: Id;
  tipo: 'conteudo' | 'jornada';
  titulo: string;
  /** Rótulo do formato: série, curso, retiro, e-book, aula e outros. */
  formato: string;
  planosAutorizados: Id[];
  /** Liberado por datas ou etapas (programação), além do plano. */
  programado: boolean;
  /** Definição comercial ainda não aprovada: não pode ser alterado aqui (PD-136). */
  bloqueado: boolean;
}

/* Base usada nos cálculos administrativos (utils/crm e utils/indicadores) */

/** Uma linha do CRM: a conta, a assinatura vigente e o que a equipe pode consultar. */
export interface RegistroCRM {
  assinante: Assinante;
  email: string;
  telefone: string;
  cadastradoEm: DataISO;
  situacaoConta: SituacaoUsuario;
  assinatura: Assinatura | null;
  plano: Plano | null;
  ultimoAcessoEm: DataISO | null;
  aceitaComunicacoes: boolean;
}

/** Fotografia da base usada nos cálculos. Fase 2: consultas agregadas no servidor. */
export interface BaseAdministrativa {
  registros: RegistroCRM[];
  planos: Plano[];
  eventos: EventoAssinatura[];
  pagamentos: Pagamento[];
  chamados: Chamado[];
  etiquetas: Etiqueta[];
  atribuicoes: AtribuicaoEtiqueta[];
  segmentos: Segmento[];
  acoesAcesso: AcaoAcesso[];
}
