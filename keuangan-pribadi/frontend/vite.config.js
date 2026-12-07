import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Izinkan akses dari host manapun (termasuk preview VS Code / mobile).
    allowedHosts: true,
    proxy: {
      '/api': {
        // Di Docker, PROXY_TARGET diarahkan ke service backend.
        target: process.env.PROXY_TARGET || process.env.VITE_API_URL || 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});