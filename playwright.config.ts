import { defineConfig } from '@playwright/test';

/**
 * Verificação visual e responsiva local. Usa o Chrome instalado no sistema
 * (channel 'chrome'); nenhum navegador é baixado (DECISOES_TECNICAS).
 */
export default defineConfig({
  testDir: './tests-visuais',
  outputDir: './test-results',
  reporter: [['list']],
  fullyParallel: true,
  use: {
    baseURL: 'http://127.0.0.1:5173',
    channel: 'chrome',
    locale: 'pt-BR',
    timezoneId: 'America/Recife',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
