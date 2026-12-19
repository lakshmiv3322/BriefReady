import { useEffect, useRef, useState } from 'react';
import { PRIORITY_LABELS } from '../core/constants.js';
import { createEditablePack, getOpenStatusLabel, mergePackEdits, packToMarkdown } from '../core/alignmentPack.js';
import { copy as uiCopy } from '../core/copy.js';
import { copyText } from '../lib/clipboard.js';
import type { EditablePack } from '../core/alignmentPack.js';
import type { Analysis, Evidence } from '../core/types.js';

interface Props {
  analysis: Analysis;
  onDirtyChange: (dirty: boolean) => void;
  onAnnounce: (message: string) => void;
  evidenceMode?: boolean;
  onEvidenceJump?: (findingId: string) => void;
}

function EvidenceChips({
  evidence,
  enabled,
  onEvidenceJump,
}: {
  evidence: Evidence[];
  enabled: boolean;
  onEvidenceJump?: (findingId: string) => void;
}) {
  if (!enabled) return null;
  if (evidence.length === 0) {
    return <p className="mt-2 text-xs font-semibold text-unclear-fg">No exact source quote attached.</p>;
  }
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {evidence.map((item) => (
        <button
          type="button"
          key={`${item.docId}-${item.start}-${item.end}`}
          onClick={() => onEvidenceJump?.(item.findingId)}
          className="min-h-11 rounded-pill border border-brand-line bg-brand-indigo-soft px-3 py-2 text-left text-xs font-bold text-brand-indigo"
        >
          {item.docId === 'request' ? 'Request' : item.docId.replace('reply-', 'Reply ')}: “{item.quote}”
        </button>
      ))}
    </div>
  );
}

function EditableText({
  ariaLabel,
  value,
  onChange,
  rows = 2,
  printValue,
}: {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  printValue?: string;
}) {
  return (
    <>
      <textarea
        aria-label={ariaLabel}
        className="alignment-pack-editor min-h-11 w-full resize-y rounded-input border border-brand-line bg-white px-3 py-2 text-brand-ink placeholder:text-brand-muted focus:border-brand-indigo focus:outline-none focus:ring-2 focus:ring-brand-indigo-soft"
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {printValue !== '' && (
        <p className="alignment-pack-print-text hidden whitespace-pre-wrap break-words">{printValue ?? value}</p>
      )}
    </>
  );
}

