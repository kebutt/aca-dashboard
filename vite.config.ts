import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';

export default defineConfig({
  plugins: [react()],
  base: process.env.BASE_PATH || './',
  resolve: {alias: {'@': fileURLToPath(new URL('.', import.meta.url))}},
  build: {outDir: 'dist', emptyOutDir: true, sourcemap: false},
  server: {host: '0.0.0.0'},
});
