/**
 * Chamada à API do servidor Next.js a partir da SPA.
 * Usa o token da sessão; nunca uma chave privilegiada.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { invalidarConsultas } from '@/lib/consulta';
import type { ArquivoEnviado } from '@/types';
import { ErroAcesso, ErroEditorial } from '@/types/erros';

/**
 * Endereço da API. Vazio usa a mesma origem: em desenvolvimento o proxy do Vite (e em
 * produção uma reescrita) encaminha `/api` ao servidor Next, sem CORS e sem preflight.
 */
const baseDoServidor = () => (import.meta.env.VITE_SERVIDOR_URL ?? '').trim().replace(/\/$/, '');

/** Sem sessão não é falta de permissão: a pessoa só precisa entrar de novo. */
const SESSAO_TERMINADA = 'Sua sessão terminou. Saia da conta e entre de novo para continuar.';

export async function chamarServidor<T>(cliente: SupabaseClient, caminho: string, corpo?: unknown, sinal?: AbortSignal): Promise<T> {
  const base = baseDoServidor();
  const { data } = await cliente.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ErroEditorial(SESSAO_TERMINADA);

  let resposta: Response;
  try {
    resposta = await fetch(`${base}${caminho}`, {
      method: corpo === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(corpo === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: sinal,
    });
  } catch {
    // Sem internet é diferente de servidor fora do ar ou endereço errado.
    throw new ErroAcesso(navigator.onLine ? 'servidor' : 'conexao');
  }

  if (!resposta.ok) {
    // O nosso servidor devolve mensagens seguras em português; mostre-as.
    const corpo = (await resposta.json().catch(() => null)) as { erro?: { mensagem?: string } } | null;
    const mensagem = corpo?.erro?.mensagem;
    if (mensagem) throw new ErroEditorial(mensagem);
    if (resposta.status === 400) throw new ErroAcesso('dados_invalidos');
    if (resposta.status === 401 || resposta.status === 403) throw new ErroAcesso('sem_permissao');
    if (resposta.status === 404) throw new ErroAcesso('link_invalido');
    throw new ErroAcesso('conexao');
  }
  // Envio ao servidor é gravação: o que estava em cache pode ter mudado.
  if (corpo !== undefined) invalidarConsultas();
  return (await resposta.json()) as T;
}

/** Envia o binário de uma mídia ao servidor, que o guarda no bucket privado. */
export async function enviarArquivo(
  cliente: SupabaseClient,
  caminhoServidor: string,
  arquivo: ArquivoEnviado,
  campos: Record<string, string>,
  sinal?: AbortSignal,
): Promise<{ caminho: string }> {
  const base = baseDoServidor();
  const { data } = await cliente.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ErroEditorial(SESSAO_TERMINADA);

  const formulario = new FormData();
  formulario.set('arquivo', new File([arquivo.conteudo], arquivo.nome, { type: arquivo.tipo }));
  for (const [campo, valor] of Object.entries(campos)) formulario.set(campo, valor);

  let resposta: Response;
  try {
    resposta = await fetch(`${base}${caminhoServidor}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formulario,
      signal: sinal,
    });
  } catch {
    throw new ErroAcesso(navigator.onLine ? 'servidor' : 'conexao');
  }
  if (!resposta.ok) {
    const corpo = (await resposta.json().catch(() => null)) as { erro?: { mensagem?: string } } | null;
    const mensagem = corpo?.erro?.mensagem;
    if (mensagem) throw new ErroEditorial(mensagem);
    if (resposta.status === 401 || resposta.status === 403) throw new ErroAcesso('sem_permissao');
    throw new ErroAcesso('conexao');
  }
  return (await resposta.json()) as { caminho: string };
}
