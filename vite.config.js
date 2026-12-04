import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// The local office keeps round clones (with their own index.html and src/) under Diretor-RUG-LAB/dados.
// Keep the dev server from scanning or watching them. The path is anchored to this checkout on purpose:
// a bare "**/Diretor-RUG-LAB/**" glob also matches a clone's own root and blocks it (403).
const office = fileURLToPath(new URL('./Diretor-RUG-LAB', import.meta.url)).replaceAll('\\', '/');

// Phaser (~1.5 MB) lives in its own chunk: game updates do not invalidate the engine cache.
// VITE_BASE: "/" for ruglab.github.io (org site); "/<repo>/" for a project page.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  optimizeDeps: { entries: ['index.html'] },
  server: {
    watch: { ignored: [office + '/**'] },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', office + '/**'] },
  },
  build: {
    sourcemap: false,
    minify: process.env.PROFILE ? false : 'esbuild',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks(id) { if (id.includes('node_modules/phaser')) return 'phaser'; },
      },
    },
  },
});
