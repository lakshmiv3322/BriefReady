import { useEffect, useMemo, useReducer, useState } from 'react';
import type { Brief, BriefItem, ChecklistItem } from '../core/brief.js';
import { briefToMarkdown, briefToPlainText, checklistToMarkdown } from '../core/serialize.js';
import { copyText } from '../lib/clipboard.js';
import { downloadMarkdown } from '../lib/download.js';
import { briefReducer, createBriefEditorState } from '../hooks/briefReducer.js';
import { copy as uiCopy } from '../core/copy.js';

interface Props {
  generatedBrief: Brief;
  generatedChecklist: ChecklistItem[];
  onDirtyChange: (dirty: boolean) => void;
  onAuditChange?: (brief: Brief, checklist: ChecklistItem[]) => void;
  onAnnounce: (message: string) => void;
  evidenceMode?: boolean;
  onEvidenceJump?: (evidenceFindingId: string) => void;
}

export function BriefPanel({ generatedBrief, generatedChecklist, onDirtyChange, onAuditChange, onAnnounce, evidenceMode = false, onEvidenceJump }: Props) {
  const [state, dispatch] = useReducer(
    briefReducer,
    createBriefEditorState(generatedBrief, generatedChecklist),
  );
  const [includeQuotes, setIncludeQuotes] = useState(true);
  const [notice, setNotice] = useState('');
  const [fallbackText, setFallbackText] = useState<string | null>(null);

  useEffect(() => {
    dispatch({
      type: 'replace-generated',
      brief: generatedBrief,
      checklist: generatedChecklist,
    });
  }, [generatedBrief, generatedChecklist]);

  useEffect(() => {
    onDirtyChange(state.edited);
  }, [onDirtyChange, state.edited]);

  useEffect(() => {
    onAuditChange?.(state.brief, state.checklist);
  }, [onAuditChange, state.brief, state.checklist]);

  const announce = (message: string) => {
    setNotice(message);
    onAnnounce(message);
  };

  const copy = async (text: string) => {
    const success = await copyText(text);
    if (success) {
      setFallbackText(null);
      announce(uiCopy.copySuccess);
    } else {
      setFallbackText(text);
      announce(uiCopy.copyFailure);
    }
  };

  const groupedChecklist = useMemo(() => ({
    deliverable: state.checklist.filter((item) => item.kind === 'deliverable'),
    client: state.checklist.filter((item) => item.kind === 'client'),
    confirm: state.checklist.filter((item) => item.kind === 'confirm'),
  }), [state.checklist]);

  return (
    <div className="space-y-6">
      {notice && <div className="rounded-card bg-confirmed-bg px-4 py-3 text-sm font-semibold text-confirmed-fg">{notice}</div>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={includeQuotes} onChange={(event) => setIncludeQuotes(event.target.checked)} />
          Include source quotes
        </label>
        <button type="button" onClick={() => dispatch({ type: 'reset-all' })} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">
          Reset all
        </button>
      </div>

      {state.brief.sections.map((section) => (
        <section key={section.key} className="rounded-card border border-brand-line bg-white p-4 shadow-soft sm:p-5" aria-labelledby={`brief-${section.key}`}>
          <h3 id={`brief-${section.key}`} className="text-xs font-bold uppercase tracking-wider text-brand-muted">{section.title}</h3>
          <div className="mt-3 space-y-3">
            {section.items.map((item: BriefItem, index: number) => (
              <div key={item.id} className={item.tbc ? 'rounded-input border border-unclear-mark bg-unclear-bg p-3' : 'rounded-input border border-brand-line p-3'}>
                <div className="mb-2 flex items-center gap-2">
                  {item.tbc && <span className="rounded-pill bg-unclear-mark px-2 py-1 text-xs font-bold text-unclear-fg">TBC</span>}
                  {!item.tbc && (item.userEdited || item.evidence.length === 0) && (
                    <span className="rounded-pill bg-brand-indigo-soft px-2 py-1 text-xs font-bold text-brand-indigo">
                      {item.userEdited ? 'Edited by you' : 'Added by you'}
                    </span>
                  )}
                  {item.evidence.length > 0 && <span className="text-xs text-brand-muted">Source quote</span>}
                  {evidenceMode && item.evidence.length > 0 && item.evidence.map((evidence) => (
                    <button
                      type="button"
                      key={`${evidence.docId}-${evidence.start}`}
                      onClick={() => onEvidenceJump?.(evidence.findingId)}
                      className="min-h-11 rounded-pill border border-brand-line bg-brand-indigo-soft px-3 py-2 text-xs font-bold text-brand-indigo"
                    >
                      {evidence.docId === 'request' ? 'Request' : evidence.docId.replace('reply-', 'Reply ')}: “{evidence.quote}”
                    </button>
                  ))}
                  {evidenceMode && item.tbc && <span className="rounded-pill bg-unclear-bg px-3 py-2 text-xs font-bold text-unclear-fg">To be confirmed — no evidence yet</span>}
                </div>
                <label className="sr-only" htmlFor={`brief-${section.key}-${item.id}`}>{`${section.title} item ${index + 1}`}</label>
                <textarea
                  id={`brief-${section.key}-${item.id}`}
                  rows={2}
                  value={item.text}
                  onChange={(event) => dispatch({ type: 'edit-item', sectionKey: section.key, itemId: item.id, text: event.target.value })}
                  className="w-full resize-y rounded-input border border-brand-line bg-white px-3 py-2"
                />
                {item.userEdited && state.originalBrief.sections.some((section) =>
                  section.items.some((original) => original.id === item.id),
                ) && (
                  <button type="button" className="mt-2 text-sm text-brand-muted" onClick={() => dispatch({ type: 'reset-item', sectionKey: section.key, itemId: item.id })}>
                    Reset item
                  </button>
                )}
                {item.evidence[0] && <p className="mt-1 text-xs text-brand-muted">“{item.evidence[0].quote}”</p>}
                <button type="button" onClick={() => dispatch({ type: 'remove-item', sectionKey: section.key, itemId: item.id })} className="mt-2 mr-2 min-h-11 rounded-input px-3 text-sm font-bold text-missing-fg">Remove</button>
              </div>
            ))}
            <button type="button" onClick={() => dispatch({ type: 'add-item', sectionKey: section.key })} className="min-h-11 rounded-input border border-brand-line px-4 py-2 text-sm font-bold">Add item</button>
          </div>
        </section>
      ))}

      <section className="rounded-card border border-brand-line bg-white p-4 shadow-soft sm:p-5" aria-labelledby="checklist-heading">
        <h3 id="checklist-heading" className="text-xs font-bold uppercase tracking-wider text-brand-muted">Checklist</h3>
        {([
          ['deliverable', 'To deliver'],
          ['client', 'Client provides'],
          ['confirm', 'Confirm with client'],
        ] as const).map(([kind, title]) => (
          <div key={kind} className="mt-4">
            <h4 className="text-sm font-bold">{title}</h4>
            <div className="mt-2 space-y-2">
              {groupedChecklist[kind].map((item) => (
                <div key={item.id} className={item.kind === 'confirm' ? 'rounded-input border border-unclear-mark bg-unclear-bg p-3' : 'rounded-input border border-brand-line p-3'}>
                  <label className="flex items-start gap-3">
                    <input type="checkbox" checked={item.checked} disabled={item.kind === 'confirm'} onChange={() => dispatch({ type: 'toggle-checklist', itemId: item.id })} className="mt-2" />
                    <textarea
                      aria-label={`${title} checklist item`}
                      value={item.text}
                      onChange={(event) => dispatch({ type: 'edit-checklist', itemId: item.id, text: event.target.value })}
                      rows={2}
                      className="min-h-11 flex-1 resize-y rounded-input border border-brand-line bg-white px-3 py-2"
                    />
                  </label>
                  {evidenceMode && item.evidence?.[0] && (
                    <button
                      type="button"
                      onClick={() => onEvidenceJump?.(item.evidence?.[0]?.findingId ?? '')}
                      className="mt-2 min-h-11 rounded-pill border border-brand-line bg-brand-indigo-soft px-3 py-2 text-xs font-bold text-brand-indigo"
                    >
                      {item.evidence?.[0]?.docId === 'request' ? 'Request' : item.evidence?.[0]?.docId.replace('reply-', 'Reply ')}: “{item.evidence?.[0]?.quote}”
                    </button>
                  )}
                  {evidenceMode && item.evidence.length === 0 && item.kind === 'confirm' && (
                    <span className="mt-2 inline-block rounded-pill bg-unclear-bg px-3 py-2 text-xs font-bold text-unclear-fg">To be confirmed — no evidence yet</span>
                  )}
                  {evidenceMode && item.userEdited && item.kind !== 'confirm' && (
                    <span className="mt-2 inline-block rounded-pill bg-brand-indigo-soft px-3 py-2 text-xs font-bold text-brand-indigo">Source quote no longer attached</span>
                  )}
                  <button type="button" onClick={() => dispatch({ type: 'remove-checklist', itemId: item.id })} className="mt-2 min-h-11 rounded-input px-3 text-sm font-bold text-missing-fg">Remove</button>
                </div>
              ))}
              <button type="button" onClick={() => dispatch({ type: 'add-checklist', kind })} className="min-h-11 rounded-input border border-brand-line px-4 py-2 text-sm font-bold">Add checklist item</button>
            </div>
          </div>
        ))}
      </section>

      {fallbackText !== null && (
        <div role="dialog" aria-label="Copy fallback" className="rounded-card border border-brand-line bg-white p-4">
          <p className="font-bold">{uiCopy.copyFailure}</p>
          <textarea readOnly value={fallbackText} rows={8} className="mt-3 w-full rounded-input border border-brand-line p-3" />
        </div>
      )}

      <div className="sticky bottom-3 flex flex-wrap gap-2 rounded-card border border-brand-line bg-white p-3 shadow-soft">
        <button type="button" onClick={() => void copy(briefToMarkdown(state.brief, { includeQuotes }))} className="min-h-11 rounded-input bg-brand-indigo px-4 py-2 font-bold text-white">Copy brief</button>
        <button type="button" onClick={() => void copy(briefToPlainText(state.brief, { includeQuotes }))} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">Copy as plain text</button>
        <button type="button" onClick={() => void copy(checklistToMarkdown(state.checklist))} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">Copy checklist</button>
        <button type="button" onClick={() => downloadMarkdown(briefToMarkdown(state.brief, { includeQuotes }))} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">Download .md</button>
      </div>
    </div>
  );
}
