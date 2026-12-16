import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Minimal Vite configuration for 100% offline-ready SQLite WASM execution.
// sql-wasm.wasm is served statically from /public/sql-wasm.wasm.
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['sql.js'],
  },
});
