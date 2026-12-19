import { useEffect, useMemo, useState } from 'react';
import type { Evidence, Finding, Question } from '../core/types.js';
import { questionsToText } from '../core/serialize.js';
import { copyText } from '../lib/clipboard.js';
import { copy as uiCopy } from '../core/copy.js';
import { openQuestions } from '../core/reply.js';
import type { Analysis } from '../core/types.js';

interface Props {
  analysis?: Analysis;
  questions: Question[];
  findings: Finding[];
  onJumpToFinding: (findingId: string) => void;
  onAnnounce: (message: string) => void;
  evidenceMode?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
}

interface EditableQuestion {
  question: Question;
  include: boolean;
}

type MessageTone = 'friendly' | 'formal' | 'whatsapp';

const priorities = [
  ['ask-first', 'Ask first'],
  ['important', 'Important'],
  ['nice-to-know', 'Nice to know'],
] as const;

export function QuestionsPanel({ analysis, questions, findings, onJumpToFinding, onAnnounce, evidenceMode = false, onDirtyChange }: Props) {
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
  const [tone, setTone] = useState<MessageTone>('friendly');

  useEffect(() => {
    setItems((current) => {
      const currentById = new Map(current.map((item) => [item.question.id, item]));
      const next = questions.map((question) => {
        const existing = currentById.get(question.id);
        return existing
          ? {
              question: { ...question, text: existing.question.text },
              include: existing.include,
            }
          : {
              question,
              include: question.priority === 'ask-first' || question.priority === 'important',
            };
      });
      const currentIds = new Set(current.map((item) => item.question.id));
      const retainedOrder = current
        .map((item) => next.find((candidate) => candidate.question.id === item.question.id))
        .filter((item): item is EditableQuestion => item !== undefined);
      const newItems = next.filter((item) => !currentIds.has(item.question.id));
      return [...retainedOrder, ...newItems];
    });
  }, [questions]);

  useEffect(() => {
    const changed = items.length !== questions.length || items.some((item, index) => {
      const sourceIndex = questions.findIndex((question) => question.id === item.question.id);
      const source = questions[sourceIndex];
      return source === undefined ||
        sourceIndex !== index ||
        item.question.text !== source.text ||
        item.include !== (source.priority === 'ask-first' || source.priority === 'important');
    });
    onDirtyChange?.(changed);
  }, [items, onDirtyChange, questions]);

  const visible = expanded ? items : items.slice(0, 7);
  const selectedCount = items.filter((item) => item.include).length;
  const openOnly = analysis ? openQuestions(analysis) : questions;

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
      const priority = current[index]?.question.priority;
      if (!priority) return current;
      const siblingIndexes = current
        .map((item, itemIndex) => item.question.priority === priority ? itemIndex : -1)
        .filter((itemIndex) => itemIndex >= 0);
      const position = siblingIndexes.indexOf(index);
      const targetIndex = siblingIndexes[position + offset];
      if (targetIndex === undefined) return current;
      const next = [...current];
      const currentItem = next[index];
      const targetItem = next[targetIndex];
      if (!currentItem || !targetItem) return current;
      next[index] = targetItem;
      next[targetIndex] = currentItem;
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

  const evidenceForQuestion = (question: Question): Evidence[] =>
    question.findingIds.flatMap((findingId) => {
      const finding = findings.find((candidate) => candidate.id === findingId);
      return finding?.quote && finding.start !== null && finding.end !== null
        ? [{ docId: finding.docId, quote: finding.quote, start: finding.start, end: finding.end, findingId: finding.id }]
        : [];
    });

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

  const buildMessage = (): string => {
    const selected = items
      .filter((item) => item.include)
      .map((item) => item.question.text.trim())
      .filter((text) => text.length > 0);
    if (selected.length === 0) return '';
    if (tone === 'formal') {
      return `Hello,\n\nBefore we begin, please clarify the following:\n\n${selected.map((text, index) => `${index + 1}. ${text}`).join('\n')}\n\nThank you.`;
    }
    if (tone === 'whatsapp') {
      return `A few quick points before we start:\n\n${selected.map((text) => `• ${text}`).join('\n')}\n\nThanks!`;
    }
    return `Hi, before I start, a few quick questions so we are aligned:\n\n${selected.map((text, index) => `${index + 1}. ${text}`).join('\n')}\n\nThanks!`;
  };

  const copyMessage = async () => {
    const text = buildMessage();
    if (!text) {
      setNotice('Select at least one question to compose a message.');
      onAnnounce('Select at least one question to compose a message.');
      return;
    }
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
        {analysis && (
          <p className="text-sm text-brand-muted">{openOnly.length} still open</p>
        )}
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
                  {evidenceMode && evidenceForQuestion(item.question).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {evidenceForQuestion(item.question).map((evidence) => (
                        <button
                          type="button"
                          key={`${evidence.docId}-${evidence.start}`}
                          onClick={() => onJumpToFinding(evidence.findingId)}
                          className="min-h-11 rounded-pill border border-brand-line bg-brand-indigo-soft px-3 py-2 text-left text-xs font-bold text-brand-indigo"
                        >
                          {evidence.docId === 'request' ? 'Request' : evidence.docId.replace('reply-', 'Reply ')}: “{evidence.quote}”
                        </button>
                      ))}
                    </div>
                  )}
                  {evidenceMode && evidenceForQuestion(item.question).length === 0 && (
                    <p className="mt-2 text-xs font-semibold text-unclear-fg">No exact source quote attached.</p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.question.findingIds.map((findingId) => (
                      (() => {
                        const finding = findings.find((candidate) => candidate.id === findingId);
                        const detail = finding?.quote?.trim() || finding?.label;
                        return (
                          <button
                            type="button"
                            key={findingId}
                            onClick={() => onJumpToFinding(findingId)}
                            className="min-h-11 rounded-input px-3 py-2 text-sm font-bold text-brand-indigo underline"
                          >
                            {item.question.findingIds.length > 1 && detail
                              ? `View: “${detail.length > 24 ? `${detail.slice(0, 24)}…` : detail}”`
                              : 'View in review'}
                          </button>
                        );
                      })()
                    ))}
                    <button type="button" onClick={() => move(index, -1)} disabled={
                      items.filter((candidate) => candidate.question.priority === item.question.priority).findIndex((candidate) => candidate.question.id === item.question.id) === 0
                    } className="min-h-11 rounded-input border border-brand-line px-3 py-2 text-sm font-bold disabled:opacity-40">
                      Move up
                    </button>
                    <button type="button" onClick={() => move(index, 1)} disabled={
                      items.filter((candidate) => candidate.question.priority === item.question.priority).findIndex((candidate) => candidate.question.id === item.question.id) ===
                      items.filter((candidate) => candidate.question.priority === item.question.priority).length - 1
                    } className="min-h-11 rounded-input border border-brand-line px-3 py-2 text-sm font-bold disabled:opacity-40">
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

      <section aria-labelledby="message-composer-heading" className="rounded-card border border-brand-line bg-white p-4">
        <h3 id="message-composer-heading" className="font-bold">Message composer</h3>
        <p className="mt-1 text-sm text-brand-muted">Uses only the selected, edited questions. Nothing is sent automatically.</p>
        <div className="mt-3">
          <label htmlFor="message-tone" className="text-sm font-bold">Tone</label>
          <select
            id="message-tone"
            value={tone}
            onChange={(event) => setTone(event.target.value as MessageTone)}
            className="mt-2 min-h-11 w-full rounded-input border border-brand-line bg-white px-3"
          >
            <option value="friendly">Friendly chat</option>
            <option value="formal">Formal email</option>
            <option value="whatsapp">Short WhatsApp</option>
          </select>
        </div>
        <label htmlFor="composed-message" className="mt-4 block text-sm font-bold">Ready-to-send preview</label>
        <textarea
          id="composed-message"
          readOnly
          value={buildMessage()}
          rows={8}
          className="mt-2 w-full resize-y rounded-input border border-brand-line p-3"
        />
        <button
          type="button"
          onClick={() => void copyMessage()}
          className="mt-3 min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold"
        >
          Copy composed message
        </button>
      </section>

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
