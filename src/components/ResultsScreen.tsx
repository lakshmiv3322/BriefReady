import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { generateBrief, generateChecklist } from '../core/brief.js';
import type { Brief, ChecklistItem } from '../core/brief.js';
import { BriefPanel } from './BriefPanel.js';
import { QuestionsPanel } from './QuestionsPanel.js';
import { AlignmentPack } from './AlignmentPack.js';
import { ExpectationGap } from './ExpectationGap.js';
import { KickoffReadiness } from './KickoffReadiness.js';
import { ScopeRisks } from './ScopeRisks.js';
import { ClientReply } from './ClientReply.js';
import { auditBrief } from '../core/evidence.js';
import evaluationSummary from '../data/evaluation-summary.json';
import { copy } from '../core/copy.js';
import type { Analysis, Category, DecisionId, Finding, Status } from '../core/types.js';
import { getExpectationGaps } from '../core/expectationGap.js';
import { PLAYBOOK_OPTIONS, detectPlaybook, recomputeWithPlaybook } from '../core/playbooks/index.js';
import { groupFindings } from '../core/groupFindings.js';
import { addUserFinding, dismissFinding, editFinding, restoreFinding, dismissedFindings } from '../core/findingControls.js';
import { splitSentences } from '../core/text.js';
import type { PlaybookId } from '../core/types.js';
import { tabKey } from './ui/index.js';

interface Props {
  analysis: Analysis;
  onBack: () => void;
  onStartOver: () => void;
  aiState?: 'idle' | 'running' | 'done';
  aiNotice?: string | null;
  onSkipAi?: () => void;
  onAnalysisChange?: (analysis: Analysis) => void;
  onPlaybookChange?: (playbook: Analysis['playbook']) => void;
  onDirtyChange?: (dirty: boolean) => void;
  activeStep?: 'Review' | 'Questions' | 'Client reply' | 'Brief & handoff';
  onActiveStepChange?: (step: string) => void;
  evidenceMode?: boolean;
  onEvidenceModeChange?: (enabled: boolean) => void;
  onOpenInsights?: () => void;
  onToast?: (message: string) => void;
  mainContentId?: string;
}

type ActiveTab = 'Review' | 'Questions' | 'Client reply' | 'Brief & handoff' | 'Alignment Pack' | 'Expectation Gap' | 'Kickoff Readiness' | 'Scope Risks';

interface Segment {
  text: string;
  start: number;
  end: number;
  status: Status | null;
  findingIds: string[];
}

function makeSegments(text: string, findings: Finding[]): Segment[] {
  const quotes = findings.filter(
    (finding): finding is Finding & { start: number; end: number } =>
      finding.start !== null && finding.end !== null,
  ).filter((finding) => finding.state === 'active');
  const boundaries = new Set<number>([0, text.length]);
  for (const finding of quotes) {
    boundaries.add(finding.start);
    boundaries.add(finding.end);
  }
  const sorted = [...boundaries].sort((a, b) => a - b);
  const segments: Segment[] = [];
  for (let index = 0; index < sorted.length - 1; index += 1) {
    const start = sorted[index] ?? 0;
    const end = sorted[index + 1] ?? start;
    const related = quotes.filter((finding) => finding.start < end && finding.end > start);
    const status: Status | null =
      related.some((finding) => finding.status === 'unclear')
        ? 'unclear'
        : related.some((finding) => finding.status === 'confirmed')
          ? 'confirmed'
          : null;
    segments.push({
      text: text.slice(start, end),
      start,
      end,
      status,
      findingIds: related.map((finding) => finding.id),
    });
  }
  return segments;
}

const statusLabel: Record<Status, string> = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
};

const statusIcon: Record<Status, typeof CheckCircle2> = {
  confirmed: CheckCircle2,
  unclear: HelpCircle,
  missing: XCircle,
};

function FindingCard({
  finding,
  status,
  activeId,
  onDismiss,
  onEdit,
}: {
  finding: Finding;
  status: Status;
  activeId: string | null;
  onDismiss: (findingId: string) => void;
  onEdit: (findingId: string, label: string, question: string) => void;
}) {
  const Icon = statusIcon[status];
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(finding.label);
  const [question, setQuestion] = useState(finding.question ?? '');
  const [editError, setEditError] = useState('');
  return (
    <article
      id={`finding-${finding.id}`}
      role="group"
      className={`block w-full border-b py-4 text-left ${activeId === finding.id ? 'border-brand-indigo bg-brand-indigo-soft/40 ring-2 ring-brand-indigo-soft' : 'border-brand-line'} ${status === 'unclear' ? 'bg-unclear-bg/30' : status === 'missing' ? 'bg-missing-bg/20' : ''}`}
    >
      <div className="flex items-center gap-2">
        <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
        <span className={`text-sm font-bold ${status === 'confirmed' ? 'text-confirmed-fg' : status === 'unclear' ? 'text-unclear-fg' : 'text-missing-fg'}`}>{statusLabel[status]}</span>
        <h3 className="font-bold">{finding.label}</h3>
      </div>
      <blockquote className="mt-3 border-l-2 border-brand-indigo-soft pl-3 text-sm">{finding.quote ?? copy.missingQuote}</blockquote>
      <p className="mt-2 text-sm text-brand-muted">{finding.reason}</p>
      <p className="mt-1 text-xs text-brand-muted">{copy.statusHelp[status]}</p>
      {finding.question && (
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-brand-indigo">Suggested question</summary>
          <p className="pb-2 text-sm">{finding.question}</p>
        </details>
      )}
      {editing ? (
        <div className="mt-3 space-y-2 rounded-input border border-brand-line bg-white p-3">
          <label className="block text-xs font-bold">
            Finding label
            <input className="mt-1 min-h-11 w-full rounded-input border border-brand-line px-3" value={label} maxLength={120} onChange={(event) => setLabel(event.target.value)} />
          </label>
          {finding.status !== 'confirmed' && (
            <label className="block text-xs font-bold">
              Question
              <input className="mt-1 min-h-11 w-full rounded-input border border-brand-line px-3" value={question} maxLength={140} onChange={(event) => setQuestion(event.target.value)} />
            </label>
          )}
          {editError && <p className="text-sm font-semibold text-missing-fg" role="alert">{editError}</p>}
          <div className="flex gap-2">
            <button type="button" className="min-h-11 rounded-input bg-brand-indigo px-3 text-sm font-bold text-white" onClick={() => {
              const cleanLabel = label.trim();
              if (!cleanLabel) {
                setEditError('Finding label cannot be empty.');
                return;
              }
              if (cleanLabel.length > 120) {
                setEditError('Finding label must be 120 characters or fewer.');
                return;
              }
              if (finding.status !== 'confirmed' && question.trim().length > 140) {
                setEditError('Question must be 140 characters or fewer.');
                return;
              }
              setEditError('');
              onEdit(finding.id, cleanLabel, question);
              setEditing(false);
            }}>Save finding</button>
            <button type="button" className="min-h-11 rounded-input border border-brand-line px-3 text-sm font-bold" onClick={() => { setLabel(finding.label); setQuestion(finding.question ?? ''); setEditing(false); }}>Reset</button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex gap-2">
          <button type="button" className="min-h-11 rounded-input border border-brand-line px-3 text-sm font-bold" onClick={() => setEditing(true)}>Edit finding</button>
          <button type="button" className="min-h-11 rounded-input px-3 text-sm font-bold text-missing-fg" onClick={() => onDismiss(finding.id)}>Not relevant</button>
        </div>
      )}
    </article>
  );
}

