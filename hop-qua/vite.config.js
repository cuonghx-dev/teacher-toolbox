import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Single self-contained index.html so it can be served by Apps Script HtmlService or server/node-server.mjs.
// In dev, /api is proxied to the Node server (npm run server).
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  server: { proxy: { '/api': 'http://localhost:3006' } },
  build: { target: 'es2019', assetsInlineLimit: 100000000, cssCodeSplit: false },
});
