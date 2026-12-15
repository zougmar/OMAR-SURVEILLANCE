import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, loadEnv } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(rootDir, '../..'), 'VITE_');
  if (mode === 'production' && !env.VITE_API_BASE_URL) {
    console.warn('VITE_API_BASE_URL is missing. This build will call http://localhost:5000/api/v1.');
  }
  return {
    plugins: [react()],
    envDir: path.resolve(rootDir, '../..'),
    resolve: {
      alias: {
        '@': path.resolve(rootDir, 'src'),
      },
    },
    server: {
      port: 5173,
      strictPort: true,
    },
  };
});
