import { defineConfig } from '@playwright/test';

/**
 * Teste do aplicativo instalável (PROMPT 15) no build de produção servido pelo `vite preview`.
 * O service worker só existe no build; por isso este teste não usa o servidor de desenvolvimento.
 * Mesmo Chrome do sistema da verificação visual (channel 'chrome'); nenhum navegador é baixado.
 */
export default defineConfig({
  testDir: './tests-pwa',
  outputDir: './test-results/pwa',
  reporter: [['list']],
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: 'chrome',
    locale: 'pt-BR',
    timezoneId: 'America/Recife',
    serviceWorkers: 'allow',
  },
  webServer: {
    command: 'npm run build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
