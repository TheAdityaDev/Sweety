import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, resolve(import.meta.dirname, '..'), '');
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: { '/api': { target: 'http://localhost:' + (env.PORT || 4000), changeOrigin: true } },
    },
    test: { environment: 'jsdom', setupFiles: './test/setup.js', globals: true },
  };
});
