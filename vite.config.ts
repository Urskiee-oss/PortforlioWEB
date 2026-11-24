import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const rewriteAdminMiddleware = (
  req: { url?: string },
  _res: unknown,
  next: () => void,
) => {
  if (req.url === '/admin' || req.url?.startsWith('/admin?')) {
    req.url = req.url.replace(/^\/admin/, '/admin.html');
  }
  next();
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'clean-admin-route',
      configureServer(server) {
        server.middlewares.use(rewriteAdminMiddleware);
      },
      configurePreviewServer(server) {
        server.middlewares.use(rewriteAdminMiddleware);
      },
    },
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin.html'),
      },
    },
  },
});
