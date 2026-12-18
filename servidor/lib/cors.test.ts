import { afterEach, describe, expect, it, vi } from 'vitest';

/** Cada teste carrega o módulo de novo: a origem é lida uma vez, na importação. */
async function carregar(origem: string) {
  vi.stubEnv('ORIGEM_PERMITIDA', origem);
  vi.resetModules();
  return import('./cors');
}

afterEach(() => vi.unstubAllEnvs());

describe('CORS', () => {
  it('remove a barra do fim da origem configurada', async () => {
    const { comCors, origemPermitida } = await carregar('https://365todosantodia.pages.dev/');
    expect(comCors(new Response(null)).headers.get('Access-Control-Allow-Origin')).toBe('https://365todosantodia.pages.dev');
    expect(origemPermitida()).toBe('https://365todosantodia.pages.dev');
  });

  it('mantém a origem sem barra como veio', async () => {
    const { comCors } = await carregar('https://365todosantodia.pages.dev');
    expect(comCors(new Response(null)).headers.get('Access-Control-Allow-Origin')).toBe('https://365todosantodia.pages.dev');
  });

  it('responde o preflight com cabeçalhos e cache de um dia', async () => {
    const { respostaPreflight } = await carregar('https://365todosantodia.pages.dev');
    const resposta = respostaPreflight();
    expect(resposta.status).toBe(204);
    expect(resposta.headers.get('Access-Control-Allow-Headers')).toBe('authorization, content-type');
    expect(resposta.headers.get('Access-Control-Max-Age')).toBe('86400');
  });
});
