import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-bg px-6 text-ink">
          <div className="w-full max-w-md border-2 border-border-heavy bg-card p-8 shadow-print">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-accent">
              CODE BENCH
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold text-ink">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-dim">
              Your local progress is still safely stored in this browser. Reload to continue.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 border border-border-heavy bg-accent px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.08em] text-accent-ink shadow-print-sm hover:bg-accent-hover transition-colors"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
