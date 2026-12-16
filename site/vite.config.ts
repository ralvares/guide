import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isOfflineZip = process.env.SPK_OFFLINE_ZIP === '1';

function strictData404Plugin() {
  const publicDir = path.resolve(__dirname, 'public');
  return {
    name: 'spk-strict-data-404',
    configureServer(server: { middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void } }) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = (req.url || '').split('?')[0];
        if (rawUrl.startsWith('/data/')) {
          const rel = decodeURIComponent(rawUrl.slice(1));
          const full = path.resolve(publicDir, rel);
          if (!full.startsWith(publicDir + path.sep) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: `Not found: ${rawUrl}` }));
            return;
          }
        }
        next();
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    strictData404Plugin(),
    ...(isOfflineZip
      ? []
      : [
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['data/**/*'],
            workbox: {
              clientsClaim: true,
              skipWaiting: true,
              navigateFallbackDenylist: [/\/data\//],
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
