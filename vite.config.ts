import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';
import pacote from './package.json' with { type: 'json' };

/** Identifica cada build: muda a cada geração para o service worker trocar o cache da versão. */
const VERSAO_BUILD = `${pacote.version}-${Date.now().toString(36)}`;

/** Arquivos públicos que a aplicação usa e precisam abrir sem internet. Mídias nunca entram. */
const PUBLICOS_OFFLINE = ['/', '/index.html', '/manifest.webmanifest', '/favicon-64.png', '/apple-touch-icon.png', '/icones/icone-192.png', '/icones/icone-512.png', '/icones/icone-mascaravel-192.png', '/icones/icone-mascaravel-512.png'];

/**
 * Lista do que o service worker guarda na instalação (PROMPT 15, seção 7). Gerada no build com os
 * arquivos emitidos (JavaScript, CSS, fontes, imagens), sem dependência nova (DT-107).
 */
function listaOffline(): Plugin {
  return {
    name: 'lista-offline-365',
    apply: 'build',
    generateBundle(_, pacoteGerado) {
      const emitidos = Object.keys(pacoteGerado)
        .filter((nome) => !nome.endsWith('.map') && nome !== 'precache.json')
        .map((nome) => `/${nome}`);
      const arquivos = [...new Set([...PUBLICOS_OFFLINE, ...emitidos])].sort();
      this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify({ versao: VERSAO_BUILD, arquivos }) });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), listaOffline()],
  // Versão mostrada no diagnóstico técnico (PROMPT 07, seção 14) e versão do build para o cache (PROMPT 15).
  define: { __VERSAO_APLICACAO__: JSON.stringify(pacote.version), __VERSAO_BUILD__: JSON.stringify(VERSAO_BUILD) },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    strictPort: true,
    // Em desenvolvimento a SPA e a API ficam na mesma origem: sem CORS, sem preflight.
    // A produção precisa da mesma reescrita (ou de VITE_SERVIDOR_URL apontando para a API).
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } },
    // A máquina de desenvolvimento atingiu o limite de inotify (PD-081). O polling mantém a
    // atualização automática. Use VITE_POLLING=0 depois de elevar fs.inotify.max_user_watches.
    watch: {
      usePolling: process.env.VITE_POLLING !== '0',
      interval: 300,
      ignored: ['**/node_modules/**', '**/dist/**', '**/.git/**', '**/test-results/**'],
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    restoreMocks: true,
    // PD-152: telas inteiras no jsdom passavam do limite padrão de 5 s com a máquina carregada,
    // sem falha real (isoladas, passam em 1 a 2 s). O limite maior não muda nenhuma verificação.
    testTimeout: 20_000,
    // A máquina de desenvolvimento tem 2 processadores lógicos. Muitos workers ao mesmo tempo
    // disputavam CPU com os próprios testes e produziam falhas por atraso, não por erro.
    maxWorkers: 2,
  },
});
