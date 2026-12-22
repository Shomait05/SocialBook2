/** Точка входа: загружает стили и подключает React к элементу #root из index.html. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { createAppStore } from './app/store';
import { App } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
// Шрифт поставляется локально: браузеру не нужно обращаться к Google Fonts.
import '@fontsource/montserrat/latin-400.css';
import '@fontsource/montserrat/cyrillic-400.css';
import './styles.css';

// Отсутствие контейнера означает повреждение или неверную версию index.html.
const root = document.getElementById('root');
if (!root) throw new Error('Application root is missing');

// StrictMode помогает находить ошибки жизненного цикла во время разработки.
// ErrorBoundary ловит ошибки рендера, Provider даёт дочерним компонентам доступ к Redux.
createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <Provider store={createAppStore()}>
        <App />
      </Provider>
    </ErrorBoundary>
  </StrictMode>,
);
