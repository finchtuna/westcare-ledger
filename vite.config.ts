import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const isPagesBuild = process.env.VITE_STATIC_DEMO === 'true';

export default defineConfig({
  base: isPagesBuild ? '/westcare-ledger/' : '/',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: isPagesBuild ? 'docs' : 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
