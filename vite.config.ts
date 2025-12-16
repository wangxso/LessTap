import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, readdirSync } from 'fs';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'copy-manifest',
      closeBundle() {
        // Copy manifest.json to dist
        copyFileSync('public/manifest.json', 'dist/manifest.json');
        // Copy icons directory
        try {
          mkdirSync('dist/icons', { recursive: true });
          const iconFiles = readdirSync('public/icons').filter(f => f.endsWith('.png'));
          iconFiles.forEach(file => {
            copyFileSync(`public/icons/${file}`, `dist/icons/${file}`);
          });
        } catch (e) {
          console.error('Error copying icons:', e);
        }
      },
    },
  ],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'popup.html'),
        newtab: resolve(__dirname, 'newtab.html'),
        background: resolve(__dirname, 'src/background/service-worker.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          return chunkInfo.name === 'background' 
            ? 'background.js' 
            : 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
      },
      // This is the key: prevent code splitting for single entry points
      preserveEntrySignatures: 'allow-extension',
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
  },
});
