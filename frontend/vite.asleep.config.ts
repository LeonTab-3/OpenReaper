import path from 'path';
import { defineConfig } from 'vite';

/** One plain script for JavaScriptCore: no page, no modules, nothing loaded later. */
export default defineConfig({
  define: { 'process.env.NODE_ENV': '"production"' },
  publicDir: false,
  build: {
    outDir: 'dist-asleep',
    target: 'safari16.4',
    lib: { entry: path.resolve(import.meta.dirname, 'src/asleep/main.ts'), formats: ['iife'], name: 'ReaperAsleep', fileName: () => 'asleep.js' },
  },
});
