/**
 * Modelos de e-mail no envio de teste.
 *
 * Lê o modelo guardado em `dados_administrativos` e renderiza as variáveis
 * autorizadas com valores de exemplo do próprio servidor: nada digitado no
 * navegador entra na mensagem. O endereço de destino é só validado.
 */
import { exemploDaVariavel } from './exemplosVariaveis';

const MAXIMO_TITULO = 120;
const MAXIMO_TEXTO = 4000;
const MAXIMO_EMAIL = 254;

/** Troca as variáveis pelos valores de exemplo. */
export function renderizarComExemplos(texto: string): string {
  return texto.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/g, (_, nome: string) => exemploDaVariavel(nome));
}

/** Endereço de destino aceito no teste. Null quando válido. */
export function problemaNoDestino(email: string): string | null {
  const limpo = email.trim();
  if (!limpo) return 'Informe o e-mail de destino.';
  if (limpo.length > MAXIMO_EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(limpo)) {
    return 'Confira o e-mail de destino. Ele deve ser parecido com nome@exemplo.com.';
  }
  return null;
}

export interface ModeloEmailParaTeste {
  nome: string;
  titulo: string;
  texto: string;
}

export type LeituraModeloEmail = { ok: true; modelo: ModeloEmailParaTeste } | { ok: false; motivo: string };

/**
 * Confere o modelo local antes de um teste. Vale para modelo de e-mail não
 * arquivado, com assunto e texto: no e-mail não há aprovação de provedor.
 */
export function lerModeloEmailParaTeste(dados: unknown): LeituraModeloEmail {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return { ok: false, motivo: 'O modelo de mensagem não foi encontrado.' };
  const modelo = dados as { canal?: unknown; nome?: unknown; titulo?: unknown; texto?: unknown; status?: unknown };
  if (modelo.canal !== 'email') return { ok: false, motivo: 'O teste de e-mail só vale para modelos desse canal.' };
  if (modelo.status === 'arquivado') return { ok: false, motivo: 'O modelo está arquivado e não pode ser testado.' };
  const nome = typeof modelo.nome === 'string' ? modelo.nome.trim().slice(0, 80) : '';
  const titulo = typeof modelo.titulo === 'string' ? modelo.titulo.trim().slice(0, MAXIMO_TITULO) : '';
  const texto = typeof modelo.texto === 'string' ? modelo.texto.trim().slice(0, MAXIMO_TEXTO) : '';
  if (!titulo) return { ok: false, motivo: 'O modelo não tem assunto.' };
  if (!texto) return { ok: false, motivo: 'O modelo não tem texto.' };
  return { ok: true, modelo: { nome: nome || 'Modelo de e-mail', titulo, texto } };
}

/** Troca as variáveis pelos valores recebidos da fila. Nome sem valor vira vazio. */
export function renderizarComValores(texto: string, valores: Record<string, string>): string {
  return texto.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/g, (_, nome: string) => valores[nome] ?? '');
}

/** Nomes das variáveis usadas em um texto, sem repetição. */
export function variaveisUsadas(texto: string): string[] {
  return [...new Set([...texto.matchAll(/\{\{\s*([a-z0-9_]+)\s*\}\}/g)].map((m) => m[1] as string))];
}

/**
 * Confere o modelo local antes do envio pela fila das automações: canal e-mail,
 * ativo e com assunto e texto. Os valores das variáveis vêm da fila.
 */
export function lerModeloEmailDaFila(dados: unknown): LeituraModeloEmail {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return { ok: false, motivo: 'O modelo de mensagem não foi encontrado.' };
  if ((dados as { canal?: unknown }).canal !== 'email') return { ok: false, motivo: 'A fila de e-mail só usa modelos desse canal.' };
  if ((dados as { status?: unknown }).status !== 'ativo') return { ok: false, motivo: 'O modelo de e-mail não está ativo.' };
  return lerModeloEmailParaTeste(dados);
}
