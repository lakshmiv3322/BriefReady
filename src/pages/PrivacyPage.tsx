export function PrivacyPage() {
  return (
    <main id="main-content" className="mx-auto w-full max-w-reading flex-1 px-4 py-10 sm:px-6">
      <p className="text-sm font-bold uppercase tracking-wider text-brand-indigo">Privacy</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-brand-ink">Your request stays yours</h1>
      <div className="mt-6 space-y-5 leading-7 text-brand-muted">
        <p>BriefReady does not require an account and does not save requests to an app database or browser storage.</p>
        <p>
          If you enable the optional AI check, the request text is sent to the AI provider configured for the deployment.
          The provider and its handling terms depend on that deployment; do not paste confidential or personal client details
          unless you have permission to share them.
        </p>
        <p>
          Save and Open use a user-owned <code className="rounded-input bg-brand-indigo-soft px-1.5 py-0.5 text-sm text-brand-ink">.briefready.json</code> file.
          Saving downloads it to your device; opening reads a file you select. BriefReady does not upload that file to a storage service.
        </p>
        <p>Rules-based review runs in your browser. You can use it with the AI check turned off.</p>
      </div>
    </main>
  );
}
