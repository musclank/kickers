import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        training: 'training.html'
      }
    }
  },
  server: {
    host: '0.0.0.0',
    allowedHosts: ['.vercel.run', '.vercel.app']
  }
});
