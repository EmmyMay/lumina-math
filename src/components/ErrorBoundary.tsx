import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

export interface ErrorBoundaryProps {
  title?: string;
  fallbackMessage?: string;
  resetKey?: string | number;
  onReset?: () => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const errorMessage =
      error instanceof Error && error.message ? error.message : null;
    return { hasError: true, errorMessage };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo): void {
    console.error('[ErrorBoundary] Caught rendering error:', error, errorInfo);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: null });
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: null });
    this.props.onReset?.();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const {
      title = 'Something went wrong',
      fallbackMessage = 'This section encountered an unexpected error. You can retry without losing your place.',
    } = this.props;

    return (
      <div
        role="alert"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: '10px',
          minHeight: '240px',
          padding: '28px 24px',
          borderRadius: 'var(--radius-lg, 14px)',
          backgroundColor: 'var(--bg-surface)',
          backgroundImage: 'var(--grain-cards, var(--app-grain, none))',
          border: '1px solid var(--border-card)',
          boxShadow: 'var(--shadow-card)',
          color: 'var(--text-primary)',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: '40px',
            height: '40px',
            borderRadius: 'var(--radius-md, 10px)',
            display: 'grid',
            placeItems: 'center',
            backgroundColor: 'var(--bg-surface-secondary)',
            border: '1px solid var(--border-control)',
            color: 'var(--text-secondary)',
          }}
        >
          <AlertTriangle size={18} strokeWidth={1.75} />
        </div>

        <h3 className="type-title-3" style={{ margin: 0, color: 'var(--text-primary)' }}>
          {title}
        </h3>

        <p
          className="type-subheadline"
          style={{
            margin: 0,
            maxWidth: '420px',
            color: 'var(--text-secondary)',
          }}
        >
          {fallbackMessage}
        </p>

        {this.state.errorMessage && (
          <p
            className="type-footnote"
            style={{
              margin: 0,
              maxWidth: '460px',
              fontFamily: 'var(--font-mono)',
              color: 'var(--text-tertiary)',
              wordBreak: 'break-word',
            }}
          >
            {this.state.errorMessage}
          </p>
        )}

        <button
          type="button"
          className="btn-secondary"
          onClick={this.handleReset}
          style={{
            marginTop: '6px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <RotateCw size={14} strokeWidth={1.8} />
          <span>Retry</span>
        </button>
      </div>
    );
  }
}
