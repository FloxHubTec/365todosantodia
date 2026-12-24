import { screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type * as Conteudos from '@/services/conteudos';
import { renderizarApp } from '@/tests/auxiliares';

vi.mock('@/services/conteudos', async (original) => {
  const real = await original<typeof Conteudos>();
  return { ...real, obterBoasVindas: async () => (await real.listarConteudos({})).find((c) => c.tipoMidia === 'audio') ?? null };
});

it('o áudio de boas-vindas vem antes da pausa diária na tela Hoje', async () => {
  renderizarApp('/app/hoje', 'assinante');
  await waitFor(
    () => {
      const secoes = screen.getAllByRole('region').map((r) => r.textContent ?? '');
      const boasVindas = secoes.findIndex((t) => t.startsWith('Boas-vindas'));
      const pausa = secoes.findIndex((t) => t.startsWith('Sua pausa diária'));
      expect(boasVindas).toBeGreaterThanOrEqual(0);
      expect(pausa).toBeGreaterThan(boasVindas);
    },
    { timeout: 3000 },
  );
  expect(screen.getByRole('button', { name: /Ouvir boas-vindas/ })).toBeInTheDocument();
});
