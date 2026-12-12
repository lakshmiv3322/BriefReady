import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  private reload = () => window.location.reload();

  private goBack = () => {
    window.location.href = '/';
  };

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <h1 className="text-3xl font-bold text-brand-ink">Something went wrong</h1>
        <p className="mt-4 text-brand-muted">Your text is safe in the box below. Go back or reload to try again.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={this.goBack} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">Go back</button>
          <button type="button" onClick={this.reload} className="min-h-11 rounded-input bg-brand-indigo px-4 py-2 font-bold text-white">Reload</button>
        </div>
      </main>
    );
  }
}
