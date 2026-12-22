/** Конфигурация dev-сервера и production-сборки React-приложения. */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Относительные пути работают и в корне сайта, и в подпапке GitHub Pages.
  base: './',
  // Ориентируемся на современные браузеры с поддержкой JavaScript ES2022.
  build: { target: 'es2022' },
});
