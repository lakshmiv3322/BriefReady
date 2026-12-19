import type { ScopeRisk } from '../core/types.js';

interface Props {
  risks: ScopeRisk[];
  onAsk: (question: string) => void;
  onAnnounce: (message: string) => void;
}

export function ScopeRisks({ risks, onAsk, onAnnounce }: Props) {
  return (
    <>
      <header className="border-l-4 border-brand-indigo bg-white px-5 py-4">
        <h2 id="scope-risks-heading" className="text-lg font-bold text-brand-ink">Scope and payment phrases</h2>
        <p className="mt-2 text-sm text-brand-muted">
          These phrases may create scope or payment ambiguity. They are not judgments about the client.
        </p>
      </header>
      {risks.length === 0 ? (
        <p className="border-t border-brand-line py-4 text-sm text-brand-muted">
          No scope or payment phrases were identified in this request.
        </p>
      ) : risks.map((risk) => (
        <article key={risk.id} className="border-t border-brand-line py-4">
          <p className="text-xs font-semibold text-unclear-fg">Worth a conversation</p>
          <blockquote           className="mt-3 border-l-2 border-unclear-mark pl-3 text-sm font-semibold text-brand-ink">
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
    </>
  );
}
