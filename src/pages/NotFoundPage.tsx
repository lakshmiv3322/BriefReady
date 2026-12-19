import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main id="main-content" className="mx-auto w-full max-w-reading flex-1 px-4 py-16 text-center sm:px-6">
      <p className="text-sm font-bold uppercase tracking-wider text-brand-indigo">404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-brand-ink">That page isn&apos;t here</h1>
      <p className="mt-4 text-brand-muted">The address may be wrong. Your BriefReady workspace is still available.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold text-brand-ink" to="/">Home</Link>
        <Link className="min-h-11 rounded-input bg-brand-indigo px-4 py-2 font-bold text-white" to="/app">Open workspace</Link>
      </div>
    </main>
  );
}
