/**
 * Credenciais das integrações no ADM Master.
 *
 * O valor do segredo nunca chega ao navegador: a tela mostra só a origem, a
 * dica dos últimos caracteres e quem alterou por último.
 */
import type { Id } from './comum';
import type { CategoriaModeloMeta, FormatoParametrosMeta, QualidadeModeloMeta, SituacaoModeloMeta } from './relacionamento';

export type OrigemCredencial = 'banco' | 'ambiente' | 'nao_configurada';

export interface OpcaoCredencial {
  valor: string;
  rotulo: string;
}

export interface CampoCredencial {
  campo: string;
  rotulo: string;
  obrigatorio: boolean;
  ajuda: string | null;
  /** Lista de escolha, quando o campo é uma opção fechada. */
  opcoes?: OpcaoCredencial[] | null;
  /** Valor atual de um campo público (não secreto), quando houver. */
  valorAtual?: string | null;
  origem: OrigemCredencial;
  /** Últimos caracteres, quando o segredo é longo o bastante. Nunca o valor. */
  dica: string | null;
  /** Como ler a dica: início ou fim do valor guardado. */
  dicaModo?: 'inicio' | 'fim' | null;
  atualizadoEm: string | null;
  atualizadoPor: string | null;
}

export interface IntegracaoCredenciais {
  chave: string;
  nome: string;
  finalidade: string;
  /** Se o serviço tem teste de conexão automático. */
  teste: boolean;
  campos: CampoCredencial[];
}

export interface ResultadoTesteIntegracao {
  ok: boolean;
  mensagem: string;
}

export interface EntradaCredencial {
  servico: string;
  campo: string;
  motivo: string;
}

export interface EntradaSalvarCredencial extends EntradaCredencial {
  valor: string;
}

/* Modelos do WhatsApp na conta comercial (WABA) */

/** O modelo como ele existe na Meta, lido pelo servidor com o token do cofre. */
export interface ModeloWhatsAppNaMeta {
  idMeta: string;
  nome: string;
  idioma: string;
  categoria: CategoriaModeloMeta;
  situacao: SituacaoModeloMeta;
  qualidade: QualidadeModeloMeta;
  motivoRecusa: string | null;
  formatoParametros: FormatoParametrosMeta;
  cabecalho: string;
  corpo: string;
  rodape: string;
  /** Parâmetros do corpo, na ordem em que aparecem. */
  parametros: string[];
  atualizadoEm: string | null;
}

export interface ResultadoSincronizacaoWhatsapp {
  modelos: ModeloWhatsAppNaMeta[];
  total: number;
  truncado: boolean;
  /** Aviso do provedor. Na demonstração, explica que não há conexão com a Meta. */
  aviso?: string | null;
}

/** Envio de um modelo local para a Meta. Só o identificador: o servidor lê o resto. */
export interface EntradaCriarModeloWhatsapp {
  modeloId: Id;
}

export interface ResultadoCriacaoModeloWhatsapp {
  ok: boolean;
  mensagem: string;
  /** Preenchidos quando a Meta aceitou o modelo para análise. */
  idMeta?: string;
  situacao?: SituacaoModeloMeta;
  categoria?: CategoriaModeloMeta;
}

/** Consulta da situação de um modelo já enviado à Meta, pelo modelo local. */
export interface EntradaVerificarModeloWhatsapp {
  modeloId: Id;
}

export interface ResultadoVerificacaoModeloWhatsapp {
  encontrado: boolean;
  /** O modelo como está na conta comercial, quando encontrado. */
  modelo?: ModeloWhatsAppNaMeta | null;
  aviso?: string | null;
}

/** Envio de teste de um modelo do WhatsApp para uma assinante. */
export interface EntradaTesteWhatsapp {
  modeloId: Id;
  /** Usuário da assinante: o servidor lê o telefone do cadastro. */
  usuarioId: Id;
}

export interface ResultadoTesteWhatsapp {
  ok: boolean;
  mensagem: string;
  idMensagem?: string;
}

/** Pessoa que pode receber o teste, com o número público (nunca o telefone completo). */
export interface DestinatarioTesteWhatsapp {
  usuarioId: Id;
  nome: string;
  numero: string;
}

/** Envio de teste de um modelo de e-mail para um endereço. */
export interface EntradaTesteEmail {
  modeloId: Id;
  /** Endereço de destino digitado na tela. */
  email: string;
}

export interface ResultadoTesteEmail {
  ok: boolean;
  mensagem: string;
  idMensagem?: string;
}

/** O que aconteceu depois de comparar a Meta com os modelos locais. */
export interface ResumoSincronizacaoWhatsapp {
  aviso: string | null;
  truncado: boolean;
  naMeta: number;
  atualizados: Array<{ id: Id; nome: string }>;
  semModeloLocal: ModeloWhatsAppNaMeta[];
  /** Modelos cujo texto local difere do corpo aprovado na Meta. */
  divergentes: Array<{ id: Id; nome: string }>;
  falhas: Array<{ nome: string; mensagem: string }>;
}
