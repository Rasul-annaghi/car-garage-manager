import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'An unexpected error occurred while loading GARAGE.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        friendly = parsed.error.includes('insufficient permissions')
          ? 'You do not have permission to access this garage resource. Please sign in again.'
          : parsed.error;
      }
    } catch {
      if (error.message) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('GARAGE ErrorBoundary caught error:', error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100svh] items-center justify-center bg-[#0B0B0D] px-6 py-12 text-white">
          <div className="w-full max-w-md rounded-2xl border border-[#262629] bg-[#161618] p-8 text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#E63946]/15 text-[#E63946]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="headline-tight text-2xl font-extrabold text-white">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#8A8A8A]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#E63946] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-[#D62F3C] hover:shadow-[0_0_24px_rgba(230,57,70,0.35)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Return to GARAGE
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
