/**
 * Erros da API e resposta padronizada.
 *
 * A resposta ao cliente tem sempre o mesmo formato e nunca inclui pilha, mensagem
 * do provedor ou detalhe interno:
 *
 *   { erro: { codigo: 'NAO_ENCONTRADO', mensagem: '...' } }
 */
import { registrarErro } from './log';

export type CodigoErro =
  | 'DADOS_INVALIDOS'
  | 'NAO_AUTENTICADO'
  | 'SEM_PERMISSAO'
  | 'NAO_ENCONTRADO'
  | 'LIMITE_EXCEDIDO'
  | 'FALHA_PROVEDOR'
  | 'INTERNO';

const STATUS: Record<CodigoErro, number> = {
  DADOS_INVALIDOS: 400,
  NAO_AUTENTICADO: 401,
  SEM_PERMISSAO: 403,
  NAO_ENCONTRADO: 404,
  LIMITE_EXCEDIDO: 429,
  FALHA_PROVEDOR: 502,
  INTERNO: 500,
};

export interface OpcoesErro {
  causa?: unknown;
}

/** Erro esperado da aplicação, com código e mensagem segura para mostrar. */
export class ErroApi extends Error {
  readonly codigo: CodigoErro;
  readonly status: number;
  readonly mensagemPublica: string;

  constructor(codigo: CodigoErro, mensagemPublica: string, opcoes: OpcoesErro = {}) {
    super(mensagemPublica, opcoes.causa === undefined ? undefined : { cause: opcoes.causa });
    this.name = 'ErroApi';
    this.codigo = codigo;
    this.status = STATUS[codigo];
    this.mensagemPublica = mensagemPublica;
  }
}

const MENSAGEM_INTERNA = 'Não foi possível concluir a solicitação. Tente novamente.';

/** Converte qualquer erro em resposta segura. Nada de detalhe técnico ao cliente. */
export function respostaDeErro(erro: unknown): Response {
  if (erro instanceof ErroApi) {
    if (erro.status >= 500) registrarErro('erro_api', erro.codigo, erro);
    return Response.json(
      { erro: { codigo: erro.codigo, mensagem: erro.mensagemPublica } },
      { status: erro.status },
    );
  }

  registrarErro('erro_inesperado', 'INTERNO', erro);
  return Response.json({ erro: { codigo: 'INTERNO', mensagem: MENSAGEM_INTERNA } }, { status: 500 });
}
