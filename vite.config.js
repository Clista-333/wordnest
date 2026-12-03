import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // 相对资源路径配合 HashRouter，可直接部署到 GitHub Pages 子目录。
  base: './',
  server: {
    host: '0.0.0.0',
  },
});
