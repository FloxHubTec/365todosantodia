import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';

const require = createRequire(import.meta.url);
const CAMINHO_AXE = require.resolve('axe-core/axe.min.js');

const USUARIOS = {
  assinante: '00000000-0000-4000-8000-000000000001',
  administrador: '00000000-0000-4000-8000-000000000002',
  master: '00000000-0000-4000-8000-000000000003',
} as const;

type Perfil = keyof typeof USUARIOS;

/** Pasta das capturas; CAPTURAS permite gravar fora do projeto. */
const PASTA = process.env.CAPTURAS ?? 'test-results/capturas';

const LARGURAS = [320, 390, 768, 1024, 1440] as const;

const TELAS: Array<{ nome: string; caminho: string; perfil?: Perfil }> = [
  { nome: 'boas-vindas', caminho: '/boas-vindas' },
  { nome: 'entrar', caminho: '/entrar' },
  { nome: 'cadastro', caminho: '/cadastro' },
  { nome: 'recuperar-senha', caminho: '/recuperar-senha' },
  { nome: 'tutorial', caminho: '/tutorial' },
  { nome: 'instalar', caminho: '/instalar' },
  { nome: 'ajuda', caminho: '/ajuda' },
  { nome: 'ajuda-topico', caminho: '/ajuda/instalar' },
  { nome: 'termos', caminho: '/termos' },
  { nome: 'minha-assinatura', caminho: '/app/perfil/assinatura', perfil: 'assinante' },
  { nome: 'minha-foto', caminho: '/app/perfil/foto', perfil: 'assinante' },
  { nome: 'hoje', caminho: '/app/hoje', perfil: 'assinante' },
  { nome: 'avisos', caminho: '/app/avisos', perfil: 'assinante' },
  { nome: 'espiritualidade', caminho: '/app/espiritualidade', perfil: 'assinante' },
  { nome: 'evangelho', caminho: '/app/espiritualidade/evangelho', perfil: 'assinante' },
  { nome: 'oracao-manha', caminho: '/app/espiritualidade/oracao/manha', perfil: 'assinante' },
  { nome: 'exame', caminho: '/app/espiritualidade/exame', perfil: 'assinante' },
  { nome: 'retiros', caminho: '/app/espiritualidade/retiros', perfil: 'assinante' },
  { nome: 'retiro', caminho: '/app/espiritualidade/retiros/retiro-quaresmal', perfil: 'assinante' },
  { nome: 'praticas', caminho: '/app/espiritualidade/historico', perfil: 'assinante' },
  { nome: 'mente', caminho: '/app/mente', perfil: 'assinante' },
  { nome: 'mente-categoria', caminho: '/app/mente/ansiedade', perfil: 'assinante' },
  { nome: 'fortemente', caminho: '/app/mente/treinamentos/fortemente', perfil: 'assinante' },
  { nome: 'pausa', caminho: '/app/pausa', perfil: 'assinante' },
  { nome: 'pausa-tema', caminho: '/app/pausa/ansiedade', perfil: 'assinante' },
  { nome: 'conteudo', caminho: '/app/conteudo/cont-mente-limites-1', perfil: 'assinante' },
  { nome: 'ouvir', caminho: '/app/ouvir/cont-atemp-5', perfil: 'assinante' },
  { nome: 'apoio', caminho: '/app/apoio', perfil: 'assinante' },
  { nome: 'planner', caminho: '/app/planner', perfil: 'assinante' },
  { nome: 'perfil', caminho: '/app/perfil', perfil: 'assinante' },
  { nome: 'visualizacao', caminho: '/app/perfil/visualizacao', perfil: 'assinante' },
  { nome: 'admin-painel', caminho: '/admin', perfil: 'administrador' },
  { nome: 'admin-assinantes', caminho: '/admin/assinantes', perfil: 'administrador' },
  { nome: 'master-painel', caminho: '/master', perfil: 'master' },
  { nome: 'master-auditoria', caminho: '/master/auditoria', perfil: 'master' },
];

async function preparar(page: Page, perfil?: Perfil, extras: Record<string, unknown> = {}) {
  await page.addInitScript(
    ({ usuario, extras }) => {
      if (sessionStorage.getItem('preparado')) return;
      sessionStorage.setItem('preparado', '1');
      localStorage.clear();
      if (usuario) localStorage.setItem('365tsd.v1.sessao-demonstrativa', JSON.stringify(usuario));
      for (const [chave, valor] of Object.entries(extras)) localStorage.setItem(`365tsd.v1.${chave}`, JSON.stringify(valor));
    },
    { usuario: perfil ? USUARIOS[perfil] : null, extras },
  );
}

async function aguardarTela(page: Page) {
  await page.locator('h1').first().waitFor();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(400);
}

