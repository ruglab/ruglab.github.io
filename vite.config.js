import { defineConfig } from 'vite';

// Phaser (~1.5 MB) lives in its own chunk: game updates do not invalidate the engine cache.
// VITE_BASE: "/" for ruglab.github.io (org site); "/<repo>/" for a project page.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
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
