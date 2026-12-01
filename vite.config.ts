import { defineConfig } from 'vite';

export default defineConfig({
  root: __dirname,
  // Vite will serve the index.html located in this folder
  build: {
    outDir: '../../dist',
    rollupOptions: {
      input: 'index.html',
    },
    emptyOutDir: true,
  },
});
