import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { privateUiTranslationPlugin } from './src/i18n/privateUiVitePlugin.ts';

export default defineConfig(() => {
  return {
    plugins: [
      privateUiTranslationPlugin(),
      react(),
      tailwindcss(),
    ],
    build: {
      // Always remove previous output so deleted/disabled chunks cannot survive a rebuild.
      emptyOutDir: true,
      modulePreload: {
        // Keep the animation runtime out of the initial document preload list.
        // Vite still preloads it normally when a lazy JavaScript chunk requests it.
        resolveDependencies(_filename, deps, { hostType }) {
          return hostType === 'html'
            ? deps.filter((dependency) => !dependency.includes('vendor-motion-'))
            : deps;
        },
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('react') || id.includes('react-dom')) {
                return 'vendor-react';
              }
              if (id.includes('recharts') || id.includes('d3') || id.includes('victory')) {
                return 'vendor-charts';
              }
              if (id.includes('@supabase')) {
                return 'vendor-supabase';
              }
              if (id.includes('motion')) {
                return 'vendor-motion';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              // Let Rollup split remaining dependencies according to their actual
              // static/dynamic import graph instead of forcing every small package
              // into one oversized vendor-libs chunk.
              return undefined;
            }
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve('.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify - file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