/** Largura do documento maior que a janela indica rolagem horizontal indevida. */
async function semRolagemHorizontal(page: Page) {
  const { documento, janela, culpados } = await page.evaluate(() => {
    const janela = document.documentElement.clientWidth;
    const culpados = [...document.querySelectorAll('body *')]
      .filter((e) => e.getBoundingClientRect().right > janela + 0.5)
      .slice(0, 3)
      .map((e) => `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim().slice(0, 30)}"`);
    return { documento: document.documentElement.scrollWidth, janela, culpados };
  });
  expect(documento, `rolagem horizontal em ${page.url()}: ${culpados.join('; ')}`).toBeLessThanOrEqual(janela);
}

for (const largura of LARGURAS) {
  for (const tela of TELAS) {
    test(`${tela.nome} em ${largura}px`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 900 });
      await preparar(page, tela.perfil);
      await page.goto(tela.caminho);
      await aguardarTela(page);
      await semRolagemHorizontal(page);
      await page.screenshot({ path: `${PASTA}/${tela.nome}-${largura}.png`, fullPage: true });
    });
  }
}

test('texto extra grande em 320px não gera rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'assinante', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of ['/app/hoje', '/app/perfil', '/app/perfil/visualizacao', '/app/perfil/assinatura', '/boas-vindas', '/entrar', '/cadastro', '/tutorial', '/ajuda', '/instalar']) {
    await page.goto(caminho);
    await aguardarTela(page);
    expect(await page.evaluate(() => document.documentElement.dataset.texto)).toBe('extra');
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll('/', '-')}.png`, fullPage: true });
  }
});

test('texto extra grande em 320px nas telas do PROMPT 05', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'assinante', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of ['/app/espiritualidade', '/app/espiritualidade/exame', '/app/mente', '/app/pausa', '/app/pausa/ansiedade', '/app/ouvir/cont-pausa-fe', '/app/conteudo/cont-oracao-noite', '/app/avisos']) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll('/', '-')}.png`, fullPage: true });
  }
});

test('áudio toca de verdade, segue no mini player e pausa', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await preparar(page, 'assinante');
  await page.goto('/app/ouvir/cont-pausa-fe');
  await aguardarTela(page);
  await page.getByRole('button', { name: /^Ouvir/ }).click();
  // A barra avança com o tempo real do arquivo.
  await expect.poll(async () => Number(await page.getByRole('slider').inputValue()), { timeout: 10_000 }).toBeGreaterThanOrEqual(0);
  await expect.poll(async () => (await page.getByRole('slider').getAttribute('aria-valuetext')) ?? '', { timeout: 10_000 }).toMatch(/^[1-9]\d* segundos? de/);
  await page.getByRole('link', { name: 'Hoje' }).click();
  const mini = page.getByRole('region', { name: 'Áudio em reprodução' });
  await expect(mini).toBeVisible();
  const caixaMini = await mini.boundingBox();
  const caixaNav = await page.getByRole('navigation', { name: 'Navegação principal' }).boundingBox();
  expect((caixaMini?.y ?? 0) + (caixaMini?.height ?? 0)).toBeLessThanOrEqual((caixaNav?.y ?? 0) + 1);
  await mini.getByRole('button', { name: 'Pausar' }).click();
  await expect(mini.getByRole('button', { name: 'Ouvir' })).toBeVisible();
  await page.screenshot({ path: `${PASTA}/mini-player-hoje.png` });
});

test('contraste ampliado aplica tema próprio do assinante', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await preparar(page, 'assinante', { visualizacao: { tamanhoTexto: 'normal', contrasteAmpliado: true, reduzirAnimacoes: false } });
  await page.goto('/app/hoje');
  await aguardarTela(page);
  expect(await page.evaluate(() => document.documentElement.dataset.contraste)).toBe('ampliado');
  await page.screenshot({ path: `${PASTA}/contraste-ampliado-hoje.png`, fullPage: true });
});

/** Contraste de cores calculado pelo navegador real (o jsdom não calcula). */
for (const tela of TELAS) {
  test(`contraste e acessibilidade no navegador: ${tela.nome}`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await preparar(page, tela.perfil);
    await page.goto(tela.caminho);
    await aguardarTela(page);
    await page.addScriptTag({ path: CAMINHO_AXE });
    const violacoes = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run: (c: Document, o: unknown) => Promise<{ violations: Array<{ id: string; nodes: Array<{ target: string[] }> }> }> } }).axe;
      const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } });
      return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
    });
    expect(violacoes).toEqual([]);
  });
}

test('modo offline mostra o aviso e volta ao normal', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await preparar(page, 'assinante');
  await page.goto('/app/hoje');
  await aguardarTela(page);
  await context.setOffline(true);
  await expect(page.getByText('Você está sem internet.')).toBeVisible();
  await page.screenshot({ path: `${PASTA}/offline-hoje.png` });
  await context.setOffline(false);
  await expect(page.getByText('Conexão restabelecida.')).toBeVisible();
});
