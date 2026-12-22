/** Подключает DOM-проверки и очистку React-дерева после каждого теста. */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(cleanup);

// jsdom не реализует нативные showModal/close. Имитируем только open-атрибут.
// Реальный фокус и Escape дополнительно проверяются в Chrome, а не этой заглушкой.
Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
  configurable: true,
  value() {
    this.setAttribute('open', '');
  },
});
Object.defineProperty(HTMLDialogElement.prototype, 'close', {
  configurable: true,
  value() {
    this.removeAttribute('open');
  },
});
