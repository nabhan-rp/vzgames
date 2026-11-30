import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: [
          'favicon.ico',
          'favicon.svg',
          'favicon-32x32.png',
          'apple-touch-icon.png',
        ],
        manifest: {
          id: '/',
          name: 'VZ Games — Portal 96+ Mini-Games & Studio',
          short_name: 'VZ Games',
          description:
            'Portal 96+ mini-games web lintas usia (5 bahasa & Triple Mode) serta Creator Studio HTML5 di games.vz.gay.',
          theme_color: '#0B0D11',
          background_color: '#0B0D11',
          display: 'standalone',
          display_override: ['window-controls-overlay', 'standalone'],
          orientation: 'any',
          start_url: '/',
          scope: '/',
          categories: ['games', 'entertainment', 'education'],
          launch_handler: {
            client_mode: 'navigate-existing',
          },
          shortcuts: [
            {
              name: 'Tantangan Harian',
              short_name: 'Tantangan',
              description: 'Mainkan teka-teki harian Kata Nusantara langsung tanpa tunggu.',
              url: '/play/kata-nusantara',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Studio Kreator',
              short_name: 'Studio',
              description: 'Bangun & ekspor game HTML5 atau paket PWA mandiri.',
              url: '/studio',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Jembatan 5 Bahasa',
              short_name: '5 Bahasa',
              description: 'Duel kosakata Indonesia, Inggris, Jawa, Sunda, & Arab RTL.',
              url: '/play/jembatan-lima-bahasa',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
          screenshots: [
            {
              src: '/pwa-screenshot-wide.png',
              sizes: '1280x720',
              type: 'image/png',
              form_factor: 'wide',
              label: 'VZ Games Desktop Portal — 96+ Mini-Games & Creator Studio',
            },
            {
              src: '/pwa-screenshot-mobile.png',
              sizes: '540x960',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'VZ Games Mobile — Main Offline, 5 Bahasa & Multiplayer Online',
            },
          ],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // App-Shell-Only precache: never mass-download 60+ lazy game chunks on first visit.
          // Individual game chunks are cached selectively via runtime CacheFirst when played or queued.
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          globPatterns: [
            'index.html',
            'manifest.webmanifest',
            'favicon.{ico,svg}',
            'favicon-32x32.png',
            'apple-touch-icon.png',
            'pwa-192x192.png',
            'pwa-512x512.png',
            'pwa-maskable-512x512.png',
            'assets/index-*.{js,css}',
            'assets/jsx-runtime-*.js',
            'assets/workbox-window*.js',
          ],
          globIgnores: ['**/pwa-screenshot-*.png'],
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/ws\//,
            /^\/sitemap\.xml$/,
            /^\/robots\.txt$/,
          ],
          runtimeCaching: [
            {
              urlPattern: ({ url }) =>
                url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/'),
              handler: 'NetworkOnly',
            },
            {
              urlPattern: ({ url, request }) =>
                url.pathname.startsWith('/assets/') &&
                (request.destination === 'script' ||
                  request.destination === 'style' ||
                  url.pathname.endsWith('.js') ||
                  url.pathname.endsWith('.css')),
              handler: 'CacheFirst',
              options: {
                cacheName: 'vz-game-chunks-v1',
                expiration: {
                  maxEntries: 250,
                  maxAgeSeconds: 60 * 60 * 24 * 60, // 60 days
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
