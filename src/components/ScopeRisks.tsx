import type { ScopeRisk } from '../core/types.js';

interface Props {
  risks: ScopeRisk[];
  onAsk: (question: string) => void;
  onAnnounce: (message: string) => void;
}

export function ScopeRisks({ risks, onAsk, onAnnounce }: Props) {
  if (risks.length === 0) {
    return (
      <div className="rounded-card border border-brand-line bg-white p-6 text-brand-muted">
        No scope or payment phrases were identified in this request.
      </div>
    );
  }

  return (
    <section aria-labelledby="scope-risks-heading" className="space-y-4">
      <header className="rounded-card border border-brand-line bg-white p-5 shadow-soft">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Worth a conversation</p>
        <h2 id="scope-risks-heading" className="mt-2 text-xl font-bold">Scope and payment phrases</h2>
        <p className="mt-2 text-sm text-brand-muted">
          These phrases may create scope or payment ambiguity. They are not judgments about the client.
        </p>
      </header>
      {risks.map((risk) => (
        <article key={risk.id} className="rounded-card border border-unclear-mark bg-unclear-bg p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-unclear-fg">Worth a conversation</p>
          <blockquote className="mt-3 border-l-2 border-unclear-mark pl-3 text-sm font-semibold text-brand-ink">
            “{risk.quote}”
          </blockquote>
          <p className="mt-3 text-sm text-brand-ink">{risk.reason}</p>
          <button
            type="button"
            onClick={() => {
              onAsk(risk.question);
              onAnnounce('Suggested question added to the questions list.');
            }}
            className="mt-4 min-h-11 rounded-input border border-brand-line bg-white px-4 py-2 text-sm font-bold text-brand-indigo"
          >
            View suggested question
          </button>
        </article>
      ))}
    </section>
  );
}
