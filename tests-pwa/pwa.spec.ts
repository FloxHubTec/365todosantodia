import { expect, test, type BrowserContext, type Page } from '@playwright/test';

/**
 * PROMPT 15 · Aplicativo instalável no build de produção (`vite preview`, porta 4173), no Chrome
 * do sistema. É emulação no computador: não substitui o teste em celular físico (TESTES).
 * Roda com `npx playwright test -c playwright.pwa.config.ts`.
 */
test.describe.configure({ mode: 'serial' });

const MARIA = '00000000-0000-4000-8000-000000000001';
const CARLA = '00000000-0000-4000-8000-000000000002';

async function entrarComo(context: BrowserContext, usuarioId: string) {
  await context.addInitScript((id) => {
    if (sessionStorage.getItem('preparado')) return;
    sessionStorage.setItem('preparado', '1');
    if (!localStorage.getItem('365tsd.v1.sessao-demonstrativa')) localStorage.setItem('365tsd.v1.sessao-demonstrativa', JSON.stringify(id));
  }, usuarioId);
}

/** Espera o service worker assumir a página (primeira visita: precisa de uma recarga). */
async function controladaPeloServiceWorker(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
    await page.reload();
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  }
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 15_000 }).toBe(true);
}

test('manifesto válido, com ícones do logotipo e abertura independente', async ({ page, request }) => {
  await page.goto('/');
  expect(await page.locator('link[rel="manifest"]').getAttribute('href')).toBe('/manifest.webmanifest');
  const manifesto = await (await request.get('/manifest.webmanifest')).json();
  expect(manifesto).toMatchObject({ name: '365 Todo Santo Dia', short_name: '365', lang: 'pt-BR', display: 'standalone', scope: '/', start_url: '/?origem=instalado' });
  const tamanhos = manifesto.icons.map((i: { sizes: string; purpose: string }) => `${i.sizes}:${i.purpose}`);
  expect(tamanhos).toEqual(expect.arrayContaining(['192x192:any', '512x512:any', '192x192:maskable', '512x512:maskable']));
  for (const icone of manifesto.icons) {
    const r = await request.get(icone.src);
    expect(r.status(), icone.src).toBe(200);
    expect(r.headers()['content-type']).toContain('image/png');
  }
});

test('service worker guarda a versão e reabre o aplicativo sem internet', async ({ context, page }) => {
  await entrarComo(context, MARIA);
  await page.goto('/app/hoje');
  await page.locator('h1').first().waitFor();
  await controladaPeloServiceWorker(page);
  const nomes = await page.evaluate(() => caches.keys());
  expect(nomes.some((c) => c.startsWith('365-app-'))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('h1').first(), await page.content().then((h) => h.slice(0, 300))).toContainText('Maria', { timeout: 15_000 });
  await expect(page.getByText('Você está sem internet', { exact: false }).first()).toBeVisible();

  // Reabertura: aba nova, sem internet, direto numa tela que ainda não tinha sido aberta.
  const nova = await context.newPage();
  await nova.goto('/app/diario');
  await expect(nova.getByRole('heading', { level: 1 })).toBeVisible();
  await nova.goto('/app/planner');
  await expect(nova.getByRole('heading', { level: 1 })).toBeVisible();
  await nova.close();
  await context.setOffline(false);
});

test('diário salvo sem internet continua lá depois de fechar e reabrir', async ({ context, page }) => {
  await entrarComo(context, MARIA);
  await page.goto('/app/hoje');
  await controladaPeloServiceWorker(page);
  await context.setOffline(true);
  await page.goto('/app/diario/escrever');
  await page.getByLabel('Título (opcional)').fill('Anotação sem internet');
  await page.getByLabel('O que você quer escrever?').fill('Escrito com o aparelho desconectado.');
  await page.getByRole('button', { name: 'Salvar anotação' }).click();
  await expect(page.getByText('Anotação salva neste aparelho.').first()).toBeVisible();
  await page.close();
  const reaberta = await context.newPage();
  await reaberta.goto('/app/diario');
  await expect(reaberta.getByText('Anotação sem internet').first()).toBeVisible();
  await context.setOffline(false);
});

