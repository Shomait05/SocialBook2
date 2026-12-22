/** Тестовые утилиты: изолированное хранилище и рендер с настоящим Redux Provider. */
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createAppStore } from '../app/store';
import type { StoragePort } from '../features/social/model/persistence';

/** Повторяет методы localStorage, не обращаясь к данным реального браузера. */
export function memoryStorage(): StoragePort {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

/** Каждый вызов создаёт новый store: тесты не зависят друг от друга. */
export function renderWithStore(
  ui: ReactElement,
  store = createAppStore({ storage: memoryStorage() }),
) {
  return { ...render(<Provider store={store}>{ui}</Provider>), store };
}
