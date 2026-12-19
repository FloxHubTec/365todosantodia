import { afterEach, describe, expect, it, vi } from 'vitest';

/** Cada teste carrega o módulo de novo: a origem é lida uma vez, na importação. */
async function carregar(origem: string) {
  vi.stubEnv('ORIGEM_PERMITIDA', origem);
  vi.resetModules();
  return import('./exemplosVariaveis');
}

afterEach(() => vi.unstubAllEnvs());

describe('exemplos das variáveis', () => {
  it('monta o link de exemplo a partir da origem permitida do servidor', async () => {
    const { EXEMPLOS_VARIAVEIS } = await carregar('https://365todosantodia.pages.dev/');
    expect(EXEMPLOS_VARIAVEIS.link).toBe('https://365todosantodia.pages.dev/app/hoje');
  });

  it('mantém os demais exemplos fixos, sem dado de pessoa', async () => {
    const { EXEMPLOS_VARIAVEIS } = await carregar('https://365todosantodia.pages.dev');
    expect(EXEMPLOS_VARIAVEIS.primeiro_nome).toBe('Maria');
    expect(EXEMPLOS_VARIAVEIS.instituicao).toBe('365 Todo Santo Dia');
  });
});