test('áudio baixado toca sem internet', async ({ context, page }) => {
  await entrarComo(context, MARIA);
  await page.goto('/app/ouvir/cont-pausa-fe');
  await page.locator('h1').first().waitFor();
  await controladaPeloServiceWorker(page);
  await page.getByRole('button', { name: /^Baixar/ }).click();
  await expect(page.getByText('Disponível sem internet').first()).toBeVisible({ timeout: 20_000 });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: /^Ouvir/ }).click();
  await expect.poll(async () => (await page.getByRole('slider').getAttribute('aria-valuetext')) ?? '', { timeout: 15_000 }).toMatch(/^[1-9]\d* segundos? de/);
  await page.getByRole('button', { name: 'Pausar' }).first().click();
  await context.setOffline(false);
});

async function escreverNoDiario(page: Page, titulo: string) {
  await page.goto('/app/diario/escrever');
  await page.getByLabel('Título (opcional)').fill(titulo);
  await page.getByLabel('O que você quer escrever?').fill('Registro de teste do aplicativo instalável.');
  await page.getByRole('button', { name: 'Salvar anotação' }).click();
  await expect(page.getByText('Anotação salva neste aparelho.').first()).toBeVisible();
}

test('limpar os downloads não apaga o diário e cada conta vê só os próprios registros', async ({ context, page }) => {
  await entrarComo(context, MARIA);
  await escreverNoDiario(page, 'Anotação que fica');
  await page.goto('/app/ouvir/cont-pausa-fe');
  await page.getByRole('button', { name: /^Baixar/ }).click();
  await expect(page.getByText('Disponível sem internet').first()).toBeVisible({ timeout: 20_000 });
  await page.goto('/app/perfil/downloads');
  await page.getByRole('button', { name: 'Remover todos os downloads' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remover todos' }).click();
  await expect(page.getByText('Nenhum download neste aparelho')).toBeVisible();
  await page.goto('/app/diario');
  await expect(page.getByText('Anotação que fica').first()).toBeVisible();
  // Troca de conta: a Carla não vê o diário da Maria.
  await page.evaluate((id) => localStorage.setItem('365tsd.v1.sessao-demonstrativa', JSON.stringify(id)), CARLA);
  await page.goto('/app/diario');
  await page.locator('h1').first().waitFor();
  await expect(page.getByText('Anotação que fica')).toHaveCount(0);
});

test('nova versão espera a escolha da pessoa e preserva os registros', async ({ context, page }) => {
  await entrarComo(context, MARIA);
  await page.goto('/app/hoje');
  await controladaPeloServiceWorker(page);
  await escreverNoDiario(page, 'Anotação antes da atualização');
  // Simula a publicação de uma versão nova: mesmo escopo, outro endereço do service worker.
  await page.evaluate(() => navigator.serviceWorker.register('/sw.js?v=versao-de-teste'));
  const aviso = page.getByRole('status').filter({ hasText: 'nova versão' });
  await expect(aviso).toBeVisible({ timeout: 20_000 });
  // Aplicar a versão recarrega a página quando o novo service worker assume.
  await Promise.all([page.waitForEvent('load', { timeout: 20_000 }), aviso.getByRole('button', { name: 'Atualizar agora' }).click()]);
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL ?? '').catch(() => ''), { timeout: 20_000 }).toContain('v=versao-de-teste');
  await page.goto('/app/diario');
  await expect(page.getByText('Anotação antes da atualização').first()).toBeVisible();
});

test('ferramentas de desenvolvimento não existem no build de produção', async ({ context, page }) => {
  await entrarComo(context, MARIA);
  await page.goto('/app/hoje');
  await page.locator('h1').first().waitFor();
  await expect(page.locator('[data-desenvolvimento]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Desenvolvimento' })).toHaveCount(0);
  await page.goto('/dev/design-system');
  await expect(page.getByRole('heading', { name: 'Não encontramos esta página' })).toBeVisible();
});

test('painel administrativo abre sob demanda no build de produção', async ({ context, page }) => {
  await entrarComo(context, '00000000-0000-4000-8000-000000000003');
  await page.goto('/master/financeiro');
  await expect(page.getByRole('heading', { level: 1, name: 'Financeiro consolidado' })).toBeVisible({ timeout: 20_000 });
  await page.goto('/admin/financeiro/carteira');
  await expect(page.getByRole('heading', { level: 1, name: /^Carteira/ })).toBeVisible({ timeout: 20_000 });
});
