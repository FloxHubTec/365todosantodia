import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import pacote from './package.json' with { type: 'json' };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Versão mostrada só no diagnóstico técnico (PROMPT 07, seção 14).
  define: { __VERSAO_APLICACAO__: JSON.stringify(pacote.version) },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    strictPort: true,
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
  },
});
