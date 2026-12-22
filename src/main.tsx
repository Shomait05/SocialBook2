import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { createAppStore } from './app/store';
import { App } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import '@fontsource/montserrat/latin-400.css';
import '@fontsource/montserrat/cyrillic-400.css';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Application root is missing');

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <Provider store={createAppStore()}>
        <App />
      </Provider>
    </ErrorBoundary>
  </StrictMode>,
);
