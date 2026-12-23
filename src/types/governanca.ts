/**
 * Governança do ADM Master (PROMPT 14): administradores, funções, histórico, Central de Logs e
 * Auditoria, sessão de suporte e configurações. Fase 1: registros locais e demonstrativos.
 * Nada aqui guarda senha, token, credencial, dado de cartão ou conteúdo íntimo.
 */
import type { DataISO, Id } from './comum';
import type { Administrador, SituacaoUsuario, TipoUsuario } from './identidade';
import type { ModuloChave } from './permissoes';

/** Ficha administrativa: o vínculo de permissões e os dados de contato da conta. */
export interface FichaAdministrador {
  administrador: Administrador;
  nome: string;
  email: string;
  telefone: string;
  departamento: string;
  fotoUrl: string | null;
  criadoEm: DataISO;
  /** Arquivada: fora das listas e sem acesso. Nunca é apagada. */
  arquivado: boolean;
  /** Conta criada pela governança na demonstração (convite): não entra com senha. */
  convite: boolean;
  /** Conta ADM Master, informada pelo servidor. */
  master?: boolean;
}

export type AcaoConta = 'suspender' | 'liberar' | 'excluir';

/** Mudança de uma conta inteira (assinante ou equipe) pelo ADM Master. */
export interface PedidoMudancaConta {
  usuarioId: Id;
  acao: AcaoConta;
  motivo: string;
  /** E-mail digitado por quem exclui. */
  confirmacao: string;
}

export interface NovoAdministrador {
  nome: string;
  email: string;
  telefone: string;
  departamento: string;
  funcaoIds: string[];
}

export type SituacaoFuncao = 'ativa' | 'arquivada';

export type AlvoGovernanca = { tipo: 'administrador' | 'funcao' | 'configuracao' | 'sessao_suporte'; id: Id; rotulo: string };

export type AcaoGovernanca =
  | 'administrador_criado'
  | 'administrador_editado'
  | 'funcoes_atribuidas'
  | 'permissao_concedida'
  | 'permissao_negada'
  | 'permissao_revogada'
  | 'administrador_suspenso'
  | 'administrador_reativado'
  | 'administrador_arquivado'
  | 'funcao_criada'
  | 'funcao_editada'
  | 'funcao_duplicada'
  | 'funcao_arquivada'
  | 'funcao_reativada'
  | 'configuracao_alterada';

/** Histórico da governança: somente inserção, com responsável e motivo. */
export interface HistoricoGovernanca {
  id: Id;
  em: DataISO;
  por: { id: Id; nome: string };
  acao: AcaoGovernanca;
  alvo: AlvoGovernanca;
  motivo: string;
  detalhe: string;
}

/* ---------- Central de Logs e Auditoria (seções 18 a 21) ---------- */

export type CategoriaAuditoria =
  | 'autenticacao'
  | 'sessao'
  | 'acesso'
  | 'navegacao'
  | 'conteudos'
  | 'distribuicao'
  | 'administrativa'
  | 'permissoes'
  | 'publicacoes'
  | 'financeiro'
  | 'beneficiarios'
  | 'split'
  | 'saques'
  | 'automacoes'
  | 'exportacoes'
  | 'suporte'
  | 'integracoes'
  | 'erros'
  | 'sincronizacao';

export type ResultadoAuditoria = 'sucesso' | 'negado' | 'falha';
export type OrigemAuditoria = 'aplicativo' | 'administracao_365' | 'adm_master' | 'sistema';
export type PerfilAuditoria = TipoUsuario | 'sistema' | 'desconhecido';

/** Contexto técnico minimizado: nunca endereço, localização, texto digitado ou identificador do aparelho. */
export interface ContextoAuditoria {
  dispositivo: 'celular' | 'tablet' | 'computador' | null;
  online: boolean | null;
  versao: string | null;
}

export interface EventoAuditoria {
  id: Id;
  categoria: CategoriaAuditoria;
  /** Ação técnica curta, por exemplo `entrada`, `exportar`, `sessao_suporte_iniciada`. */
  acao: string;
  em: DataISO;
  responsavel: { id: Id | null; nome: string; perfil: PerfilAuditoria };
  modulo: ModuloChave | null;
  recurso: { tipo: string; id: Id | null; rotulo: string } | null;
  resultado: ResultadoAuditoria;
  /** Liga eventos da mesma operação ou da mesma sessão de suporte. */
  correlacao: string | null;
  origem: OrigemAuditoria;
  contexto: ContextoAuditoria | null;
  /** Número público do assinante envolvido, quando houver. Nunca dados pessoais. */
  assinanteNumero: string | null;
  chamadoId: Id | null;
  detalhe: string;
  /** Exemplo criado para a demonstração: aparece identificado na tela. */
  demonstracao: boolean;
}

export type NovoEventoAuditoria = Omit<EventoAuditoria, 'id' | 'em' | 'demonstracao' | 'contexto' | 'correlacao' | 'assinanteNumero' | 'chamadoId' | 'modulo' | 'recurso'> &
  Partial<Pick<EventoAuditoria, 'contexto' | 'correlacao' | 'assinanteNumero' | 'chamadoId' | 'modulo' | 'recurso'>>;

/* ---------- Sessão de suporte (seções 10 a 14) ---------- */

export interface SessaoSuporte {
  id: Id;
  responsavel: { id: Id; nome: string };
  alvo: { tipo: 'assinante' | 'administrador'; usuarioId: Id; rotulo: string; numero: string | null };
  motivo: string;
  chamadoId: Id | null;
  iniciadaEm: DataISO;
  encerradaEm: DataISO | null;
}

/* ---------- Configurações (seção 22) ---------- */

export interface ConfiguracaoOperacional {
  /** Dias que a Central de Logs mostra quando nenhum período é escolhido. Não apaga nada. */
  periodoPadraoLogsDias: number;
  /** Aviso exibido no topo dos painéis administrativos. Vazio: sem aviso. */
  avisoEquipe: string;
  atualizadoEm: DataISO;
  atualizadoPor: string;
}

export type SituacaoContaUsuario = SituacaoUsuario | 'arquivado';
