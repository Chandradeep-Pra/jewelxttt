import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const localPath = (relative) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  plugins: [react()],
  publicDir: localPath('../../public'),
  resolve: { dedupe: ['react', 'react-dom'] },
  build: {
    rollupOptions: { input: [localPath('./index.html'), localPath('./website-preview.html')] },
  },
  server: {
    host: '127.0.0.1',
    port: 5181,
    strictPort: true,
    fs: { allow: ['./', localPath('../../src'), localPath('../../public/assets')] },
  },
});
