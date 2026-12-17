/**
 * Chamada à API do servidor Next.js a partir da SPA.
 * Usa o token da sessão; nunca uma chave privilegiada.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ArquivoEnviado } from '@/types';
import { ErroAcesso, ErroEditorial } from '@/types/erros';

export async function chamarServidor<T>(cliente: SupabaseClient, caminho: string, corpo?: unknown): Promise<T> {
  const base = (import.meta.env.VITE_SERVIDOR_URL ?? '').trim().replace(/\/$/, '');
  // Sem endereço não é falta de internet: é configuração ausente (VITE_SERVIDOR_URL).
  if (!base) throw new ErroAcesso('servidor');
  const { data } = await cliente.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ErroAcesso('sem_permissao');

  let resposta: Response;
  try {
    resposta = await fetch(`${base}${caminho}`, {
      method: corpo === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(corpo === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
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
  return (await resposta.json()) as T;
}

/** Envia o binário de uma mídia ao servidor, que o guarda no bucket privado. */
export async function enviarArquivo(
  cliente: SupabaseClient,
  caminhoServidor: string,
  arquivo: ArquivoEnviado,
  campos: Record<string, string>,
): Promise<{ caminho: string }> {
  const base = (import.meta.env.VITE_SERVIDOR_URL ?? '').trim().replace(/\/$/, '');
  if (!base) throw new ErroAcesso('servidor');
  const { data } = await cliente.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ErroAcesso('sem_permissao');

  const formulario = new FormData();
  formulario.set('arquivo', new File([arquivo.conteudo], arquivo.nome, { type: arquivo.tipo }));
  for (const [campo, valor] of Object.entries(campos)) formulario.set(campo, valor);

  let resposta: Response;
  try {
    resposta = await fetch(`${base}${caminhoServidor}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formulario,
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
