import { describe, expect, it, vi } from 'vitest';
import { repositorioSobDemanda } from './sobDemanda';

describe('repositório sob demanda', () => {
  it('carrega o módulo uma única vez', async () => {
    const carregar = vi.fn(async () => ({ responder: () => 'ok' }));
    const repo = repositorioSobDemanda(carregar);
    expect(await repo.responder()).toBe('ok');
    expect(await repo.responder()).toBe('ok');
    expect(carregar).toHaveBeenCalledTimes(1);
  });

  it('suporta propriedades que são objetos, como mfa', async () => {
    const listar = vi.fn(async () => [{ id: 'f1' }]);
    const carregar = vi.fn(async () => ({
      entrar: async () => null,
      mfa: { listar },
      suporteServidor: { listarAlvos: async () => ({ assinantes: [], administradores: [] }) },
    }));
    const repo = repositorioSobDemanda<{
      entrar: () => Promise<null>;
      mfa: { listar: () => Promise<Array<{ id: string }>> };
      suporteServidor: { listarAlvos: () => Promise<{ assinantes: unknown[]; administradores: unknown[] }> };
    }>(carregar as never);

    expect(Boolean(repo.mfa)).toBe(true);
    expect(await repo.mfa.listar()).toEqual([{ id: 'f1' }]);
    expect((await repo.suporteServidor.listarAlvos()).assinantes).toEqual([]);
    expect(listar).toHaveBeenCalledTimes(1);
  });

  it('recusa método inexistente', async () => {
    const repo = repositorioSobDemanda<{ entrar: () => Promise<void> }>(async () => ({ entrar: async () => undefined }));
    await expect((repo as unknown as { inexistente: () => Promise<void> }).inexistente()).rejects.toThrow(/sem o método/);
  });
});
