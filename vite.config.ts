import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Oche staat op https://oche-darts.github.io/oche/
export default defineConfig({
  base: '/oche/',
  // De stem draait in een eigen werker; die gebruikt onderdelen die pas bij gebruik worden geladen.
  worker: { format: 'es' },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Oche',
        short_name: 'Oche',
        description: 'Darts-scorebord en coach',
        lang: 'nl',
        start_url: '/oche/',
        scope: '/oche/',
        display: 'standalone',
        background_color: '#0B0F1A',
        theme_color: '#0B0F1A',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // De vaste geluiden van de caller (public/stem) gaan mee, zodat Oche ook zonder internet praat.
        globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2,ogg}'],
        // De stem-proef is groot: die wordt pas bewaard als je hem voor het eerst gebruikt.
        globIgnores: ['**/kokoro-*.js', '**/stemWorker-*.js'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\/assets\/(kokoro-.*\.js|stemWorker-.*\.js|.*\.wasm)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'oche-stem-bestanden' },
          },
          {
            // Rekenmotor van de neurale stem, eenmalig van jsDelivr gehaald.
            urlPattern: ({ url }) => url.hostname === 'cdn.jsdelivr.net',
            handler: 'CacheFirst',
            options: { cacheName: 'oche-stem-motor', cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
});
