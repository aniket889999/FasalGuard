import React from 'react';
import { AlertCircle, RefreshCw } from './Icon';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full w-full p-8 text-center bg-[var(--bg-page)] rounded-xl border border-[var(--border)]">
          <div className="w-16 h-16 bg-[var(--danger-soft)] text-[var(--danger)] rounded-full flex items-center justify-center mb-4">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] mb-2">Page failed to load</h2>
          <p className="text-sm text-[var(--text-muted)] max-w-md mb-6">
            An unexpected error occurred while rendering this module: {this.state.error?.message}
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="btn btn-outline flex items-center gap-2 h-10 px-4"
            >
              <RefreshCw size={16} /> Retry Component
            </button>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                if (this.props.onReturn) this.props.onReturn();
              }}
              className="btn btn-primary flex items-center gap-2 h-10 px-4"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
