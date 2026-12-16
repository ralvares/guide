import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const isOfflineZip = process.env.SPK_OFFLINE_ZIP === '1';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    ...(isOfflineZip
      ? []
      : [
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['data/**/*'],
            workbox: {
              globPatterns: ['**/*.{js,css,html,svg,woff2,json,xml}'],
              maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
            },
            manifest: {
              name: 'Red Hat Security Field Guide',
              short_name: 'Security Field Guide',
              description: 'Red Hat Security Field Guide — knowledge base, learning platform, and sales readiness hub',
              start_url: './',
              display: 'standalone',
            },
          }),
        ]),
  ],
  build: isOfflineZip
    ? {
        outDir: 'dist-offline',
        emptyOutDir: true,
        rollupOptions: {
          output: {
            format: 'iife',
            entryFileNames: 'assets/app.js',
            chunkFileNames: 'assets/[name].js',
            assetFileNames: 'assets/[name][extname]',
            inlineDynamicImports: true,
          },
        },
      }
    : undefined,
  server: {
    port: 5173,
  },
});