export function AlignmentPack({ analysis, onDirtyChange, onAnnounce, evidenceMode = false, onEvidenceJump }: Props) {
  const [pack, setPack] = useState(() => createEditablePack(analysis));
  const baseline = useRef(JSON.stringify(pack));
  const currentAnalysis = useRef(analysis);
  const skipDirtyCheck = useRef(false);
  const [notice, setNotice] = useState('');
  const [fallbackText, setFallbackText] = useState<string | null>(null);

  useEffect(() => {
    if (currentAnalysis.current === analysis) return;
    currentAnalysis.current = analysis;
    const nextPack = createEditablePack(analysis);
    const mergedPack = mergePackEdits(pack, JSON.parse(baseline.current) as EditablePack, nextPack);
    baseline.current = JSON.stringify(nextPack);
    skipDirtyCheck.current = true;
    setPack(mergedPack);
    onDirtyChange(JSON.stringify(mergedPack) !== baseline.current);
  }, [analysis, onDirtyChange, pack]);

  useEffect(() => {
    if (skipDirtyCheck.current) {
      skipDirtyCheck.current = false;
      return;
    }
    onDirtyChange(JSON.stringify(pack) !== baseline.current);
  }, [onDirtyChange, pack]);

  const updateLine = (
    group: 'openDecisions' | 'questions' | 'checklist',
    id: string,
    text: string,
  ) => {
    setPack((current) => ({
      ...current,
      [group]: current[group].map((item) => item.id === id ? { ...item, text } : item),
    }));
  };

  const copyPack = async () => {
    const markdown = packToMarkdown(pack);
    const success = await copyText(markdown);
    const message = success ? uiCopy.alignmentPack.copied : uiCopy.alignmentPack.copyFailed;
    setFallbackText(success ? null : markdown);
    setNotice(message);
    onAnnounce(message);
  };

  return (
    <div className="alignment-pack-root space-y-6">
      <header className="alignment-pack-heading rounded-card bg-brand-ink p-6 text-white shadow-soft sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-brand-indigo-soft">BriefReady · Client handoff</p>
        <EditableText
          ariaLabel={uiCopy.alignmentPack.editTitle}
          value={pack.title}
          onChange={(title) => setPack((current) => ({ ...current, title }))}
        />
        <p className="mt-3 max-w-2xl text-sm text-white/90">{uiCopy.alignmentPack.intro}</p>
      </header>

      <div className="alignment-pack-toolbar flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void copyPack()}
          className="min-h-11 rounded-input bg-brand-indigo px-4 py-2 font-bold text-white"
        >
          {uiCopy.alignmentPack.copy}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-11 rounded-input border border-brand-line bg-white px-4 py-2 font-bold"
        >
          {uiCopy.alignmentPack.print}
        </button>
        <p className="text-sm text-brand-muted">Review and edit this pack before sharing it.</p>
      </div>
      {notice && <p className="text-sm font-semibold text-brand-muted">{notice}</p>}

      <article className="alignment-pack-preview space-y-5 rounded-card border border-brand-line bg-white p-5 shadow-soft sm:p-8">
        <section className="alignment-pack-card border-b border-brand-line pb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-muted">{uiCopy.alignmentPack.projectSummary}</h2>
          <div className="mt-3">
            <EditableText
              ariaLabel={uiCopy.alignmentPack.editSummary}
              value={pack.summary}
              onChange={(summary) => setPack((current) => ({ ...current, summary }))}
            />
          </div>
        </section>

        <section className="alignment-pack-card border-b border-brand-line pb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-muted">{uiCopy.alignmentPack.confirmedScope}</h2>
          {pack.scope.length === 0 ? (
            <p className="mt-3 text-sm text-brand-muted">{uiCopy.alignmentPack.emptyScope}</p>
          ) : pack.scope.map((section) => (
            <div key={section.title} className="mt-4">
              <h3 className="mb-2 font-bold">{section.title}</h3>
              <div className="space-y-2">
                {section.items.map((item, index) => (
                  <div key={item.id}>
                    <EditableText
                      ariaLabel={`${uiCopy.alignmentPack.editScope} ${section.title} ${index + 1}`}
                      value={item.text}
                      onChange={(text) => setPack((current) => ({
                        ...current,
                        scope: current.scope.map((candidate) => candidate.title !== section.title
                          ? candidate
                          : { ...candidate, items: candidate.items.map((line) => line.id === item.id ? { ...line, text } : line) }),
                      }))}
                    />
                    <EvidenceChips evidence={item.evidence} enabled={evidenceMode} onEvidenceJump={onEvidenceJump} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section className="alignment-pack-card border-b border-brand-line pb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-muted">{uiCopy.alignmentPack.openDecisions}</h2>
          {pack.openDecisions.length === 0 ? (
            <p className="mt-3 text-sm text-brand-muted">{uiCopy.alignmentPack.emptyDecisions}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {pack.openDecisions.map((decision) => (
                <li key={decision.id} className="flex items-start gap-3 rounded-input bg-unclear-bg p-3">
                  <span className="shrink-0 rounded-pill bg-white px-2 py-1 text-xs font-bold text-unclear-fg">
                    {getOpenStatusLabel(decision.status)}
                  </span>
                  <EditableText
                    ariaLabel={`${uiCopy.alignmentPack.editDecision}: ${decision.text}`}
                    value={decision.text}
                    onChange={(text) => updateLine('openDecisions', decision.id, text)}
                  />
                  <EvidenceChips evidence={decision.evidence} enabled={evidenceMode} onEvidenceJump={onEvidenceJump} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="alignment-pack-card border-b border-brand-line pb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-muted">{uiCopy.alignmentPack.priorityQuestions}</h2>
          {pack.questions.length === 0 ? (
            <p className="mt-3 text-sm text-brand-muted">{uiCopy.alignmentPack.emptyQuestions}</p>
          ) : (
            <ol className="mt-3 space-y-3">
              {pack.questions.map((question, index) => (
                <li key={question.id} className="flex items-start gap-3 rounded-input border border-brand-line p-3">
                  <span className="mt-2 text-sm font-bold text-brand-indigo">{index + 1}.</span>
                  <div className="min-w-0 flex-1">
                    <span className="mb-2 inline-flex rounded-pill bg-brand-indigo-soft px-2 py-1 text-xs font-bold text-brand-indigo">
                      {PRIORITY_LABELS[question.priority]}
                    </span>
                    <EditableText
                      ariaLabel={`${uiCopy.alignmentPack.editQuestion} ${index + 1}`}
                      value={question.text}
                      onChange={(text) => updateLine('questions', question.id, text)}
                      rows={3}
                    />
                    <EvidenceChips evidence={question.evidence} enabled={evidenceMode} onEvidenceJump={onEvidenceJump} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="alignment-pack-card">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-muted">{uiCopy.alignmentPack.checklist}</h2>
          {pack.checklist.length === 0 ? (
            <p className="mt-3 text-sm text-brand-muted">{uiCopy.alignmentPack.emptyChecklist}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {pack.checklist.map((item) => (
                <li key={item.id} className={`flex items-start gap-3 rounded-input border p-3 ${item.id.startsWith('confirm-') ? 'border-unclear-mark bg-unclear-bg' : 'border-brand-line'}`}>
                  <input
                    aria-label={`${uiCopy.alignmentPack.checklist}: ${item.text}`}
                    type="checkbox"
                    checked={item.checked}
                    onChange={(event) => setPack((current) => ({
                      ...current,
                      checklist: current.checklist.map((candidate) =>
                        candidate.id === item.id ? { ...candidate, checked: event.target.checked } : candidate,
                      ),
                    }))}
                    className="mt-3 h-4 w-4 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <EditableText
                      ariaLabel={`${uiCopy.alignmentPack.editChecklist}: ${item.text}`}
                      value={item.text}
                      onChange={(text) => updateLine('checklist', item.id, text)}
                      printValue=""
                    />
                    <EvidenceChips evidence={item.evidence} enabled={evidenceMode} onEvidenceJump={onEvidenceJump} />
                    <p className="alignment-pack-print-text hidden whitespace-pre-wrap break-words">
                      - [{item.checked ? 'x' : ' '}] {item.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </article>

      {fallbackText !== null && (
        <div role="dialog" aria-label="Alignment pack copy fallback" className="alignment-pack-toolbar rounded-card border border-brand-line bg-white p-4">
          <p className="font-bold">{uiCopy.alignmentPack.copyFailed}</p>
          <textarea readOnly value={fallbackText} rows={8} className="mt-3 w-full rounded-input border border-brand-line p-3" />
        </div>
      )}
    </div>
  );
}
