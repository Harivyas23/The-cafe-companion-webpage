import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBF8F3] text-[#1F1814] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E6DDD0] rounded-2xl p-6 space-y-4">
            <h1 className="font-serif text-2xl font-semibold">Something interrupted the brew</h1>
            <p className="text-sm text-[#6A5B50] leading-relaxed">
              We encountered a connection or rendering error. Please reload to reconnect to Kilpauk Roastery.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-[#B85D32] hover:bg-[#9A4A24] text-white text-sm font-semibold transition-colors"
            >
              Reload Cafe Companion
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
