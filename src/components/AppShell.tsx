import type { ReactNode } from 'react';

export function AppHeader({ onSave, onOpen }: { onSave?: () => void; onOpen?: () => void } = {}) {
  return (
    <header className="border-b border-brand-line bg-brand-card">
      <div className="mx-auto flex max-w-7xl items-center px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex h-10 w-10 items-center justify-center rounded-card bg-brand-ink text-lg font-bold text-white" aria-hidden="true">
          B
        </div>
        <div className="ml-3">
          <div className="text-sm font-extrabold tracking-wide text-brand-ink">
            BRIEF<span className="text-brand-indigo">READY</span>
          </div>
          {(onSave || onOpen) && (
            <div className="ml-auto flex gap-2">
              {onSave && <button type="button" onClick={onSave} className="min-h-11 rounded-input border border-brand-line bg-white px-3 py-2 text-sm font-bold">Save .json</button>}
              {onOpen && <button type="button" onClick={onOpen} className="min-h-11 rounded-input border border-brand-line bg-white px-3 py-2 text-sm font-bold">Open .json</button>}
            </div>
          )}
          <div className="text-xs text-brand-muted">From vague request to clear brief</div>
        </div>
      </div>
    </header>
  );
}

export function AppFooter() {
  return (
    <footer className="mt-auto bg-brand-ink text-white">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-5 text-sm sm:px-6 lg:px-8">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-confirmed-mark" />
          <span className="h-2.5 w-2.5 rounded-full bg-unclear-mark" />
          <span className="h-2.5 w-2.5 rounded-full bg-missing-bg" />
        </span>
        <span>Ask before the work starts, not after.</span>
      </div>
    </footer>
  );
}

export function AppShell({ children, onSave, onOpen }: { children: ReactNode; onSave?: () => void; onOpen?: () => void }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3">
        Skip to main content
      </a>
      <AppHeader onSave={onSave} onOpen={onOpen} />
      {children}
      <AppFooter />
    </div>
  );
}
