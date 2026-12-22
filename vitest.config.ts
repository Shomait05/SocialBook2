/** Конфигурация тестов: React-компоненты проверяются в имитации DOM через jsdom. */
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Убираем результаты mock-функций между тестами для независимости сценариев.
    restoreMocks: true,
    clearMocks: true,
    css: true,
  },
});
