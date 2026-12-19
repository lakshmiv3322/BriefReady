import { Link } from 'react-router-dom';

export function PrivacyPage() {
  return (
    <main id="main-content" className="mx-auto w-full max-w-app flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <header className="max-w-reading border-l-4 border-brand-indigo pl-5">
        <p className="text-sm font-bold text-brand-indigo">Privacy, plainly stated</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-brand-ink">Your request stays yours</h1>
        <p className="mt-4 leading-7 text-brand-muted">BriefReady has no account requirement, project database, or browser persistence. You choose if and when data leaves the page.</p>
      </header>
      <div className="mt-8 max-w-reading divide-y divide-brand-line border-y border-brand-line">
        <section className="py-5">
          <h2 className="font-bold text-brand-ink">Guest use</h2>
          <p className="mt-2 text-sm leading-6 text-brand-muted">Rules-based review runs in your browser. The app does not save requests in local or session storage, cookies, or a BriefReady server-side database. Leaving or refreshing the page may clear the in-memory session.</p>
        </section>
        <section className="py-5">
          <h2 className="font-bold text-brand-ink">Save and Open</h2>
          <p className="mt-2 text-sm leading-6 text-brand-muted">When you click Save .json, BriefReady downloads a user-owned <code className="rounded-input bg-brand-indigo-soft px-1.5 py-0.5 text-brand-ink">.briefready.json</code> file. Open .json reads the file you select. These actions are explicit and do not upload the file to BriefReady storage.</p>
        </section>
        <section className="py-5">
          <h2 className="font-bold text-brand-ink">Optional AI check</h2>
          <p className="mt-2 text-sm leading-6 text-brand-muted">If enabled, the request text is sent to the AI provider configured for the deployment. The provider and its retention terms depend on that deployment. Turn AI off or avoid pasting sensitive client details unless you have permission to share them.</p>
        </section>
        <section className="py-5">
          <h2 className="font-bold text-brand-ink">Browser and transport protections</h2>
          <p className="mt-2 text-sm leading-6 text-brand-muted">The deployment uses a Content Security Policy that restricts scripts, connections, fonts and other resources to the same origin (with inline styles and data images allowed). Responses also set HSTS, same-origin COOP, frame denial, MIME-sniffing protection, a no-referrer policy, and a restrictive Permissions Policy. These headers reduce some browser risks; they do not make a public deployment a private service.</p>
        </section>
      </div>
      <p className="mt-6 max-w-reading text-sm leading-6 text-brand-muted">Questions about review behavior? Read the <Link className="font-bold text-brand-indigo underline" to="/accuracy">measured accuracy report</Link> and its synthetic-data limitations.</p>
    </main>
  );
}
