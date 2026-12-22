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
    const { origemPara, origemPermitida } = await carregar('https://365todosantodia.pages.dev/');
    expect(origemPara('https://365todosantodia.pages.dev')).toBe('https://365todosantodia.pages.dev');
    expect(origemPermitida()).toBe('https://365todosantodia.pages.dev');
  });

  it('aceita vários endereços e usa o primeiro como oficial', async () => {
    const { origemPara, origemPermitida } = await carregar('https://app.365todosantodia.com.br, https://365todosantodia.pages.dev/');
    expect(origemPermitida()).toBe('https://app.365todosantodia.com.br');
    expect(origemPara('https://app.365todosantodia.com.br')).toBe('https://app.365todosantodia.com.br');
    expect(origemPara('https://365todosantodia.pages.dev')).toBe('https://365todosantodia.pages.dev');
  });

  it('mantém o endereço anterior aceito quando só o oficial está configurado', async () => {
    const { origemPara, origemPermitida } = await carregar('https://app.365todosantodia.com.br');
    expect(origemPara('https://365todosantodia.pages.dev')).toBe('https://365todosantodia.pages.dev');
    expect(origemPermitida()).toBe('https://app.365todosantodia.com.br');
  });

  it('nunca devolve uma origem fora da lista', async () => {
    const { origemPara } = await carregar('https://app.365todosantodia.com.br');
    expect(origemPara('https://outro.com')).toBe('https://app.365todosantodia.com.br');
    expect(origemPara(null)).toBe('https://app.365todosantodia.com.br');
  });

  it('responde o preflight com cabeçalhos e cache de um dia', async () => {
    const { respostaPreflight } = await carregar('https://365todosantodia.pages.dev');
    const resposta = respostaPreflight();
    expect(resposta.status).toBe(204);
    expect(resposta.headers.get('Access-Control-Allow-Headers')).toBe('authorization, content-type');
    expect(resposta.headers.get('Access-Control-Max-Age')).toBe('86400');
  });
});
