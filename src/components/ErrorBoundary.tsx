import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('AdDUssistant ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  public render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed.error) {
          friendly = `Sync error (${parsed.operationType ?? 'operation'}): ${parsed.error}`;
        }
      } catch {
        // Keep plain message
      }

      return (
        <div className="min-h-screen bg-white dark:bg-[#090F1C] text-[#0A2240] dark:text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-8 bg-[#F8FAFC] dark:bg-slate-900">
            <h1 className="text-xl font-semibold tracking-tight mb-2">
              Something interrupted your session
            </h1>
            <p className="text-sm text-[#475569] dark:text-slate-400 leading-relaxed mb-6">
              {friendly}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-4 py-2 text-sm font-medium bg-[#0A2240] dark:bg-blue-600 text-white rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 transition-colors"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-medium border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0A2240] dark:text-slate-100 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
