import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  // Content modules load independently (see src/content/index.ts); errors are logged instead of blocking the page.
  server: { hmr: { overlay: false } },
  build: {
    chunkSizeWarningLimit: 4000,
  },
});
