import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const srcDir = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': srcDir,
      '@components': path.join(srcDir, 'components'),
      '@pages': path.join(srcDir, 'pages'),
      '@features': path.join(srcDir, 'features'),
      '@hooks': path.join(srcDir, 'hooks'),
      '@services': path.join(srcDir, 'services'),
      '@types': path.join(srcDir, 'types'),
      '@utils': path.join(srcDir, 'utils'),
      '@routes': path.join(srcDir, 'routes'),
      '@styles': path.join(srcDir, 'styles'),
    },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom)[\\/]/ },
            { name: 'query', test: /node_modules[\\/]@tanstack[\\/]react-query[\\/]/ },
            { name: 'forms', test: /node_modules[\\/](react-hook-form|@hookform[\\/]resolvers)[\\/]|node_modules[\\/]zod[\\/]/ },
            { name: 'charts', test: /node_modules[\\/]recharts[\\/]/ },
            { name: 'ui', test: /node_modules[\\/](lucide-react|@headlessui[\\/]react)[\\/]/ },
          ],
        },
      },
    },
  },
});
