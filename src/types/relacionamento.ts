/**
 * Automações e relacionamento (PROMPT 11, seções 12 a 21). Fase 1: nada sai do aparelho. O canal
 * do aplicativo gera avisos na central do assinante; e-mail e WhatsApp são só simulados.
 * Nenhum registro aqui guarda diário, humor, tarefas pessoais ou inferência sensível.
 */
import type { DataISO, Id } from './comum';

export type CanalComunicacao = 'app' | 'email' | 'whatsapp';
export type GrupoGatilho = 'boas_vindas' | 'conteudo' | 'renovacao' | 'financeiro' | 'avulso';
/** Seção 21: avisos da conta, notificações pedidas, lembretes pessoais e comunicação comercial opcional. */
export type NaturezaComunicacao = 'operacional' | 'solicitada' | 'lembrete' | 'comercial';

export type GatilhoAutomacao =
  | 'conta_criada'
  | 'assinatura_confirmada'
  | 'acesso_liberado'
  | 'retorno_assinante'
  | 'orientacao_instalacao'
  | 'apresentacao_funcionalidades'
  | 'primeiro_acesso'
  | 'ajuda_aplicativo'
  | 'novo_audio_diario'
  | 'nova_aula'
  | 'novo_ebook'
  | 'jornada_etapa'
  | 'retiro_aberto'
  | 'homilia_dominical'
  | 'conteudo_programado'
  | 'lembrete_autorizado'
  | 'vencimento_proximo'
  | 'renovacao_disponivel'
  | 'pagamento_pendente'
  | 'assinatura_expirada'
  | 'reativacao'
  | 'renovacao_confirmada'
  | 'cobranca_criada'
  | 'pagamento_confirmado'
  | 'pagamento_recusado'
  | 'pix_expirado'
  | 'cancelamento'
  | 'reembolso'
  | 'assinatura_atualizada'
  | 'envio_avulso';

export type StatusAutomacao = 'rascunho' | 'ativa' | 'pausada' | 'desativada' | 'arquivada';
/** Uma vez por evento (padrão) ou repetição para lembretes autorizados. */
export type FrequenciaAutomacao = 'uma_vez' | 'diaria' | 'semanal';

export interface Automacao {
  id: Id;
  nome: string;
  descricao: string;
  objetivo: string;
  gatilho: GatilhoAutomacao;
  /** Dias em relação ao vencimento (negativo: antes; positivo: depois). Só nos gatilhos com prazo. */
  prazoDias: number | null;
  /** Público além do gatilho: todas as pessoas do evento ou só as de um segmento do CRM. */
  segmentoId: Id | null;
  canal: CanalComunicacao;
  modeloId: Id;
  /** Horas entre o evento e o envio. */
  atrasoHoras: number;
  frequencia: FrequenciaAutomacao;
  /** Janela permitida, horário de Recife (HH:MM). */
  horarioInicio: string;
  horarioFim: string;
  status: StatusAutomacao;
  responsavel: string;
  versao: number;
  atualizadaEm: DataISO;
  atualizadaPor: string;
  /** Envio avulso (B35): quando sai. */
  programadaPara?: DataISO | null;
  /** Envio avulso: comunicado da conta ou comunicação comercial opcional (seção 21). */
  natureza?: NaturezaComunicacao | null;
  /** Envio avulso: tela do aplicativo aberta pelo aviso. Sem valor, a do gatilho. */
  destino?: string | null;
  /** Desde quando responde a eventos. Não dispara para o que aconteceu antes (RN-16.9). */
  ativadaEm: DataISO | null;
}

export type StatusModelo = 'rascunho' | 'ativo' | 'inativo' | 'arquivado';

/* Modelo no WhatsApp (Meta). Só vale para o canal whatsapp. */

export type CategoriaModeloMeta = 'marketing' | 'utilidade' | 'autenticacao';

/** Situação do modelo na Meta. O webhook da Meta é a fonte em produção. */
export type SituacaoModeloMeta = 'nao_enviado' | 'em_analise' | 'aprovado' | 'recusado' | 'pausado' | 'desativado';

export type QualidadeModeloMeta = 'pendente' | 'alta' | 'media' | 'baixa';

export type TipoBotaoMeta = 'resposta_rapida' | 'url' | 'telefone';

/** Formato dos parâmetros aceito pelo modelo criado no WhatsApp Manager. */
export type FormatoParametrosMeta = 'posicional' | 'nomeado';

export interface BotaoModeloMeta {
  tipo: TipoBotaoMeta;
  texto: string;
  /** URL ou telefone, quando o tipo exige. */
  valor: string;
}

