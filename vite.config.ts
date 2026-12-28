import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Chemins relatifs : l'appli marche à la racine en local et sous /keiko/ sur GitHub Pages.
// kuromoji décompresse lui-même son dictionnaire (.dat.gz). Certains serveurs l'envoient déjà
// décompressé (Content-Encoding: gzip) : on ne décompresse que si les octets sont en gzip.
const kuromojiTolerant = {
  name: 'kuromoji-tolerant',
  transform(code: string, id: string) {
    if (!id.includes('kuromoji/build/kuromoji.js')) return null;
    const avant = 'var gz = new zlib.Zlib.Gunzip(new Uint8Array(arraybuffer));\n        var typed_array = gz.decompress();';
    if (!code.includes(avant)) throw new Error('kuromoji : chargeur du dictionnaire introuvable');
    return code.replace(
      avant,
      'var octets = new Uint8Array(arraybuffer);\n        var typed_array = octets[0] === 0x1f && octets[1] === 0x8b ? new zlib.Zlib.Gunzip(octets).decompress() : octets;',
    );
  },
};

export default defineConfig({
  define: { __VERSION__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')) },
  base: './',
  build: { target: 'es2022' },
  plugins: [
    kuromojiTolerant,
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: '稽古 Keiko',
        short_name: '稽古',
        description: 'Pratique quotidienne du japonais, sur mesure.',
        id: './',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone'],
        orientation: 'any',
        categories: ['education'],
        background_color: '#f5f0e6',
        theme_color: '#f5f0e6',
        shortcuts: [
          { name: 'Le 稽古 du jour', short_name: '稽古', url: './#/keiko', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Dictée', short_name: 'Dictée', url: './#/dictee', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Mains libres', short_name: 'Mains libres', url: './#/trajet', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'L’article de Riho', short_name: 'Article', url: './#/article', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
        ],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm}'],
        // Le rappel du soir (push) : public/rappel-sw.js.
        importScripts: ['rappel-sw.js'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            // 声 Les répliques de l'annonceur du gacha : gardées à la première écoute (src/gacha/annonceur.ts).
            urlPattern: /\/voix\/[\w-]+\.mp3(\?v=\d+)?$/,
            handler: 'CacheFirst',
            options: { cacheName: 'annonceur', expiration: { maxEntries: 600 }, cacheableResponse: { statuses: [200] } },
          },
          {
            // 景 Les décors du renard (rendus 3D) : gardés dès qu'on les a vus une fois (src/familier/decor.tsx).
            urlPattern: /\/(decors|planches)\/[\w-]+\.webp(\?v=\d+)?$/,
            handler: 'CacheFirst',
            options: { cacheName: 'decors', expiration: { maxEntries: 200 }, cacheableResponse: { statuses: [200] } },
          },
          {
            // 音 Ses bruitages (src/familier/bruits.ts).
            urlPattern: /\/bruits\/\w+\.mp3(\?v=\d+)?$/,
            handler: 'CacheFirst',
            options: { cacheName: 'bruits', expiration: { maxEntries: 120 }, cacheableResponse: { statuses: [200] } },
          },
          {
            // Le dictionnaire de kuromoji (12 Mo) : chargé une fois, puis gardé pour le hors-ligne.
            urlPattern: /\/dict\/[\w.]+\.dat\.gz$/,
            handler: 'CacheFirst',
            options: { cacheName: 'dictionnaire', expiration: { maxEntries: 20 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'polices',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
});
