import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Oche staat op https://oche-darts.github.io/oche/
export default defineConfig({
  base: '/oche/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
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
        globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2}'],
      },
    }),
  ],
});