/**
 * O modelo como ele existe no WhatsApp da Meta: nome, idioma, categoria, componentes e
 * situação de aprovação. O texto do corpo continua em `ModeloMensagem.texto`.
 */
export interface ModeloWhatsAppMeta {
  /** Nome na Meta: só minúsculas, números e sublinhado, único por idioma. */
  nome: string;
  idioma: string;
  categoria: CategoriaModeloMeta;
  formatoParametros: FormatoParametrosMeta;
  cabecalho: string;
  rodape: string;
  botoes: BotaoModeloMeta[];
  situacao: SituacaoModeloMeta;
  qualidade: QualidadeModeloMeta;
  motivoRecusa: string | null;
  idMeta: string | null;
  atualizadoEm: DataISO | null;
}

/** Mensagem reutilizável com variáveis autorizadas entre chaves duplas, por exemplo {{primeiro_nome}}. */
export interface ModeloMensagem {
  id: Id;
  nome: string;
  categoria: GrupoGatilho;
  canal: CanalComunicacao;
  /** Título do aviso no aplicativo ou assunto do e-mail. O WhatsApp não usa. */
  titulo: string;
  texto: string;
  status: StatusModelo;
  versao: number;
  atualizadoEm: DataISO;
  atualizadoPor: string;
  /** Só no canal whatsapp: o modelo correspondente na Meta. */
  meta?: ModeloWhatsAppMeta;
}

export interface VersaoRelacionamento<T> {
  versao: number;
  dados: T;
  em: DataISO;
  por: string;
}

/** Configuração de cada canal (seção 17). E-mail e WhatsApp não têm provedor na Fase 1. */
export interface ConfiguracaoCanal {
  id: CanalComunicacao;
  nome: string;
  status: 'ativo' | 'simulacao' | 'inativo';
  /** Como a mensagem se identifica. */
  remetente: string;
  horarioInicio: string;
  horarioFim: string;
  /** Mensagens não operacionais por pessoa e por dia. */
  limiteDiario: number;
  maxTentativas: number;
  intervaloMinutos: number;
  /** Só na demonstração: força falha temporária para mostrar novas tentativas. */
  simularFalha: boolean;
  atualizadoEm: DataISO;
  atualizadoPor: string;
}

export type StatusExecucao = 'programado' | 'pendente' | 'em_processamento' | 'executado_simulacao' | 'executado' | 'falhou' | 'cancelado' | 'ignorado' | 'duplicidade_impedida';

/** O que disparou a automação. Só referências: nenhum dado íntimo. */
export interface EventoAutomacao {
  gatilho: GatilhoAutomacao;
  /** Identifica o evento: contratação, pagamento, vencimento e prazo, data do áudio. */
  referencia: string;
  em: DataISO;
  conteudoId?: Id | null;
  pagamentoId?: Id | null;
  /** Vencimento que valia quando o aviso foi programado: se mudar, a assinatura foi renovada. */
  vencimento?: DataISO | null;
  /** Envio pelo WhatsApp: modelo aprovado na Meta e valor de cada variável. */
  whatsapp?: {
    modelo: string;
    idioma: string;
    formato: FormatoParametrosMeta;
    parametros: Array<{ nome: string; texto: string }>;
  };
  /** Envio por e-mail: modelo local e valor de cada variável. */
  email?: {
    modelo: string;
    parametros: Array<{ nome: string; texto: string }>;
  };
}

/** Item da fila (seção 20). Guarda o modelo e a versão, nunca o texto montado. */
export interface ExecucaoAutomacao {
  id: Id;
  /** Idempotência: automação, pessoa e evento. A mesma chave nunca entra duas vezes. */
  chave: string;
  automacaoId: Id;
  automacaoVersao: number;
  automacaoNome: string;
  destinatarioId: Id;
  canal: CanalComunicacao;
  modeloId: Id;
  evento: EventoAutomacao;
  programadaPara: DataISO;
  status: StatusExecucao;
  tentativas: number;
  /** Próxima tentativa depois de falha temporária. */
  proximaTentativa: DataISO | null;
  resultado: string | null;
  motivo: string | null;
  criadaEm: DataISO;
  atualizadaEm: DataISO;
  /** Aviso criado na central do assinante (canal do aplicativo). */
  notificacaoId: Id | null;
}

/** Registro de consentimento e de mudança de preferência (seção 21). */
export interface RegistroConsentimento {
  id: Id;
  assinanteId: Id;
  categoria: string;
  canal: CanalComunicacao;
  ligado: boolean;
  em: DataISO;
  origem: 'aplicativo' | 'cadastro';
  /** Versão do texto que a pessoa viu ao escolher. */
  versaoTexto: string;
}
