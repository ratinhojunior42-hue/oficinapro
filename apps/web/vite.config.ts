import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

/**
 * Code-splitting strategy:
 *  - vendor-react:  react, react-dom, react-router
 *  - vendor-radix:  todos os @radix-ui/* (separados do React)
 *  - vendor-charts: recharts (pesado, só é puxado em Relatórios/Financeiro)
 *  - vendor-other:  resto de node_modules (zustand, react-query, date-fns,
 *                   lucide-react, tailwind-merge, cmdk, etc.)
 *  - app-pages:     cada page em src/pages/** vira um chunk via React.lazy
 *  - default:       código estático do app (Sidebar, Topbar, stores, services)
 *
 * Combinado com React.lazy nas rotas, o chunk inicial carrega só o necessário
 * para Login + Sidebar + Topbar. O alvo é o chunk principal < 500KB.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;

          // React core — sempre junto
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router') ||
            id.includes('node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }

          // Radix UI primitives
          if (id.includes('node_modules/@radix-ui/')) {
            return 'vendor-radix';
          }

          // Recharts — só Relatórios e Financeiro puxam
          if (id.includes('node_modules/recharts') || id.includes('node_modules/recharts-scale')) {
            return 'vendor-charts';
          }

          // Demais libs (tanstack, zustand, date-fns, lucide, cmdk, etc.)
          return 'vendor-other';
        },
      },
    },
  },
});
