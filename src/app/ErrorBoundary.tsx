import { Component, type ErrorInfo, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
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
