import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative paths so the build runs on any static host. Vercel serves dist-static.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: { outDir: 'dist-static', chunkSizeWarningLimit: 2000 },
});
