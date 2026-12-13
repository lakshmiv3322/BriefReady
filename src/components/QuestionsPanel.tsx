import { useMemo, useState } from 'react';
import type { Finding, Question } from '../core/types.js';
import { questionsToText } from '../core/serialize.js';
import { copyText } from '../lib/clipboard.js';
import { copy as uiCopy } from '../core/copy.js';

interface Props {
  questions: Question[];
  findings: Finding[];
  onJumpToFinding: (findingId: string) => void;
  onAnnounce: (message: string) => void;
}

interface EditableQuestion {
  question: Question;
  include: boolean;
}

const priorities = [
  ['ask-first', 'Ask first'],
  ['important', 'Important'],
  ['nice-to-know', 'Nice to know'],
] as const;

export function QuestionsPanel({ questions, findings, onJumpToFinding, onAnnounce }: Props) {
  const [items, setItems] = useState<EditableQuestion[]>(() =>
    questions.map((question) => ({
      question,
      include: question.priority === 'ask-first' || question.priority === 'important',
    })),
  );
  const [expanded, setExpanded] = useState(false);
  const [includeGreeting, setIncludeGreeting] = useState(false);
  const [notice, setNotice] = useState('');
  const [fallbackText, setFallbackText] = useState<string | null>(null);

  const visible = expanded ? items : items.slice(0, 7);
  const selectedCount = items.filter((item) => item.include).length;

  const grouped = useMemo(
    () =>
      priorities.map(([priority, title]) => ({
        priority,
        title,
        items: visible
          .map((item, index) => ({ item, index }))
          .filter(({ item }) => item.question.priority === priority),
      })),
    [visible],
  );

  const updateText = (index: number, text: string) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, question: { ...item.question, text } }
          : item,
      ),
    );
  };

  const toggleInclude = (index: number) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, include: !item.include } : item,
      ),
    );
  };

  const move = (index: number, offset: -1 | 1) => {
    setItems((current) => {
      const target = index + offset;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      const currentItem = next[index];
      const targetItem = next[target];
      if (!currentItem || !targetItem) return current;
      next[index] = targetItem;
      next[target] = currentItem;
      return next;
    });
  };

  const whyText = (item: EditableQuestion): string => {
    const related = item.question.findingIds
      .map((id) => findings.find((finding) => finding.id === id))
      .find((finding) => finding !== undefined);
    if (related?.quote) return `Why we ask: The request says "${related.quote}".`;
    return `Why we ask: Missing detail — ${related?.label ?? 'this decision'}.`;
  };

  const copyQuestions = async (selectedOnly: boolean) => {
    const selected = items
      .filter((item) => !selectedOnly || item.include)
      .map((item) => item.question)
      .filter((question) => question.text.trim());
    const text = questionsToText(selected, { numbered: true, includeGreeting });
    const success = await copyText(text);
    if (success) {
      setFallbackText(null);
      setNotice(uiCopy.copySuccess);
      onAnnounce(uiCopy.copySuccess);
    } else {
      setFallbackText(text);
      setNotice(uiCopy.copyFailure);
      onAnnounce(uiCopy.copyFailure);
    }
  };

  if (items.length === 0) {
    return (
      <div className="rounded-card border border-brand-line bg-white p-6 text-brand-muted">
        Nothing to ask. Every point is confirmed. Review the brief for completeness.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {notice && (
        <div className="rounded-card bg-confirmed-bg px-4 py-3 text-sm font-semibold text-confirmed-fg">
          {notice}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-brand-muted">{selectedCount} of {items.length} selected</p>
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={includeGreeting} onChange={(event) => setIncludeGreeting(event.target.checked)} />
          Add a friendly intro line
        </label>
      </div>

      {grouped.map((group) =>
        group.items.length > 0 ? (
          <section key={group.priority} aria-labelledby={`questions-${group.priority}`}>
            <h3 id={`questions-${group.priority}`} className="mb-3 text-xs font-bold uppercase tracking-wider text-brand-muted">
              {group.title}
            </h3>
            <div className="space-y-3">
              {group.items.map(({ item, index }) => (
                <article key={item.question.id} className="rounded-card border border-brand-line bg-white p-4 shadow-soft">
                  <label className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={item.include}
                      onChange={() => toggleInclude(index)}
                      className="mt-2"
                    />
                    <span className="sr-only">Include question</span>
                    <textarea
                      aria-label={`Question ${index + 1}`}
                      value={item.question.text}
                      onChange={(event) => updateText(index, event.target.value)}
                      rows={3}
                      className="min-h-11 flex-1 resize-y rounded-input border border-brand-line px-3 py-2"
                    />
                  </label>
                  <p className="mt-2 text-xs text-brand-muted">{whyText(item)}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.question.findingIds.map((findingId) => (
                      <button
                        type="button"
                        key={findingId}
                        onClick={() => onJumpToFinding(findingId)}
                        className="min-h-11 rounded-input px-3 py-2 text-sm font-bold text-brand-indigo underline"
                      >
                        View in review
                      </button>
                    ))}
                    <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="min-h-11 rounded-input border border-brand-line px-3 py-2 text-sm font-bold disabled:opacity-40">
                      Move up
                    </button>
                    <button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1} className="min-h-11 rounded-input border border-brand-line px-3 py-2 text-sm font-bold disabled:opacity-40">
                      Move down
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null,
      )}

      {items.length > 7 && (
        <button type="button" onClick={() => setExpanded((value) => !value)} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">
          {expanded ? 'Show top 7 questions' : `Show all ${items.length} questions`}
        </button>
      )}

      {fallbackText !== null && (
        <div role="dialog" aria-label="Questions copy fallback" className="rounded-card border border-brand-line bg-white p-4">
          <p className="font-bold">{uiCopy.copyFailure}</p>
          <textarea readOnly value={fallbackText} rows={8} className="mt-3 w-full rounded-input border border-brand-line p-3" />
        </div>
      )}

      <div className="sticky bottom-3 flex flex-wrap gap-2 rounded-card border border-brand-line bg-white p-3 shadow-soft">
        <button type="button" onClick={() => void copyQuestions(true)} className="min-h-11 rounded-input bg-brand-indigo px-4 py-2 font-bold text-white">
          Copy selected questions
        </button>
        <button type="button" onClick={() => void copyQuestions(false)} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">
          Copy all
        </button>
      </div>
    </div>
  );
}
