import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@domain/tempo': fileURLToPath(new URL('../../packages/domain/tempo/src/index.ts', import.meta.url))
    }
  },
  server: {
    host: '127.0.0.1'
  },
  build: {
    outDir: '../../dist/apps/tempo-marketing',
    emptyOutDir: true
  }
});
