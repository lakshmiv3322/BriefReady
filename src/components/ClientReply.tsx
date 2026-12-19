import { useEffect, useMemo, useState } from 'react';
import { analyzeReply, applyProposals, createManualProposal, openQuestions, undoAppliedReply } from '../core/reply.js';
import { diffBriefs } from '../core/briefDiff.js';
import { generateBrief } from '../core/brief.js';
import { sanitizeInput, validateInput } from '../core/text.js';
import { copyText } from '../lib/clipboard.js';
import type { Analysis, Proposal } from '../core/types.js';

const bakeryReply =
  'Thanks! Deadline is 20 November 2027. About 6 pages: Home, Menu, Order, About, Gallery, Contact. We will pay via UPI and Razorpay. I will write the menu text, you can write the rest. Budget around 30k. Logo and photos by Friday.';

interface Props {
  analysis: Analysis;
  onAnalysisChange: (analysis: Analysis) => void;
  onAnnounce: (message: string) => void;
  onApplied: (analysis: Analysis) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

export function ClientReply({ analysis, onAnalysisChange, onAnnounce, onApplied, onDirtyChange }: Props) {
  const [text, setText] = useState('');
  const [result, setResult] = useState<ReturnType<typeof analyzeReply> | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [history, setHistory] = useState<Array<{
    docId: string;
    brief: ReturnType<typeof generateBrief>;
  }>>([]);
  const [diffApplied, setDiffApplied] = useState(false);
  const [notice, setNotice] = useState('');
  const [fallbackText, setFallbackText] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [manualSentence, setManualSentence] = useState<number | null>(null);
  const [manualQuestion, setManualQuestion] = useState('');

  const clean = sanitizeInput(text);
  const validation = validateInput(clean);
  const acceptedCount = proposals.filter((proposal) => proposal.accepted).length;
  const latestSnapshot = history[history.length - 1] ?? null;

  const diff = useMemo(() => {
    if (!result || !latestSnapshot || !diffApplied) return null;
    return diffBriefs(latestSnapshot.brief, generateBrief(analysis));
  }, [analysis, diffApplied, latestSnapshot, result]);

  const reviewReply = () => {
    if (!validation.ok) return;
    const replyCount = analysis.docs.filter((doc) => doc.kind === 'reply').length;
    if (replyCount >= 3) {
      setNotice('The three-reply limit has been reached. Undo or start over to continue.');
      onAnnounce('The three-reply limit has been reached.');
      return;
    }
    const replyIndex = analysis.docs.filter((doc) => doc.kind === 'reply').length + 1;
    const next = analyzeReply(analysis, text, replyIndex);
    setResult(next);
    setProposals(next.proposals);
    setDiffApplied(false);
    setNotice(next.notice === 'duplicate-reply'
      ? 'You already applied this reply.'
      : next.notice === 'identical-request'
        ? 'This reply is identical to the original request.'
        : `Reply reviewed: ${next.proposals.length} proposals`);
    onAnnounce(next.notice === 'duplicate-reply'
      ? 'You already applied this reply.'
      : `Reply reviewed: ${next.proposals.length} proposals`);
  };

  const toggleProposal = (id: string, accepted: boolean) => {
    setProposals((current) => current.map((proposal) =>
      proposal.id === id ? { ...proposal, accepted } : proposal,
    ));
  };

  const acceptClearAnswers = () => {
    setProposals((current) => current.map((proposal) =>
      proposal.kind === 'resolves'
        ? { ...proposal, accepted: true }
        : proposal,
    ));
  };

  const linkSentence = () => {
    if (!result || manualSentence === null || !manualQuestion) return;
    const sentence = result.unmatchedSentences[manualSentence];
    if (!sentence) return;
    if (proposals.some((proposal) =>
      proposal.replyFinding.docId === result.doc.id &&
      proposal.replyFinding.start === sentence.start,
    )) {
      setNotice('That sentence is already linked to a question.');
      return;
    }
    const proposal = createManualProposal(analysis, result.doc, sentence, manualQuestion);
    if (!proposal) return;
    setProposals((current) => [...current, proposal]);
    setNotice('Reply sentence linked to an open question. Accept it to apply.');
    onAnnounce('Reply sentence linked to an open question.');
  };

  const sendFollowUp = async () => {
    const questions = openQuestions(analysis).map((question) => question.text).filter(Boolean);
    if (questions.length === 0) {
      setNotice('No open questions remain.');
      onAnnounce('No open questions remain.');
      return;
    }
    const textToCopy = `Hi,\n\nBefore we start, could you clarify:\n\n${questions.map((question, index) => `${index + 1}. ${question}`).join('\n')}\n\nThanks!`;
    const copied = await copyText(textToCopy);
    setFallbackText(copied ? null : textToCopy);
    const message = copied
      ? 'Follow-up for open questions copied.'
      : 'Could not copy the follow-up. Copy it from the text field below.';
    setNotice(message);
    onAnnounce(message);
  };

  const addAnotherReply = () => {
    setText('');
    setResult(null);
    setProposals([]);
    setDiffApplied(false);
    setNotice('Ready for another reply.');
  };

  const apply = () => {
    if (!result || acceptedCount === 0 || applying) return;
    if (analysis.docs.some((doc) => doc.kind === 'reply' && doc.text === result.doc.text)) {
      setNotice('You already applied this reply.');
      onAnnounce('You already applied this reply.');
      return;
    }
    setApplying(true);
    setHistory((current) => [...current, { docId: result.doc.id, brief: generateBrief(analysis) }]);
    const next = applyProposals(analysis, result.doc, proposals);
    setDiffApplied(true);
    onAnalysisChange(next);
    onApplied(next);
    setNotice(`${acceptedCount} changes applied`);
    onAnnounce(`${acceptedCount} changes applied`);
    setApplying(false);
  };

  const undo = () => {
    if (!latestSnapshot) return;
    const restored = undoAppliedReply(analysis, latestSnapshot.docId);
    onAnalysisChange(restored);
    onApplied(restored);
    setHistory((current) => current.slice(0, -1));
    setDiffApplied(false);
    setNotice('Latest reply changes undone. Other review edits are unchanged.');
    onAnnounce('Latest reply changes undone. Other review edits are unchanged.');
  };

  const copyDiff = async () => {
    if (!diff) return;
    const changed = diff.lines
      .filter((line) => line.kind === 'added' || line.kind === 'changed')
      .map((line) => {
        const replyEvidence = line.evidence.find((evidence) => evidence.docId.startsWith('reply-'));
        return replyEvidence
          ? `- ${line.text}\n  ${replyEvidence.docId.replace('reply-', 'Reply ')}: "${replyEvidence.quote}"`
          : `- ${line.text}`;
      });
    const textToCopy = `# Brief changes\n\n${changed.join('\n')}\n`;
    const copied = await copyText(textToCopy);
    setFallbackText(copied ? null : textToCopy);
    const message = copied
      ? 'Brief changes copied.'
      : 'Could not copy the changes. Copy them from the text field below.';
    setNotice(message);
    onAnnounce(message);
  };

  const openCount = openQuestions(analysis).length;

  useEffect(() => {
    const dirty = text.trim().length > 0 || acceptedCount > 0 || diffApplied || history.length > 0;
    onDirtyChange?.(dirty);
  }, [acceptedCount, diffApplied, history.length, onDirtyChange, text]);

  return (
    <div className="space-y-6">
      {notice && (
        <p className="rounded-card border border-brand-line bg-confirmed-bg px-4 py-3 text-sm font-semibold" aria-live="polite">
          {notice}
        </p>
      )}
      {fallbackText !== null && (
        <div role="group" aria-label="Copy fallback" className="rounded-card border border-brand-line bg-white p-4">
          <label htmlFor="reply-copy-fallback" className="font-bold">Copy the text manually</label>
          <textarea id="reply-copy-fallback" readOnly value={fallbackText} rows={8} className="mt-3 w-full rounded-input border border-brand-line p-3" />
        </div>
      )}
      <section className="rounded-card border border-brand-line bg-white p-5 shadow-soft">
        <h2 className="text-xl font-bold text-brand-ink">Paste the client&apos;s reply</h2>
        <p className="mt-2 text-sm text-brand-muted">BriefReady will show which open decisions it answers. Nothing changes until you accept.</p>
        <label htmlFor="client-reply" className="mt-4 block text-sm font-bold">Client reply</label>
        <textarea
          id="client-reply"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={8}
          className="mt-2 min-h-48 w-full resize-y rounded-input border border-brand-line bg-brand-card px-4 py-3"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-brand-muted" aria-live="polite">
            {!validation.ok && validation.reason === 'EMPTY'
              ? 'Paste a reply to begin.'
              : !validation.ok && validation.reason === 'TOO_SHORT'
                ? 'Add a bit more detail.'
                : !validation.ok && validation.reason === 'TOO_LONG'
                  ? 'Reply is over the 8000-character limit.'
                  : `${text.length} / 8000`}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setText(bakeryReply)} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">
              Use sample reply
            </button>
            <button type="button" disabled={!validation.ok} onClick={reviewReply} className="min-h-11 rounded-input bg-brand-indigo px-5 py-3 font-bold text-white disabled:opacity-50">
              Review reply
            </button>
          </div>
        </div>
      </section>

      {result && (
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-card border border-brand-line bg-white p-5 shadow-soft">
            <h3 className="text-lg font-bold">Reply evidence</h3>
            <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7">{result.doc.text}</p>
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-bold">{acceptedCount} of {proposals.length} proposals accepted</p>
              <div className="flex gap-2">
                <button type="button" onClick={acceptClearAnswers} className="min-h-11 rounded-input border border-brand-line px-3 py-2 text-sm font-bold">
                  Accept all clear answers
                </button>
                <button type="button" onClick={() => setProposals((current) => current.map((proposal) => ({ ...proposal, accepted: false })))} className="min-h-11 rounded-input px-3 py-2 text-sm font-bold">
                  Clear selection
                </button>
              </div>
            </div>
            {([
              ['resolves', 'Answers an open question'],
              ['still-vague', 'Still vague'],
              ['conflict', 'Conflicts with what you had'],
              ['new', 'New in this reply'],
              ['related', 'Already confirmed'],
            ] as const).map(([kind, title]) => {
              const grouped = proposals.filter((proposal) => proposal.kind === kind);
              if (grouped.length === 0) return null;
              return (
                <section key={kind} className="space-y-2">
                  <h4 className="text-sm font-bold text-brand-ink">{title}</h4>
                  {grouped.map((proposal) => (
              <article key={proposal.id} className="rounded-card border border-brand-line bg-white p-4 shadow-soft">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">{proposal.kind.replace('-', ' ')}</p>
                <p className="mt-2 font-bold text-brand-ink">{proposal.note}</p>
                {proposal.replyFinding.quote && <p className="mt-2 text-sm text-brand-muted">Reply: “{proposal.replyFinding.quote}”</p>}
                {proposal.targetFindingId && (() => {
                  const previous = analysis.findings.find((finding) => finding.id === proposal.targetFindingId);
                  return previous?.quote ? (
                    <p className="mt-1 text-sm text-brand-muted">Previous: “{previous.quote}”</p>
                  ) : null;
                })()}
                {proposal.kind === 'conflict' ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <button type="button" onClick={() => toggleProposal(proposal.id, true)} className={`min-h-11 rounded-input border px-3 py-2 text-sm font-bold ${proposal.accepted ? 'border-brand-indigo bg-brand-indigo text-white' : 'border-brand-line'}`}>
                      Use reply value
                    </button>
                    <button type="button" onClick={() => toggleProposal(proposal.id, false)} className="min-h-11 rounded-input border border-brand-line px-3 py-2 text-sm font-bold">
                      Keep original
                    </button>
                  </div>
                ) : (
                  <label className="mt-3 flex min-h-11 items-center gap-2 text-sm font-semibold">
                    <input type="checkbox" checked={proposal.accepted} onChange={(event) => toggleProposal(proposal.id, event.target.checked)} />
                    Accept
                  </label>
                )}
              </article>
                  ))}
                </section>
              );
            })}
            {result.unmatchedSentences.length > 0 && (
              <div className="rounded-card border border-unclear-mark bg-unclear-bg p-4">
                <h4 className="font-bold">Sentences not matched</h4>
                <ul className="mt-2 list-disc pl-5 text-sm">
                  {result.unmatchedSentences.map((sentence) => <li key={`${sentence.start}-${sentence.end}`}>{sentence.text}</li>)}
                </ul>
                <label className="mt-3 block text-sm font-bold" htmlFor="manual-sentence">Sentence to link</label>
                <select id="manual-sentence" value={manualSentence ?? ''} onChange={(event) => setManualSentence(event.target.value === '' ? null : Number(event.target.value))} className="mt-1 min-h-11 w-full rounded-input border border-brand-line bg-white px-3">
                  <option value="">Choose a sentence</option>
                  {result.unmatchedSentences.map((sentence, index) => (
                    <option key={`${sentence.start}-${sentence.end}`} value={index}>{sentence.text}</option>
                  ))}
                </select>
                <label className="mt-3 block text-sm font-bold" htmlFor="manual-question">Open question</label>
                <select id="manual-question" value={manualQuestion} onChange={(event) => setManualQuestion(event.target.value)} className="mt-1 min-h-11 w-full rounded-input border border-brand-line bg-white px-3">
                  <option value="">Choose a question</option>
                  {openQuestions(analysis).map((question) => (
                    <option key={question.id} value={question.id}>{question.text}</option>
                  ))}
                </select>
                <button type="button" disabled={manualSentence === null || !manualQuestion} onClick={linkSentence} className="mt-3 min-h-11 rounded-input bg-brand-indigo px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                  Link to a question
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {result && (
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={acceptedCount === 0} onClick={apply} className="min-h-11 rounded-input bg-brand-indigo px-5 py-3 font-bold text-white disabled:opacity-50">Apply accepted changes</button>
          {latestSnapshot && <button type="button" onClick={undo} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">Undo latest applied reply</button>}
          {latestSnapshot && <button type="button" onClick={addAnotherReply} disabled={analysis.docs.filter((doc) => doc.kind === 'reply').length >= 3} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold disabled:opacity-50">Add another reply</button>}
          <button type="button" onClick={() => void sendFollowUp()} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">Copy follow-up for open questions</button>
          {diff && <button type="button" onClick={() => void copyDiff()} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">Copy changes summary</button>}
        </div>
      )}

      {diff && (
        <section className="rounded-card border border-brand-line bg-white p-5 shadow-soft">
          <h3 className="text-lg font-bold">Before / after brief</h3>
          <p className="mt-2 text-sm text-brand-muted">{openCount} open question{openCount === 1 ? '' : 's'} remain.</p>
          <div className="mt-4 space-y-2">
            {diff.lines.filter((line) => line.kind !== 'unchanged').map((line) => (
              <div key={line.id} className="rounded-input border border-brand-line p-3">
                <p className="text-xs font-bold uppercase text-brand-muted">{line.kind === 'still-tbc' ? 'Still to confirm' : line.kind}</p>
                <p className="mt-1 font-semibold">{line.text}</p>
                {line.evidence[0] && (
                  <p className="mt-1 text-sm text-brand-muted">
                    {line.evidence[0].docId === 'request'
                      ? 'Request'
                      : line.evidence[0].docId.replace('reply-', 'Reply ')}: “{line.evidence[0].quote}”
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