export function ResultsScreen({
  analysis: baseAnalysis,
  onBack,
  onStartOver,
  aiState = 'idle',
  aiNotice,
  onSkipAi,
  onAnalysisChange,
  onPlaybookChange,
  onDirtyChange,
  activeStep,
  onActiveStepChange,
  evidenceMode: controlledEvidenceMode,
  onEvidenceModeChange,
  onOpenInsights,
  onToast,
  mainContentId = 'main-content',
}: Props) {
  const initialDetection = detectPlaybook(baseAnalysis.text, baseAnalysis.projectType);
  const initialPlaybook = baseAnalysis.playbook.origin === 'manual' ? baseAnalysis.playbook : {
    id: initialDetection.id,
    origin: 'auto' as const,
    triggers: initialDetection.triggers,
    confidence: initialDetection.confidence,
  };
  const [manualPlaybookId, setManualPlaybookId] = useState<PlaybookId>(initialPlaybook.id);
  const [playbookOrigin, setPlaybookOrigin] = useState<'auto' | 'manual'>(initialPlaybook.origin);
  const [analysis, setAnalysis] = useState(() => recomputeWithPlaybook(
    baseAnalysis,
    initialPlaybook,
  ));
  const previousBaseAnalysis = useRef(baseAnalysis);
  const [filter, setFilter] = useState<Status | 'all'>('all');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selectedGapId, setSelectedGapId] = useState<string | null>(null);
  const [activeTab, setActiveTabState] = useState<ActiveTab>(activeStep ?? 'Review');
  const integrated = onActiveStepChange !== undefined;
  const setActiveTab = (next: ActiveTab) => {
    setActiveTabState(next);
    if (next === 'Alignment Pack') onActiveStepChange?.('Brief & handoff');
    else if (['Review', 'Questions', 'Client reply', 'Brief & handoff'].includes(next)) onActiveStepChange?.(next);
  };
  const [dirtyParts, setDirtyParts] = useState({ brief: false, questions: false, reply: false, alignment: false });
  const dirty = dirtyParts.brief || dirtyParts.questions || dirtyParts.reply || dirtyParts.alignment;
  const [pendingNavigation, setPendingNavigation] = useState<'back' | 'start-over' | null>(null);
  const [pendingPlaybookId, setPendingPlaybookId] = useState<PlaybookId | null>(null);
  const [localEvidenceMode, setLocalEvidenceMode] = useState(false);
  const evidenceMode = controlledEvidenceMode ?? localEvidenceMode;
  const setEvidenceMode = (enabled: boolean) => {
    setLocalEvidenceMode(enabled);
    onEvidenceModeChange?.(enabled);
  };
  const [editedAudit, setEditedAudit] = useState<{ brief: Brief; checklist: ChecklistItem[] } | null>(null);
  const [userFindingStatus, setUserFindingStatus] = useState<'confirmed' | 'unclear'>('confirmed');
  const [userFindingLabel, setUserFindingLabel] = useState('');
  const [userFindingSentence, setUserFindingSentence] = useState(0);
  const [userFindingCategory, setUserFindingCategory] = useState<Category>('other');
  const [userFindingDecision, setUserFindingDecision] = useState<DecisionId>('other');
  const [originalOpen, setOriginalOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(min-width: 1024px)').matches,
  );
  const [announcement, setAnnouncement] = useState('');
  const setBriefDirty = useCallback((value: boolean) => {
    setDirtyParts((current) => ({ ...current, brief: value }));
  }, []);
  const setReplyDirty = useCallback((value: boolean) => {
    setDirtyParts((current) => ({ ...current, reply: value }));
  }, []);
  const setQuestionsDirty = useCallback((value: boolean) => {
    setDirtyParts((current) => ({ ...current, questions: value }));
  }, []);
  const setAlignmentDirty = useCallback((value: boolean) => {
    setDirtyParts((current) => ({ ...current, alignment: value }));
  }, []);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabs = ['Review', 'Questions', 'Client reply', 'Brief & handoff'] as const;
  const segments = useMemo(() => makeSegments(analysis.text, analysis.findings), [analysis]);
  const expectationGaps = useMemo(() => getExpectationGaps(analysis.findings), [analysis.findings]);
  const generatedBrief = useMemo(() => generateBrief(analysis), [analysis]);
  const generatedChecklist = useMemo(() => generateChecklist(analysis), [analysis]);
  const updateEditedAudit = useCallback((brief: Brief, checklist: ChecklistItem[]) => {
    setEditedAudit({ brief, checklist });
  }, []);
  const commitAnalysis = useCallback((next: Analysis) => {
    setAnalysis(next);
    onAnalysisChange?.(next);
  }, [onAnalysisChange]);
  const evidenceAudit = useMemo(
    () => auditBrief(
      analysis,
      editedAudit?.brief ?? generatedBrief,
      editedAudit?.checklist ?? generatedChecklist,
    ),
    [analysis, editedAudit, generatedBrief, generatedChecklist],
  );
  const replyEvaluationFailures: Array<{
    id: string;
    misses: string[];
    unmatchedProposals: string[];
  }> = evaluationSummary.replyResolution.failureExamples;
  const heldoutEvaluationFailures: Array<{
    id: string;
    missedConfirmed: string[];
    falseConfirms: string[];
  }> = evaluationSummary.failureExamples as Array<{
    id: string;
    missedConfirmed: string[];
    falseConfirms: string[];
  }>;
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    if (aiNotice) setAnnouncement(aiNotice);
  }, [aiNotice]);

  useEffect(() => {
    if (/copied to clipboard|could not copy/iu.test(announcement)) onToast?.(announcement);
  }, [announcement, onToast]);

  useEffect(() => {
    if (activeStep && activeTab !== 'Alignment Pack' && activeTab !== activeStep) {
      setActiveTabState(activeStep);
    }
  }, [activeStep, activeTab]);

  useEffect(() => {
    const newBase = previousBaseAnalysis.current !== baseAnalysis;
    previousBaseAnalysis.current = baseAnalysis;
    const detected = baseAnalysis.playbook.origin === 'manual' || playbookOrigin === 'manual'
      ? null
      : detectPlaybook(baseAnalysis.text, baseAnalysis.projectType);
    const selection = baseAnalysis.playbook.origin === 'manual'
      ? baseAnalysis.playbook
      : playbookOrigin === 'manual'
        ? { id: manualPlaybookId, origin: 'manual' as const, triggers: [], confidence: 'high' as const }
      : {
          id: detected?.id ?? manualPlaybookId,
          origin: 'auto' as const,
          triggers: detected?.triggers ?? [],
          confidence: detected?.confidence ?? 'none',
        };
    if (detected) setManualPlaybookId(detected.id);
    if (baseAnalysis.playbook.origin === 'manual') {
      setManualPlaybookId(baseAnalysis.playbook.id);
      setPlaybookOrigin('manual');
    }
    setAnalysis((current) => recomputeWithPlaybook(newBase ? baseAnalysis : current, selection));
    onPlaybookChange?.(selection);
  }, [baseAnalysis, manualPlaybookId, onPlaybookChange, playbookOrigin]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(min-width: 1024px)');
    const updateViewport = () => setIsDesktop(media.matches);
    updateViewport();
    media.addEventListener('change', updateViewport);
    return () => media.removeEventListener('change', updateViewport);
  }, []);

  if (!analysis.isProjectRequest) {
    return (
      <main id={mainContentId} className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-bold">This doesn&apos;t look like a project request yet</h1>
        <p className="mt-4 text-brand-muted">Paste a message that says what the client wants built or made.</p>
        <button type="button" onClick={onBack} className="mt-6 min-h-11 rounded-input bg-brand-indigo px-5 py-3 font-bold text-white">Back to input</button>
      </main>
    );
  }

  const counts = {
    confirmed: analysis.findings.filter((finding) => finding.status === 'confirmed' && finding.state === 'active').length,
    unclear: analysis.findings.filter((finding) => finding.status === 'unclear' && finding.state === 'active').length,
    missing: analysis.findings.filter((finding) => finding.status === 'missing' && finding.state === 'active').length,
  };
  const selectedGap = expectationGaps.find((gap) => gap.findingId === selectedGapId) ?? null;
  const visible = analysis.findings.filter((finding) =>
    finding.state === 'active' && (filter === 'all' || finding.status === filter),
  );
  const scrollToCard = (findingId: string) => {
    setActiveId(findingId);
    const card = document.getElementById(`finding-${findingId}`);
    if (typeof card?.scrollIntoView === 'function') {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };
  const onDismissFinding = (findingId: string) => {
    const next = recomputeWithPlaybook(dismissFinding(analysis, findingId), analysis.playbook);
    commitAnalysis(next);
    setAnnouncement('Finding dismissed. Review counts and generated tools updated.');
  };
  const onRestoreFinding = (findingId: string) => {
    const next = recomputeWithPlaybook(restoreFinding(analysis, findingId), analysis.playbook);
    commitAnalysis(next);
    setAnnouncement('Finding restored.');
  };
  const onEditFinding = (findingId: string, label: string, question: string) => {
    const next = recomputeWithPlaybook(editFinding(analysis, findingId, { label, question }), analysis.playbook);
    commitAnalysis(next);
    setAnnouncement('Finding updated. The quote was not changed.');
  };
  const onAddUserFinding = () => {
    const sentence = splitSentences(analysis.text)[userFindingSentence];
    if (!sentence || !userFindingLabel.trim()) return;
    const next = recomputeWithPlaybook(addUserFinding(
      analysis,
      userFindingStatus,
      userFindingLabel,
      sentence.text,
      sentence.start,
      sentence.end,
      userFindingStatus === 'unclear' ? 'What should be confirmed about this detail?' : null,
      userFindingCategory,
      userFindingDecision,
    ), analysis.playbook);
    commitAnalysis(next);
    setAnnouncement('Finding added by you from exact request text.');
  };
  const requestNavigation = (target: 'back' | 'start-over') => {
    if (dirty) {
      setPendingNavigation(target);
      dialogRef.current?.showModal();
    } else if (target === 'back') {
      onBack();
    } else {
      onStartOver();
    }
  };
  const confirmNavigation = () => {
    if (pendingPlaybookId) {
      const next = pendingPlaybookId;
      setPendingPlaybookId(null);
      dialogRef.current?.close();
      setManualPlaybookId(next);
      setPlaybookOrigin('manual');
      commitAnalysis(recomputeWithPlaybook(analysis, { id: next, origin: 'manual', triggers: [], confidence: 'high' }));
      setAnnouncement(`Project type changed to ${PLAYBOOK_OPTIONS.find((option) => option.id === next)?.label ?? 'General'}.`);
      return;
    }
    const target = pendingNavigation;
    setPendingNavigation(null);
    dialogRef.current?.close();
    if (target === 'back') onBack();
    if (target === 'start-over') onStartOver();
  };
  const changePlaybook = (next: PlaybookId) => {
    if (next === manualPlaybookId) return;
    if (dirty) {
      setPendingPlaybookId(next);
      dialogRef.current?.showModal();
      return;
    }
    setManualPlaybookId(next);
    setPlaybookOrigin('manual');
    commitAnalysis(recomputeWithPlaybook(analysis, { id: next, origin: 'manual', triggers: [], confidence: 'high' }));
    setAnnouncement(`Project type changed to ${PLAYBOOK_OPTIONS.find((option) => option.id === next)?.label ?? 'General'}.`);
  };

  return (
    <main
      id={mainContentId}
      className={`mx-auto w-full max-w-app flex-1 px-4 py-8 sm:px-6 lg:px-8 ${activeTab === 'Alignment Pack' ? 'alignment-pack-print-mode' : ''}`}
    >
      {!integrated && (
      <section aria-label="Project status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-brand-line bg-unclear-bg px-4 py-3 text-sm text-brand-ink">
        <p className="font-bold">
          Draft ·
          {' '}
          {counts.unclear + counts.missing + analysis.scopeRisks.length > 0
            ? `Not ready for kickoff — ${counts.unclear} vague ${counts.unclear === 1 ? 'term' : 'terms'}, ${counts.missing} missing ${counts.missing === 1 ? 'decision' : 'decisions'}, ${analysis.scopeRisks.length} scope ${analysis.scopeRisks.length === 1 ? 'risk' : 'risks'}`
            : 'No open decisions or scope-risk phrases were detected.'}
          {aiState === 'running' && ' · AI check running'}
          {aiNotice && aiState === 'done' && ` · ${aiNotice}`}
        </p>
        <div className="flex flex-wrap gap-2">
          {aiState === 'running' && (
            <button type="button" onClick={onSkipAi} className="min-h-11 rounded-pill border border-brand-line bg-white px-3 py-2 text-sm font-bold">
              Skip AI check
            </button>
          )}
          <button
            type="button"
            onClick={() => integrated ? onOpenInsights?.() : setActiveTab('Expectation Gap')}
            className="min-h-11 rounded-pill border border-brand-line bg-unclear-bg px-3 py-2 text-sm font-bold text-unclear-fg"
          >
            Expectation Gaps {expectationGaps.length}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('Scope Risks')}
            className="min-h-11 rounded-pill border border-brand-line bg-unclear-bg px-3 py-2 text-sm font-bold text-unclear-fg"
          >
            Scope Risks {analysis.scopeRisks.length}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('Kickoff Readiness')}
            className="min-h-11 rounded-pill border border-brand-line bg-unclear-bg px-3 py-2 text-sm font-bold text-unclear-fg"
          >
            Kickoff Readiness
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('Alignment Pack')}
            className="min-h-11 rounded-pill border border-brand-line bg-unclear-bg px-3 py-2 text-sm font-bold text-unclear-fg"
          >
            Alignment Pack
          </button>
        </div>
      </section>
      )}
      {integrated && activeTab === 'Review' && (
        <section aria-label="Project status" className="mb-4 border-l-4 border-unclear-fg bg-white px-4 py-3 text-sm text-brand-ink">
          <p className="font-semibold">
            {counts.unclear + counts.missing + analysis.scopeRisks.length > 0
              ? `Draft · ${counts.unclear} unclear, ${counts.missing} missing, ${analysis.scopeRisks.length} scope risks — review before kickoff.`
              : 'Draft · No open decisions or scope-risk phrases were detected.'}
            {aiState === 'running' && ' AI check running.'}
          </p>
        </section>
      )}
      <section hidden={integrated} aria-label="Project type playbook" className="mb-6 rounded-card border border-brand-line bg-white px-4 py-3 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <label htmlFor="project-type" className="text-sm font-bold text-brand-ink">Project type</label>
            <p className="mt-1 text-xs text-brand-muted">
              {analysis.playbook.origin === 'manual' ? 'Chosen by you' : 'Auto-detected'} · {analysis.playbook.confidence} confidence
            </p>
          </div>
          <select
            id="project-type"
            value={analysis.playbook.id}
            onChange={(event) => changePlaybook(event.target.value as PlaybookId)}
            className="min-h-11 rounded-input border border-brand-line bg-white px-3 py-2 font-bold text-brand-ink"
          >
            {PLAYBOOK_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </div>
        <details className="mt-3 rounded-input bg-brand-indigo-soft px-3 py-2">
          <summary className="cursor-pointer min-h-11 py-2 text-sm font-bold text-brand-indigo">Why this playbook?</summary>
          {analysis.playbook.triggers.length > 0 ? (
            <div className="space-y-2 pb-2">
              {analysis.playbook.triggers.map((trigger) => (
                <button
                  type="button"
                  key={trigger.findingId}
                  onClick={() => {
                    const matching = analysis.findings.find((finding) =>
                      finding.state === 'active' &&
                      finding.quote &&
                      trigger.quote &&
                      finding.quote.toLowerCase().includes(trigger.quote.toLowerCase()),
                    );
                    if (matching) {
                      setActiveTab('Review');
                      scrollToCard(matching.id);
                      return;
                    }
                    setActiveTab('Review');
                    const segment = makeSegments(analysis.text, analysis.findings)
                      .find((candidate) =>
                        candidate.start <= trigger.start &&
                        candidate.end >= trigger.end,
                      );
                    if (segment) {
                      setActiveId(segment.findingIds[0] ?? null);
                      const card = document.querySelector(`[aria-label*="${segment.text.replace(/"/g, '')}"]`);
                      card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                  }}
                  className="block min-h-11 rounded-input border border-brand-line bg-white px-3 py-2 text-left text-sm"
                >
                  “{trigger.quote}”
                </button>
              ))}
            </div>
          ) : (
            <p className="pb-2 text-sm text-brand-muted">
              We couldn&apos;t tell the project type confidently. Pick one so the questions fit.
            </p>
          )}
        </details>
      </section>
      <div aria-live="polite" className="sr-only">{announcement}</div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 ref={headingRef} tabIndex={-1} className="font-display text-2xl font-semibold text-brand-ink">Request review</h1>
        <p className="rounded-pill bg-unclear-bg px-4 py-2 text-sm font-semibold text-unclear-fg">
          {counts.unclear + counts.missing} guesses avoided silently
        </p>
        {!integrated && <div className="flex gap-2">
          <button type="button" onClick={() => requestNavigation('back')} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">Edit request</button>
          <button type="button" onClick={() => requestNavigation('start-over')} className="min-h-11 rounded-input px-4 py-2 font-bold text-brand-muted">Start over</button>
        </div>}
      </div>
      <div className="mb-6 flex flex-wrap gap-2" aria-label="Review filters">
        {(['confirmed', 'unclear', 'missing'] as Status[]).map((status) => (
          <button
            type="button"
            key={status}
            aria-pressed={filter === status}
            onClick={() => setFilter(filter === status ? 'all' : status)}
            className={`min-h-11 rounded-pill px-4 py-2 text-sm font-bold ${filter === status ? 'bg-brand-indigo text-white' : status === 'confirmed' ? 'bg-confirmed-bg text-confirmed-fg' : status === 'unclear' ? 'bg-unclear-bg text-unclear-fg' : 'bg-missing-bg text-missing-fg'}`}
          >
            {statusLabel[status]} {counts[status]}
          </button>
        ))}
        {filter !== 'all' && (
          <button type="button" onClick={() => setFilter('all')} className="min-h-11 rounded-pill border border-brand-line px-4 py-2 text-sm font-bold">Show all</button>
        )}
        {!integrated && <button
          type="button"
          aria-pressed={evidenceMode}
          onClick={() => setEvidenceMode(!evidenceMode)}
          className={`min-h-11 rounded-pill px-4 py-2 text-sm font-bold ${evidenceMode ? 'bg-brand-indigo text-white' : 'border border-brand-line bg-white text-brand-indigo'}`}
        >
          Evidence mode
        </button>}
        <button type="button" onClick={() => {
          const dialog = document.getElementById('accuracy-dialog') as HTMLDialogElement | null;
          if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
          else dialog?.setAttribute('open', '');
        }} className="min-h-11 rounded-pill border border-brand-line bg-white px-4 py-2 text-sm font-bold text-brand-indigo">
          How accurate is this?
        </button>
        {!integrated && <details className="relative ml-auto rounded-pill bg-brand-indigo-soft px-3 py-2 text-sm font-bold text-brand-indigo">
          <summary className="cursor-pointer">
            {analysis.mode === 'rules+ai' ? 'Rule-based + AI-checked' : 'Rule-based review'}
          </summary>
          <p className="absolute right-0 z-10 mt-2 max-w-xs rounded-card border border-brand-line bg-white p-3 font-normal text-brand-ink shadow-soft">
            {copy.aiInfo}
          </p>
        </details>}
      </div>

      {evidenceMode && (
        <p className="mb-6 rounded-card border border-brand-line bg-brand-indigo-soft px-4 py-3 text-sm text-brand-ink">
          Evidence audit: {evidenceAudit.backed} lines backed by a quote · {evidenceAudit.addedByUser} added by you · {evidenceAudit.tbc} to be confirmed · {evidenceAudit.unbacked} without evidence
        </p>
      )}

      {!integrated && (
      <aside aria-label="What next" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-brand-indigo bg-brand-indigo-soft px-4 py-3">
        <p className="text-sm font-bold text-brand-ink">
          What next? Review the open decisions, ask the priority questions, then paste the client&apos;s reply.
        </p>
        <button
          type="button"
          onClick={() => {
            if (activeTab === 'Review') setActiveTab('Questions');
            else if (activeTab === 'Questions') setActiveTab('Client reply');
            else if (activeTab === 'Client reply') setActiveTab('Brief & handoff');
            else if (activeTab === 'Brief & handoff') setActiveTab('Brief & handoff');
          }}
          className="min-h-11 rounded-input bg-brand-indigo px-4 py-2 text-sm font-bold text-white"
        >
          Continue
        </button>
      </aside>
      )}

      {integrated && (activeTab === 'Brief & handoff' || activeTab === 'Alignment Pack') && (
        <div role="group" aria-label="Handoff views" className="mb-4 flex gap-1 border-b border-brand-line">
          <button type="button" aria-pressed={activeTab === 'Brief & handoff'} onClick={() => setActiveTab('Brief & handoff')} className={`min-h-11 rounded-input px-3 text-sm font-bold ${activeTab === 'Brief & handoff' ? 'bg-brand-indigo text-white' : 'text-brand-muted'}`}>Editable brief &amp; checklist</button>
          <button type="button" aria-pressed={activeTab === 'Alignment Pack'} onClick={() => setActiveTab('Alignment Pack')} className={`min-h-11 rounded-input px-3 text-sm font-bold ${activeTab === 'Alignment Pack' ? 'bg-brand-indigo text-white' : 'text-brand-muted'}`}>Alignment Pack</button>
        </div>
      )}
      {!integrated && <div role="tablist" aria-label="Review sections" className="mb-4 flex flex-wrap rounded-card border border-brand-line bg-white p-1">
        {tabs.map((tab, index) => (
          <button
            ref={(element) => { tabRefs.current[index] = element; }}
            type="button"
            role="tab"
            id={`tab-${tabKey(tab)}`}
            aria-controls={`panel-${tabKey(tab)}`}
            tabIndex={activeTab === tab ? 0 : -1}
            key={tab}
            aria-selected={activeTab === tab}
            disabled={aiState === 'running' && tab !== 'Review'}
            onClick={() => setActiveTab(tab)}
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
              event.preventDefault();
              let next = index;
              if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
              if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
              if (event.key === 'Home') next = 0;
              if (event.key === 'End') next = tabs.length - 1;
              const nextTab = tabs[next];
              if (nextTab) {
                setActiveTab(nextTab);
                tabRefs.current[next]?.focus();
              }
            }}
            className={`min-h-11 flex-1 rounded-input px-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 ${activeTab === tab ? 'bg-brand-indigo text-white' : 'text-brand-muted'}`}
          >
            {tab}
          </button>
        ))}
      </div>}

      <section
        id="panel-client-reply"
        role="tabpanel"
        aria-labelledby="tab-client-reply"
        hidden={activeTab !== 'Client reply'}
      >
        <ClientReply
          analysis={analysis}
          onAnalysisChange={(next) => {
            commitAnalysis(next);
          }}
          onApplied={() => undefined}
          onAnnounce={setAnnouncement}
          onDirtyChange={setReplyDirty}
        />
      </section>

      <section
        id="panel-alignment-pack"
        role="tabpanel"
        aria-label="Alignment Pack"
        hidden={activeTab !== 'Alignment Pack'}
        className="alignment-pack-print-container"
      >
        <AlignmentPack
          analysis={analysis}
          onDirtyChange={setAlignmentDirty}
          onAnnounce={setAnnouncement}
          evidenceMode={evidenceMode}
          onEvidenceJump={(findingId) => {
            setActiveTab('Review');
            setActiveId(findingId);
            window.setTimeout(() => {
              document.getElementById(`finding-${findingId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 0);
          }}
        />
      </section>

      <section
        id="panel-expectation-gap"
        role="tabpanel"
        aria-labelledby="tab-expectation-gap"
        hidden={activeTab !== 'Expectation Gap'}
      >
        <ExpectationGap
          analysis={analysis}
          onJumpToFinding={(findingId) => {
            setActiveTab('Review');
            setActiveId(findingId);
            window.setTimeout(() => {
              document.getElementById(`finding-${findingId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 0);
          }}
        />
      </section>

      <section
        id="panel-kickoff-readiness"
        role="tabpanel"
        aria-labelledby="tab-kickoff-readiness"
        hidden={activeTab !== 'Kickoff Readiness'}
      >
        <KickoffReadiness
          analysis={analysis}
          onAnnounce={setAnnouncement}
          onJumpToFinding={(findingId) => {
            setActiveTab('Review');
            setActiveId(findingId);
            window.setTimeout(() => {
              document.getElementById(`finding-${findingId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 0);
          }}
        />
      </section>

      <section
        id="panel-scope-risks"
        role="tabpanel"
        aria-labelledby="tab-scope-risks"
        hidden={activeTab !== 'Scope Risks'}
      >
        <ScopeRisks
          risks={analysis.scopeRisks}
          onAsk={(question) => {
            const matching = analysis.questions.find((candidate) => candidate.text === question);
            if (!matching) {
              const nextQuestion = {
                id: `question-scope-risk-${analysis.scopeRisks.find((risk) => risk.question === question)?.id ?? question.length}`,
                text: question,
                priority: 'important' as const,
                score: 8,
                decision: null,
                findingIds: [],
              };
              commitAnalysis({
                ...analysis,
                questions: [...analysis.questions, nextQuestion]
                  .filter((candidate, index, all) => all.findIndex((item) => item.text === candidate.text) === index)
                  .sort((a, b) => b.score - a.score || a.text.localeCompare(b.text)),
              });
            }
            setActiveTab('Questions');
          }}
          onAnnounce={setAnnouncement}
        />
      </section>

      {activeTab !== 'Alignment Pack' &&
        activeTab !== 'Client reply' &&
        activeTab !== 'Expectation Gap' &&
        activeTab !== 'Kickoff Readiness' &&
        activeTab !== 'Scope Risks' &&
        <div className="grid gap-6 lg:grid-cols-2">
        <h2 id="original-heading" className="sr-only">Original request</h2>
        <details
          open={isDesktop || originalOpen}
          onToggle={(event) => {
            if (!isDesktop) setOriginalOpen(event.currentTarget.open);
          }}
          className="h-fit border-t-2 border-brand-line bg-white p-4 lg:sticky lg:top-32"
        >
          <summary aria-label={isDesktop ? 'Original request' : 'Show original request'} className="cursor-pointer text-lg font-bold">
            <span className="lg:hidden">Show original request</span>
            <span className="hidden lg:inline">Original request</span>
          </summary>
          <details className="mt-4 rounded-input border border-brand-line p-3">
            <summary className="cursor-pointer text-sm font-bold text-brand-indigo">Add a finding from exact text</summary>
            <div className="mt-3 space-y-3">
              <label className="block text-xs font-bold">
                Exact sentence
                <select
                  value={userFindingSentence}
                  onChange={(event) => setUserFindingSentence(Number(event.target.value))}
                  className="mt-1 min-h-11 w-full rounded-input border border-brand-line bg-white px-3"
                >
                  {splitSentences(analysis.text).map((sentence, index) => (
                    <option key={`${sentence.start}-${sentence.end}`} value={index}>{sentence.text}</option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-bold">
                Status
                <select value={userFindingStatus} onChange={(event) => setUserFindingStatus(event.target.value as 'confirmed' | 'unclear')} className="mt-1 min-h-11 w-full rounded-input border border-brand-line bg-white px-3">
                  <option value="confirmed">Confirmed</option>
                  <option value="unclear">Unclear</option>
                </select>
              </label>
              <label className="block text-xs font-bold">
                Finding label
                <input value={userFindingLabel} onChange={(event) => setUserFindingLabel(event.target.value)} maxLength={120} className="mt-1 min-h-11 w-full rounded-input border border-brand-line px-3" />
              </label>
              <label className="block text-xs font-bold">
                Category
                <select value={userFindingCategory} onChange={(event) => setUserFindingCategory(event.target.value as Category)} className="mt-1 min-h-11 w-full rounded-input border border-brand-line bg-white px-3">
                  {(['project','deliverable','feature','constraint','date','budget','responsibility','audience','style','scope','other'] as Category[]).map((category) =>
                    <option key={category} value={category}>{category}</option>,
                  )}
                </select>
              </label>
              <label className="block text-xs font-bold">
                Decision
                <select value={userFindingDecision} onChange={(event) => setUserFindingDecision(event.target.value as DecisionId)} className="mt-1 min-h-11 w-full rounded-input border border-brand-line bg-white px-3">
                  {(['other','scope_pages','core_features','deadline','content_owner','definition_of_done','budget','revisions','design_direction','brand_assets','platform_tech','hosting_domain','payments','audience','approver','post_launch'] as DecisionId[]).map((decision) =>
                    <option key={decision} value={decision}>{decision}</option>,
                  )}
                </select>
              </label>
              <button type="button" disabled={!userFindingLabel.trim()} onClick={onAddUserFinding} className="min-h-11 rounded-input bg-brand-indigo px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                Add finding
              </button>
            </div>
          </details>
          <div data-testid="original-text" className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-brand-ink">
            {segments.map((segment, index) =>
              segment.status ? (
                <button
                  type="button"
                  key={`${segment.start}-${index}`}
                  className={`cursor-pointer border-b-2 px-0.5 focus-visible:ring-2 focus-visible:ring-brand-indigo ${segment.status === 'confirmed' ? 'border-confirmed-fg bg-confirmed-bg/50' : 'border-unclear-fg bg-unclear-bg/60'} ${activeId && segment.findingIds.includes(activeId) ? 'ring-2 ring-brand-indigo' : ''}`}
                  onClick={() => {
                    const findingId = segment.findingIds[0];
                    if (findingId) {
                      scrollToCard(findingId);
                      const gap = expectationGaps.find((candidate) =>
                        segment.findingIds.includes(candidate.findingId),
                      );
                      setSelectedGapId(gap?.findingId ?? null);
                    }
                  }}
                  aria-label={`${statusLabel[segment.status]}: ${segment.text}`}
                >
                  <mark className="bg-transparent">{segment.text}</mark>
                </button>
              ) : (
                <span key={`${segment.start}-${index}`}>{segment.text}</span>
              ),
            )}
          </div>
        </details>

        <section aria-label="Tabbed review">
          {activeTab === 'Review' && selectedGap && (
            <section aria-labelledby="expectation-preview-heading" className="mb-5 rounded-card border border-unclear-mark bg-unclear-bg p-4 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="expectation-preview-heading" className="font-bold text-brand-ink">
                    {selectedGap.readings.length} ways a client might mean this
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-unclear-fg">“{selectedGap.quote}”</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('Expectation Gap')}
                  className="min-h-11 rounded-input border border-brand-line bg-white px-3 py-2 text-sm font-bold text-brand-indigo"
                >
                  See full Expectation Gap
                </button>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {selectedGap.readings.map((reading, index) => (
                  <div key={`${selectedGap.findingId}-${reading.title}`} className="rounded-card border border-brand-line bg-white p-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Possible reading {index + 1}</p>
                    <p className="mt-1 text-sm font-bold text-brand-ink">{reading.title}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-brand-muted">Possible interpretations, not facts about what the client meant.</p>
            </section>
          )}
          <div
            id={`panel-${tabKey(activeTab)}`}
            role="tabpanel"
            aria-labelledby={`tab-${tabKey(activeTab)}`}
          >
          {activeTab === 'Brief & handoff' ? (
            <BriefPanel
              generatedBrief={generatedBrief}
              generatedChecklist={generatedChecklist}
              onDirtyChange={setBriefDirty}
              onAuditChange={updateEditedAudit}
              onAnnounce={setAnnouncement}
              evidenceMode={evidenceMode}
              onEvidenceJump={(findingId) => {
                setActiveTab('Review');
                setActiveId(findingId);
                window.setTimeout(() => {
                  document.getElementById(`finding-${findingId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 0);
              }}
            />
          ) : activeTab === 'Questions' ? (
            <QuestionsPanel
              analysis={analysis}
              questions={analysis.questions}
              findings={analysis.findings}
              onAnnounce={setAnnouncement}
              evidenceMode={evidenceMode}
              onDirtyChange={setQuestionsDirty}
              onJumpToFinding={(findingId) => {
                setActiveTab('Review');
                setActiveId(findingId);
                window.setTimeout(() => {
                  document.getElementById(`finding-${findingId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 0);
              }}
            />
          ) : visible.length === 0 ? (
            <div className="rounded-card border border-brand-line bg-white p-6 text-brand-muted">No findings match this filter.</div>
          ) : (
            (['confirmed', 'unclear', 'missing'] as Status[]).map((status) => {
              const findings = visible.filter((finding) => finding.status === status);
              if (findings.length === 0) return null;
              return (
                <div key={status} className="mb-6">
                  <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-brand-muted">{statusLabel[status]}</h2>
                  <div className="space-y-3">
                    {status === 'confirmed' ? (
                      findings.length > 6 ? (
                        <details className="border-t border-brand-line pt-3">
                          <summary className="cursor-pointer min-h-11 text-sm font-bold text-brand-indigo">
                            Show all {findings.length} confirmed
                          </summary>
                          {groupFindings(findings).map((group) => (
                            <section key={group.key} className="mt-4">
                              <h3 className="text-sm font-bold text-brand-ink">{group.title} · {group.findings.length}</h3>
                              <p className="mt-1 text-xs text-brand-muted">Confirmed details in this category.</p>
                              <div className="mt-2 space-y-3">
                                {group.findings.map((finding) => (
                                  <FindingCard key={finding.id} finding={finding} status={status} activeId={activeId} onDismiss={onDismissFinding} onEdit={onEditFinding} />
                                ))}
                              </div>
                            </section>
                          ))}
                        </details>
                      ) : groupFindings(findings).map((group) => (
                        <section key={group.key} className="border-t border-brand-line pt-3">
                          <h3 className="text-sm font-bold text-brand-ink">{group.title} · {group.findings.length}</h3>
                          <p className="mt-1 text-xs text-brand-muted">Confirmed details in this category.</p>
                          <div className="mt-2 space-y-3">
                            {group.findings.map((finding) => (
                              <FindingCard key={finding.id} finding={finding} status={status} activeId={activeId} onDismiss={onDismissFinding} onEdit={onEditFinding} />
                            ))}
                          </div>
                        </section>
                      ))
                    ) : findings.map((finding) => (
                      <FindingCard
                        key={finding.id}
                        finding={finding}
                        status={status}
                        activeId={activeId}
                        onDismiss={onDismissFinding}
                        onEdit={onEditFinding}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          )}
          {dismissedFindings(analysis).length > 0 && (
            <details className="mt-6 rounded-card border border-brand-line bg-white p-4">
              <summary className="cursor-pointer min-h-11 font-bold text-brand-muted">
                Dismissed ({dismissedFindings(analysis).length})
              </summary>
              <div className="mt-3 space-y-2">
                {dismissedFindings(analysis).map((finding) => (
                  <div key={finding.id} className="flex items-center justify-between gap-3 rounded-input border border-brand-line p-3">
                    <div>
                      <p className="font-bold">{finding.label}</p>
                      {finding.quote && <p className="mt-1 text-sm text-brand-muted">“{finding.quote}”</p>}
                    </div>
                    <button type="button" onClick={() => onRestoreFinding(finding.id)} className="min-h-11 rounded-input border border-brand-line px-3 text-sm font-bold">Restore</button>
                  </div>
                ))}
              </div>
            </details>
          )}
          </div>
        </section>
      </div>}
      <dialog
        id="accuracy-dialog"
        aria-labelledby="accuracy-title"
        className="max-w-2xl rounded-card border border-brand-line bg-white p-6 text-brand-ink shadow-soft backdrop:bg-brand-ink/40"
      >
        <h2 id="accuracy-title" className="text-xl font-bold">How accurate is this?</h2>
        <p className="mt-3 text-sm text-brand-muted">Measured with {evaluationSummary.heldoutFirstRun.caseCount} held-out synthetic requests. No client text is included.</p>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-input border border-brand-line p-3"><dt className="text-xs font-bold uppercase text-brand-muted">Quote validity</dt><dd className="mt-1 text-lg font-bold">{Math.round(evaluationSummary.heldoutFirstRun.quoteValidity * 100)}%</dd></div>
          <div className="rounded-input border border-brand-line p-3"><dt className="text-xs font-bold uppercase text-brand-muted">False-confirm rate</dt><dd className="mt-1 text-lg font-bold">{Math.round(evaluationSummary.heldoutFirstRun.falseConfirmRate * 100)}%</dd></div>
          <div className="rounded-input border border-brand-line p-3"><dt className="text-xs font-bold uppercase text-brand-muted">Confirmed precision</dt><dd className="mt-1 text-lg font-bold">{Math.round(evaluationSummary.heldoutFirstRun.confirmed.precision * 100)}%</dd></div>
          <div className="rounded-input border border-brand-line p-3"><dt className="text-xs font-bold uppercase text-brand-muted">Confirmed recall</dt><dd className="mt-1 text-lg font-bold">{Math.round(evaluationSummary.heldoutFirstRun.confirmed.recall * 100)}%</dd></div>
        </dl>
        <p className="mt-4 text-sm text-brand-muted">Unclear precision: {Math.round(evaluationSummary.heldoutFirstRun.unclear.precision * 100)}% · Recall: {Math.round(evaluationSummary.heldoutFirstRun.unclear.recall * 100)}%</p>
        <p className="mt-2 text-sm text-brand-muted">Missing precision: {Math.round(evaluationSummary.heldoutFirstRun.missing.precision * 100)}% · Recall: {Math.round(evaluationSummary.heldoutFirstRun.missing.recall * 100)}%</p>
        <p className="mt-2 text-sm text-brand-muted">
          Held-out first run false-confirm: {Math.round(evaluationSummary.heldoutFirstRun.falseConfirmRate * 100)}% · Final: {Math.round(evaluationSummary.heldoutFinal.falseConfirmRate * 100)}%
        </p>
        <p className="mt-2 text-sm text-brand-muted">
          Reply evaluation: {evaluationSummary.replyResolution.available
            ? `${evaluationSummary.replyResolution.matched}/${evaluationSummary.replyResolution.predicted} proposals matched · ${Math.round(evaluationSummary.replyResolution.precision * 100)}% precision · ${Math.round(evaluationSummary.replyResolution.recall * 100)}% recall · ${Math.round(evaluationSummary.replyResolution.wrongResolutionRate * 100)}% wrong-resolution rate`
            : 'Not yet measured'}
        </p>
        {evaluationSummary.replyResolution.failureExamples.length > 0 && (
          <div className="mt-3">
            <h3 className="font-bold">Reply evaluation misses</h3>
            <ul className="mt-2 list-disc pl-5 text-sm text-brand-muted">
              {replyEvaluationFailures.map((failure) => (
                <li key={failure.id}>{failure.id}: unmatched proposals: {failure.unmatchedProposals.join(', ') || 'none'}; missed gold: {failure.misses.join(', ') || 'none'}</li>
              ))}
            </ul>
          </div>
        )}
        {heldoutEvaluationFailures.length > 0 && (
          <div className="mt-4">
            <h3 className="font-bold">Held-out failure examples</h3>
            <ul className="mt-2 list-disc pl-5 text-sm text-brand-muted">
              {heldoutEvaluationFailures.slice(0, 3).map((failure) => (
                <li key={failure.id}>{failure.id}: missed confirmed: {failure.missedConfirmed.join(', ') || 'none'}; false confirms: {failure.falseConfirms.join(', ') || 'none'}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-2 text-sm text-brand-muted">Small, synthetic and English-focused: these numbers do not prove accuracy for every language or real client.</p>
        <a className="mt-3 inline-block min-h-11 rounded-input border border-brand-line px-3 py-2 text-sm font-bold text-brand-indigo" href="https://github.com/lakshmiv3322/BriefReady/blob/main/docs/EVALUATION.md" target="_blank" rel="noreferrer">
          Read evaluation method
        </a>
        <div className="mt-5 flex justify-end">
          <button type="button" onClick={() => {
            const dialog = document.getElementById('accuracy-dialog') as HTMLDialogElement | null;
            if (dialog && typeof dialog.close === 'function') dialog.close();
            else dialog?.removeAttribute('open');
          }} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">Close</button>
        </div>
      </dialog>
      <dialog
        ref={dialogRef}
        aria-labelledby="discard-title"
        className="rounded-card border border-brand-line bg-white p-6 text-brand-ink shadow-soft backdrop:bg-brand-ink/40"
      >
        <h2 id="discard-title" className="text-lg font-bold">
          {pendingPlaybookId ? 'Change the project type?' : 'Leave this review and discard its in-memory edits?'}
        </h2>
        <p className="mt-2 text-sm text-brand-muted">
          {pendingPlaybookId
            ? 'The findings and questions will be recalculated. Current reply and handoff edits are preserved when their items still apply.'
            : 'Request, reply, and editor changes are not saved after leaving this review.'}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={() => { setPendingNavigation(null); setPendingPlaybookId(null); dialogRef.current?.close(); }} className="min-h-11 rounded-input border border-brand-line px-4 py-2 font-bold">Cancel</button>
          <button type="button" onClick={confirmNavigation} className="min-h-11 rounded-input bg-missing-fg px-4 py-2 font-bold text-white">Continue</button>
        </div>
      </dialog>
    </main>
  );
}
