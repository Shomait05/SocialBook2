/**
 * Граница ошибок рендера. React предоставляет этот механизм классовым компонентам.
 * Локальный failed — технический fallback; действия с постами и формами остаются в Redux.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    // При ошибке дочернего компонента переключаемся на понятный резервный экран.
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    // Подробности полезны разработчику, поэтому выводятся только в development-сборке.
    if (import.meta.env.DEV) console.error(error, info.componentStack);
  }
  render() {
    if (this.state.failed)
      return (
        <main className="error-screen panel">
          <h1>Не удалось открыть приложение</h1>
          <p>Обновите страницу, чтобы повторить попытку.</p>
          <button
            className="button button--primary button--large"
            type="button"
            onClick={() => window.location.reload()}
          >
            Обновить
          </button>
        </main>
      );
    return this.props.children;
  }
}
