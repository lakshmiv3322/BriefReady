import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-input focus:bg-white focus:px-4 focus:py-3">Skip to main content</a>
      <header className="sticky top-0 z-30 border-b border-brand-line bg-brand-bg/95 backdrop-blur">
        <nav className="mx-auto flex min-h-16 max-w-landing items-center gap-3 px-4 sm:px-6" aria-label="Main navigation">
          <Link to="/" className="flex shrink-0 items-center gap-2 font-bold text-brand-ink">
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-input bg-brand-ink text-sm font-bold text-white">B</span>
            <span>BriefReady</span>
          </Link>
          <div className="ml-auto flex items-center gap-1 sm:gap-3">
            <Link to="/accuracy" className="hidden min-h-11 rounded-input px-2 py-3 text-sm font-semibold text-brand-muted sm:block">Accuracy</Link>
            <Link to="/privacy" className="hidden min-h-11 rounded-input px-2 py-3 text-sm font-semibold text-brand-muted sm:block">Privacy</Link>
            <Link to="/app" className="min-h-11 whitespace-nowrap rounded-input bg-brand-indigo px-4 py-2 text-sm font-bold leading-7 text-white">Open the app</Link>
          </div>
        </nav>
      </header>
      {children}
      <footer className="mt-auto bg-brand-ink text-white">
        <div className="mx-auto flex max-w-landing flex-wrap items-center justify-between gap-4 px-4 py-5 text-sm sm:px-6">
          <span>Made by Team Solo Syntax</span>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-3">
            <Link to="/app" className="min-h-11 py-3">App</Link>
            <Link to="/accuracy" className="min-h-11 py-3">Accuracy</Link>
            <Link to="/privacy" className="min-h-11 py-3">Privacy</Link>
            <a href="https://github.com/lakshmiv3322/BriefReady" className="min-h-11 py-3" target="_blank" rel="noreferrer">GitHub</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
