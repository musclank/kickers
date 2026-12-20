import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: {
    rollupOptions: {
      input: 'index.html',
      output: {
        manualChunks: {
          three: ['three']
        }
      }
    }
  },
  server: {
    host: '0.0.0.0',
    allowedHosts: ['.vercel.run', '.vercel.app']
  }
});
