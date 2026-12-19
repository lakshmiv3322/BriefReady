import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { DECISION_LABELS, PRIORITY_LABELS } from '../core/constants.js';
import { copy } from '../core/copy.js';
import type { Analysis, DecisionId, Question } from '../core/types.js';

export type KickoffStatus = 'not-asked' | 'waiting' | 'answered' | 'approved';

interface Props {
  analysis: Analysis;
  onJumpToFinding: (findingId: string) => void;
  onAnnounce: (message: string) => void;
}

interface TrackerItem {
  id: string;
  label: string;
  question: Question;
  status: KickoffStatus;
  reason: string;
  findingIds: string[];
}

const statuses: Array<{ value: KickoffStatus; label: string }> = [
  { value: 'not-asked', label: copy.kickoffReadiness.notAsked },
  { value: 'waiting', label: copy.kickoffReadiness.waiting },
  { value: 'answered', label: copy.kickoffReadiness.answered },
  { value: 'approved', label: copy.kickoffReadiness.approved },
];

function labelForDecision(decision: DecisionId | null, fallback: string): string {
  return decision ? DECISION_LABELS[decision] : fallback;
}

function createItems(analysis: Analysis): TrackerItem[] {
  const candidates = analysis.questions.filter((question) =>
    (question.priority === 'ask-first' || question.priority === 'important') &&
    question.findingIds.every((id) =>
      analysis.findings.some((finding) => finding.id === id && finding.state === 'active'),
    ),
  );

  return candidates.slice(0, 10).map((question) => {
    const related = question.findingIds
      .map((id) => analysis.findings.find((finding) => finding.id === id && finding.state === 'active'))
      .find((finding) => finding !== undefined);
    const label = labelForDecision(question.decision, related?.label ?? 'Open decision');
    const reason = related?.quote
      ? `The review leaves this unresolved because it says "${related.quote}".`
      : `The request does not settle ${label.toLowerCase()}.`;
    return {
      id: question.id,
      label,
      question,
      status: 'not-asked',
      reason,
      findingIds: question.findingIds,
    };
  });
}

export function KickoffReadiness({ analysis, onJumpToFinding, onAnnounce }: Props) {
  const initialItems = useMemo(() => createItems(analysis), [analysis]);
  const [items, setItems] = useState<TrackerItem[]>(initialItems);
  const [statusesByQuestion, setStatusesByQuestion] = useState<Map<string, KickoffStatus>>(new Map());

  useEffect(() => {
    setItems(createItems(analysis).map((item) => ({
      ...item,
      status: statusesByQuestion.get(item.id) ?? 'not-asked',
    })));
  }, [analysis, statusesByQuestion]);

  const updateStatus = (id: string, status: KickoffStatus) => {
    setStatusesByQuestion((current) => {
      const next = new Map(current);
      next.set(id, status);
      return next;
    });
    setItems((current) =>
      current.map((item) => item.id === id ? { ...item, status } : item),
    );
  };

  const reset = () => {
    setStatusesByQuestion(new Map());
    setItems(initialItems.map((item) => ({ ...item, status: 'not-asked' })));
    onAnnounce('Kickoff tracker reset.');
  };

  const openCount = items.filter((item) => item.status !== 'approved').length;
  const approvedCount = items.filter((item) => item.status === 'approved').length;

  if (items.length === 0) {
    return (
      <section className="rounded-card border border-brand-line bg-white p-6 shadow-soft">
        <h2 className="text-lg font-bold">{copy.kickoffReadiness.title}</h2>
        <p className="mt-2 text-sm text-brand-muted">{copy.kickoffReadiness.noItems}</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="kickoff-readiness-heading" className="space-y-5">
      <header className="rounded-card bg-brand-ink p-6 text-white shadow-soft sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-indigo-soft">Kickoff work queue</p>
            <h2 id="kickoff-readiness-heading" className="mt-2 text-2xl font-bold">{copy.kickoffReadiness.title}</h2>
            <p className="mt-3 max-w-2xl text-sm text-white/90">{copy.kickoffReadiness.intro}</p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="min-h-11 rounded-input border border-white/30 bg-white/10 px-3 py-2 text-sm font-bold"
          >
            <RotateCcw aria-hidden="true" className="mr-2 inline h-4 w-4" />
            {copy.kickoffReadiness.reset}
          </button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-card border border-brand-line bg-missing-bg p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-missing-fg">Still open</p>
          <p className="mt-1 text-2xl font-bold text-brand-ink">{openCount}</p>
        </div>
        <div className="rounded-card border border-brand-line bg-confirmed-bg p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-confirmed-fg">Approved here</p>
          <p className="mt-1 text-2xl font-bold text-brand-ink">{approvedCount}</p>
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <article
            key={item.id}
            className={`rounded-card border p-5 shadow-soft ${item.status === 'approved'
              ? 'border-confirmed-mark bg-confirmed-bg'
              : item.status === 'waiting'
                ? 'border-unclear-mark bg-unclear-bg'
                : 'border-brand-line bg-white'}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {item.status !== 'approved' && (
                    <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0 text-unclear-fg" />
                  )}
                  <h3 className="font-bold text-brand-ink">{item.label}</h3>
                  <span className="rounded-pill bg-brand-indigo-soft px-2 py-1 text-xs font-bold text-brand-indigo">
                    {PRIORITY_LABELS[item.question.priority]}
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold">{item.question.text}</p>
                <p className="mt-2 text-sm text-brand-muted">
                  <span className="font-bold">{copy.kickoffReadiness.plainReason}: </span>
                  {item.reason}
                </p>
              </div>

              <label className="min-w-44">
                <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-brand-muted">Client follow-up</span>
                <select
                  aria-label={`Status for ${item.label}`}
                  value={item.status}
                  onChange={(event) => updateStatus(item.id, event.target.value as KickoffStatus)}
                  className="min-h-11 w-full rounded-input border border-brand-line bg-white px-3 py-2 font-semibold"
                >
                  {statuses.map((status) => (
                    <option key={status.value} value={status.value}>{status.label}</option>
                  ))}
                </select>
              </label>
            </div>

            {item.status === 'approved' && (
              <p className="mt-3 text-xs font-semibold text-confirmed-fg">
                Approved in the tracker only. Add the confirmed evidence from the client before changing the review.
              </p>
            )}

            {item.findingIds.map((findingId) => (
              <button
                type="button"
                key={findingId}
                onClick={() => onJumpToFinding(findingId)}
                className="mt-3 mr-2 min-h-11 rounded-input px-3 py-2 text-sm font-bold text-brand-indigo underline"
              >
                {copy.kickoffReadiness.viewFinding}
              </button>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}
