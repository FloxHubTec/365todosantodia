import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // Esta máquina atingiu o limite de inotify (ENOSPC). O polling mantém a atualização
    // automática sem alterar o sistema. Use VITE_POLLING=0 depois de elevar
    // fs.inotify.max_user_watches.
    watch: {
      usePolling: process.env.VITE_POLLING !== '0',
      interval: 300,
      ignored: ['**/node_modules/**', '**/dist/**', '**/.git/**'],
    },
  },
});
