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
  ['boas-vindas', '/boas-vindas', undefined, /cuidar da vida/],
  ['entrar', '/entrar', undefined, 'Entrar na minha conta'],
  ['cadastro', '/cadastro', undefined, 'Seus dados'],
  ['recuperar senha', '/recuperar-senha', undefined, 'Recuperar minha senha'],
  ['recuperar acesso', '/recuperar-acesso', undefined, 'Não lembro meu e-mail'],
  ['tutorial', '/tutorial', undefined, /./],
  ['instalar', '/instalar', undefined, 'Instalar no celular'],
  ['ajuda', '/ajuda', undefined, 'Ajuda com o aplicativo'],
  ['tópico de ajuda', '/ajuda/senha', undefined, /./],
  ['visualização pública', '/visualizacao', undefined, 'Ajustar visualização'],
  ['termos', '/termos', undefined, /Termos/],
  ['privacidade', '/privacidade', undefined, /privacidade/i],
  ['minha assinatura', '/app/perfil/assinatura', 'assinante', 'Minha assinatura'],
  ['alterar foto', '/app/perfil/foto', 'assinante', 'Minha foto'],
  ['hoje', '/app/hoje', 'assinante', /Maria/],
  ['perfil', '/app/perfil', 'assinante', 'Meu Perfil'],
  ['avisos', '/app/avisos', 'assinante', 'Avisos'],
  ['minha espiritualidade', '/app/espiritualidade', 'assinante', 'Minha Espiritualidade'],
  ['evangelho', '/app/espiritualidade/evangelho', 'assinante', 'Evangelho do dia'],
  ['oração', '/app/espiritualidade/oracao/noite', 'assinante', 'Oração da noite'],
  ['exame', '/app/espiritualidade/exame', 'assinante', 'Exame de consciência da noite'],
  ['retiros', '/app/espiritualidade/retiros', 'assinante', 'Retiros digitais'],
  ['retiro', '/app/espiritualidade/retiros/retiro-de-advento', 'assinante', 'Retiro de Advento'],
  ['minhas práticas', '/app/espiritualidade/historico', 'assinante', 'Minhas práticas'],
  ['minha mente', '/app/mente', 'assinante', 'Minha Mente'],
  ['categoria', '/app/mente/ansiedade', 'assinante', 'Ansiedade'],
  ['treinamento', '/app/mente/treinamentos/fortemente', 'assinante', 'Fortemente'],
  ['pausa', '/app/pausa', 'assinante', 'Preciso de uma Pausa'],
  ['pausa por tema', '/app/pausa/fe', 'assinante', 'Fé'],
  ['conteúdo', '/app/conteudo/cont-mente-limites-1', 'assinante', 'Dizer não sem culpa'],
  ['player', '/app/ouvir/cont-pausa-fe', 'assinante', 'Quando a fé parece pequena'],
  ['apoio', '/app/apoio', 'assinante', 'Quando procurar ajuda'],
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
    await new Promise((r) => setTimeout(r, 60));
    expect(await violacoes(container)).toEqual([]);
  });
});
