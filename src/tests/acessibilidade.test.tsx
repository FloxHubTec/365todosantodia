import axe from 'axe-core';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderizarApp, type PerfilTeste } from './auxiliares';

/**
 * Verificação automática com axe-core (regras WCAG A e AA). jsdom não calcula
 * cores, então o contraste é verificado à parte (DESIGN_SYSTEM seção 3 e testes visuais).
 */
async function violacoes(container: HTMLElement) {
  const resultado = await axe.run(container, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    rules: { 'color-contrast': { enabled: false } },
  });
  return resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

const CASOS: Array<[string, string, PerfilTeste | undefined, string | RegExp]> = [
  ['abertura', '/', undefined, /cuidar da vida/],
  ['entrar', '/entrar', undefined, 'Entrar'],
  ['hoje', '/app/hoje', 'assinante', /Maria/],
  ['perfil', '/app/perfil', 'assinante', 'Meu Perfil'],
  ['ajustar visualização', '/app/perfil/visualizacao', 'assinante', 'Ajustar visualização'],
  ['painel administrativo', '/admin', 'administrador', 'Painel'],
  ['assinantes', '/admin/assinantes', 'administrador', 'Assinantes'],
  ['painel master', '/master', 'master', 'Painel Master'],
  ['auditoria', '/master/auditoria', 'master', 'Logs e auditoria'],
  ['não encontrada', '/nao-existe', undefined, 'Não encontramos esta página'],
];

describe('acessibilidade automática (axe-core)', () => {
  it.each(CASOS)('%s sem violações', async (_nome, caminho, perfil, titulo) => {
    const { container } = renderizarApp(caminho, perfil);
    await screen.findByRole('heading', { level: 1, name: titulo });
    // Aguarda dados simulados terminarem de carregar.
    await new Promise((r) => setTimeout(r, 20));
    expect(await violacoes(container)).toEqual([]);
  });
});
