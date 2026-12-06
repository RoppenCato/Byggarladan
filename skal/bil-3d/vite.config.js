import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// The game's name is the page's <title> (index.html): one place to change it.
const title = (/<title>([^<]*)<\/title>/.exec(readFileSync(new URL('./index.html', import.meta.url), 'utf8')) || [])[1] || 'Spel';

// The page is index.html at the root; the towns' data files live in public/towns and are fetched at play time.
//
// Two builds:
//   npm run build       plain files in dist/, with relative addresses: it plays from any folder (the box's test page
//                       shows it at /byggen/<name>/dist/) and keeps nothing in the browser between two looks.
//   npm run build:app   the same, and installable on a phone ("Add to Home screen"): a manifest and a service worker
//                       that keeps the game for playing with no network. Only for a copy that is put out on an
//                       address of its own: a service worker on the test page would keep showing old files.
export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    // Three.js is about 650 kB of script (170 kB gzipped); the starter is 760 kB. Warn above the budget
    // (test/budget.test.js holds the same number).
    chunkSizeWarningLimit: 900,
  },
  // Only this computer by default, so Windows asks nothing about the network. For a phone on the same Wi-Fi:
  // `npm run dev -- --host` (Windows then asks once whether Node may be reached; Vite prints the address).
  // The box gives each build a port of its own in .claude/launch.json (--port).
  server: { port: 5173, strictPort: true, host: '127.0.0.1' },
  preview: { port: 4173, strictPort: true, host: '127.0.0.1' },
  plugins:
    mode === 'app'
      ? [
          VitePWA({
            registerType: 'autoUpdate',
            manifest: {
              name: title,
              short_name: title,
              description: 'Kör runt i staden.',
              lang: 'sv',
              start_url: './',
              scope: './',
              display: 'fullscreen',
              orientation: 'portrait',
              background_color: '#1b1f2a',
              theme_color: '#1b1f2a',
              icons: [
                { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
                { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
                { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
              ],
            },
            workbox: {
              // The town files are JSON: cached too, so an installed game plays with no network.
              globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,json}'],
              maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
            },
            devOptions: { enabled: false },
          }),
        ]
      : [],
}));
