import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    base: env.CAPACITOR_BUILD === 'true' ? '/' : '/Haven-Space/',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'icons/icon-192.png', 'icons/icon-512.png', 'apple-touch-icon.png'],
        manifest: {
          id: '/Haven-Space/',
          name: 'Haven Space',
          short_name: 'Haven Space',
          description: 'Gestionnaire de système pluriel',
          theme_color: '#efe9e3',
          background_color: '#efe9e3',
          display: 'standalone',
          orientation: 'portrait',
          scope: '/Haven-Space/',
          start_url: '/Haven-Space/',
          lang: 'fr',
          dir: 'ltr',
          icons: [
            { src: '/Haven-Space/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
            { src: '/Haven-Space/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        },
        workbox: {
          // Force le nouveau Service Worker à prendre le contrôle immédiatement après un déploiement,
          // et supprime les anciens caches — sans ça, une session déjà ouverte (ou la PWA installée)
          // peut rester bloquée sur une ancienne version dont les fichiers ont disparu du serveur,
          // ce qui donne un écran blanc.
          importScripts: ['notif-sw.js'],
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: { cacheName: 'google-fonts-cache', expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: { cacheName: 'gstatic-fonts-cache', expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
            },
          ],
        },
      }),
    ],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
