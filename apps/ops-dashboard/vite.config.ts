import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@domain/ops-dashboard': fileURLToPath(new URL('../../packages/domain/ops-dashboard/src/index.ts', import.meta.url))
    }
  },
  server: {
    host: '127.0.0.1'
  },
  build: {
    outDir: '../../dist/apps/ops-dashboard',
    emptyOutDir: true
  }
});
