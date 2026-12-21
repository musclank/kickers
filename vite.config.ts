import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: {
    rollupOptions: {
      input: 'index.html'
    }
  },
  server: {
    host: '0.0.0.0',
    allowedHosts: ['.vercel.run', '.vercel.app']
  }
});
