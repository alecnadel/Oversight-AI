import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The sandbox serves the app through a public proxy host that changes per sandbox,
// so the dev server's host allowlist is extended from the environment instead of
// being hardcoded.
const sandboxDomain = process.env.BASE44_SANDBOX_HOST_DOMAIN;

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: sandboxDomain ? [`.${sandboxDomain}`] : [],
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
});
