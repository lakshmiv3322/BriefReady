import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu as MenuIcon, Plus } from 'lucide-react';
import { recomputeWithPlaybook, PLAYBOOK_OPTIONS } from '../core/playbooks/index.js';
import type { Analysis, Evidence, PlaybookId } from '../core/types.js';
import { useAppState } from '../context/useAppState.js';
import { InputScreen } from './InputScreen.js';
import { ResultsScreen } from './ResultsScreen.js';
import { InsightsDrawer } from './InsightsDrawer.js';
import { Button, Callout, Dialog, Drawer, Menu, Skeleton, Switch, Tabs, Toast } from './ui/index.js';

type WorkspaceStep = 'Review' | 'Questions' | 'Client reply' | 'Brief & handoff';

const steps: WorkspaceStep[] = ['Review', 'Questions', 'Client reply', 'Brief & handoff'];

function projectTitle(analysis: Analysis | null): string {
  if (!analysis) return 'Untitled brief';
  const confirmed = analysis.findings.filter((finding) => finding.status === 'confirmed' && finding.state === 'active');
  const project = confirmed.find((finding) => finding.category === 'project' || finding.category === 'deliverable');
  if (!project) return 'Untitled brief';
  const label = project.label.trim();
  return label ? `${label.charAt(0).toUpperCase()}${label.slice(1)} brief` : 'Untitled brief';
}

function countForStep(analysis: Analysis | null, step: WorkspaceStep): number | null {
  if (!analysis) return step === 'Questions' ? 0 : step === 'Client reply' ? 0 : null;
  if (step === 'Questions') return analysis.questions.length;
  if (step === 'Client reply') return analysis.docs.filter((doc) => doc.kind === 'reply').length;
  return null;
}

export function Workspace({ onSave, onOpen }: { onSave: () => void; onOpen: () => void }) {
  const {
    state,
    useAi,
    setUseAi,
    setPlaybook,
    setDirty,
    dirty,
    sessionError,
    clearSessionError,
    review,
    updateText,
    clearInput,
    reportError,
    updateAnalysis,
    skipAi,
    back,
    startOver,
    openSessionFile,
  } = useAppState();
  const analysis = state.analysis;
  const [activeStep, setActiveStep] = useState<WorkspaceStep>('Review');
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'new' | 'edit' | 'playbook' | null>(null);
  const [pendingPlaybook, setPendingPlaybook] = useState<PlaybookId | null>(null);
  const [projectName, setProjectName] = useState('');
  const [nameEdited, setNameEdited] = useState(false);
  const [evidenceMode, setEvidenceMode] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | null>(null);
  const [samplePending, setSamplePending] = useState(false);
  const samplePickerRef = useRef<HTMLDivElement>(null);
  const previousAnalysis = useRef(analysis);

  const title = useMemo(() => nameEdited && projectName.trim() ? projectName : projectTitle(analysis), [analysis, nameEdited, projectName]);
  const insightCount = analysis ? analysis.scopeRisks.length + analysis.findings.filter((finding) => finding.status === 'unclear' && finding.state === 'active').length : 0;
  const nextStep = steps[Math.min(steps.indexOf(activeStep) + 1, steps.length - 1)];
  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast('');
      toastTimer.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    if (previousAnalysis.current !== analysis && analysis && previousAnalysis.current) {
      notify('Brief opened successfully.');
      previousAnalysis.current = analysis;
    }
    previousAnalysis.current = analysis;
  }, [analysis, notify]);
  useEffect(() => () => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
  }, []);
  useEffect(() => {
    if (samplePending && state.screen === 'input') {
      setSamplePending(false);
      samplePickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      samplePickerRef.current?.focus();
    }
  }, [samplePending, state.screen]);

  const request = (action: 'new' | 'edit') => {
    if (dirty) setConfirmAction(action);
    else if (action === 'new') startOver();
    else back();
  };
  const confirmDiscard = () => {
    const action = confirmAction;
    setConfirmAction(null);
    setDirty(false);
    if (action === 'new') startOver();
    if (action === 'edit') back();
    if (action === 'playbook' && pendingPlaybook) {
      applyPlaybook(pendingPlaybook);
      setPendingPlaybook(null);
    }
  };
  const focusSamples = () => {
    setMobileMenuOpen(false);
    window.setTimeout(() => {
      samplePickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      samplePickerRef.current?.focus();
    }, 0);
  };
  const openSamples = () => {
    setMobileMenuOpen(false);
    if (analysis) {
      setSamplePending(true);
      request('edit');
      return;
    }
    focusSamples();
  };
  const applyPlaybook = (id: PlaybookId) => {
    if (!analysis || id === analysis.playbook.id) return;
    const next = recomputeWithPlaybook(analysis, {
      id,
      origin: 'manual',
      triggers: [],
      confidence: 'high',
    });
    updateAnalysis(next);
  };
  const updatePlaybook = (id: PlaybookId) => {
    if (!analysis || id === analysis.playbook.id) return;
    if (dirty) {
      setPendingPlaybook(id);
      setConfirmAction('playbook');
      return;
    }
    applyPlaybook(id);
  };
  const revealPlaybookTrigger = (trigger: Evidence) => {
    setActiveStep('Review');
    window.setTimeout(() => {
      const finding = document.getElementById(`finding-${trigger.findingId}`);
      if (finding) {
        finding.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const originalDetails = [...document.querySelectorAll('details')].find((item) =>
        item.querySelector('[data-testid="original-text"]'),
      );
      if (originalDetails) originalDetails.open = true;
      const source = originalDetails?.querySelector('[data-testid="original-text"]');
      if (!source) return;
      const walker = document.createTreeWalker(source, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const start = node.textContent?.indexOf(trigger.quote) ?? -1;
        if (start >= 0) {
          const range = document.createRange();
          range.setStart(node, start);
          range.setEnd(node, start + trigger.quote.length);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
          node.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        node = walker.nextNode();
      }
    }, 0);
  };
  const save = () => {
    onSave();
    notify('Brief saved as a .briefready.json file.');
  };
  const selectStep = (step: string) => {
    if (steps.includes(step as WorkspaceStep)) setActiveStep(step as WorkspaceStep);
  };
  const sidebar = (
    <>
      <Button className="w-full justify-start" icon={<Plus className="h-4 w-4" />} onClick={() => { setMobileMenuOpen(false); request('new'); }}>New brief</Button>
      <Button variant="secondary" className="mt-2 w-full justify-start" onClick={openSamples}>Samples</Button>
      <Link to="/accuracy" className="mt-4 flex min-h-11 items-center rounded-input px-3 text-sm font-semibold text-brand-muted hover:bg-brand-bg">Accuracy</Link>
      <Link to="/privacy" className="flex min-h-11 items-center rounded-input px-3 text-sm font-semibold text-brand-muted hover:bg-brand-bg">Privacy</Link>
      <button type="button" onClick={() => { setMobileMenuOpen(false); setHelpOpen(true); }} className="flex min-h-11 w-full items-center rounded-input px-3 text-left text-sm font-semibold text-brand-muted hover:bg-brand-bg">Help</button>
    </>
  );

  return (
    <div className="workspace-root min-h-screen bg-brand-bg">
      <a href="#workspace-main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-input focus:bg-white focus:px-4 focus:py-3">Skip to main content</a>
      <header className="workspace-topbar sticky top-0 z-30 border-b border-brand-line bg-white">
        <div className="mx-auto flex min-h-16 max-w-[1600px] flex-wrap items-center gap-3 px-3 sm:px-5">
          <button type="button" aria-label="Open menu" onClick={() => setMobileMenuOpen(true)} className="order-1 inline-flex min-h-11 min-w-11 items-center justify-center rounded-input border border-brand-line text-brand-ink lg:hidden">
            <MenuIcon aria-hidden="true" className="h-5 w-5" />
          </button>
          <Link to="/" className="order-2 flex shrink-0 items-center gap-2 font-bold text-brand-ink">
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-input bg-brand-ink text-sm font-bold text-white">B</span>
            <span className="hidden sm:inline">BriefReady</span>
          </Link>
          <div className="order-3 min-w-[10rem] flex-1 lg:ml-4">
            <label htmlFor="project-title" className="sr-only">Project title</label>
            <input id="project-title" value={title} onChange={(event) => { setProjectName(event.target.value); setNameEdited(true); }} className="min-h-11 w-full max-w-[22rem] rounded-input border border-transparent bg-transparent px-2 font-bold text-brand-ink focus:border-brand-line" />
          </div>
          {analysis && (
            <div className="order-5 flex max-w-full items-center gap-2 lg:order-4">
              <label htmlFor="project-type" className="sr-only">Project type</label>
              <select id="project-type" aria-label="Project type" value={analysis.playbook.id} onChange={(event) => updatePlaybook(event.target.value as PlaybookId)} className="min-h-11 max-w-36 rounded-input border border-brand-line bg-white px-2 text-sm font-semibold text-brand-ink sm:max-w-48">
                {PLAYBOOK_OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
              </select>
              <details className="relative">
                <summary className="min-h-11 cursor-pointer rounded-input px-2 py-3 text-xs font-semibold text-brand-indigo">Why this playbook?</summary>
                <div className="absolute right-0 z-20 mt-2 w-72 rounded-card border border-brand-line bg-white p-3 text-sm text-brand-muted shadow-raised">
                  {analysis.playbook.origin === 'auto' && (
                    <p className="mb-2">Detected automatically · {analysis.playbook.confidence} confidence</p>
                  )}
                  {analysis.playbook.triggers.length
                    ? analysis.playbook.triggers.map((trigger) => (
                      <button
                        key={`${trigger.docId}-${trigger.start}-${trigger.end}`}
                        type="button"
                        onClick={() => revealPlaybookTrigger(trigger)}
                        className="block min-h-11 w-full border-t border-brand-line py-2 text-left text-brand-indigo"
                      >
                        “{trigger.quote}”
                      </button>
                    ))
                    : <p>This playbook adds prompts for the selected project type. It confirms no decisions.</p>}
                </div>
              </details>
            </div>
          )}
          <div className={`order-6 flex min-h-11 items-center gap-2 text-xs font-semibold text-brand-muted ${analysis ? '' : 'basis-full sm:basis-auto'} lg:order-5`} aria-live="polite">
            {state.aiState === 'running'
              ? <><Skeleton label="AI check running" /><span>Checking…</span></>
              : !useAi
                ? <span>AI off</span>
                : state.analysis?.mode === 'rules+ai'
                  ? <span>AI-checked</span>
                  : <span>Rule-based</span>}
          </div>
          {state.aiState === 'running' && (
            <button type="button" onClick={skipAi} className="order-7 min-h-11 rounded-input border border-brand-line px-3 text-xs font-bold text-brand-indigo lg:order-6">
              Skip AI check
            </button>
          )}
          {analysis && <details className="relative order-8 lg:order-7">
            <summary className="min-h-11 cursor-pointer rounded-input border border-brand-line px-3 py-3 text-xs font-bold text-brand-indigo">Rule-based review</summary>
            <p className="absolute right-0 z-20 mt-2 w-72 rounded-card border border-brand-line bg-white p-3 text-sm font-normal text-brand-ink shadow-raised">{state.aiNotice ?? 'Rules-based review runs in your browser. Optional AI findings are checked against the source before they are added.'}</p>
          </details>}
          {analysis && <div className="order-9 lg:order-8"><Switch checked={evidenceMode} onChange={setEvidenceMode} label="Evidence mode" /></div>}
          <div className="order-4 lg:order-9">
          <Menu
            label="More"
            items={[
              { label: 'Save .json', onSelect: save },
              { label: 'Open .json', onSelect: onOpen },
              { label: 'Print', onSelect: () => window.print() },
              { label: 'Start over', onSelect: () => request('new') },
              { label: 'Edit request', onSelect: () => request('edit'), disabled: !analysis },
            ]}
          />
          </div>
        </div>
      </header>
      <div className="workspace-layout mx-auto grid max-w-[1600px] lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="hidden min-h-[calc(100vh-4rem)] border-r border-brand-line bg-white p-4 lg:block" aria-label="Workspace menu">
          {sidebar}
          <div className="mt-8 border-t border-brand-line pt-4">
            <Callout>Requests stay in this browser session unless you choose the AI check or save a file.</Callout>
          </div>
        </aside>
        <section className="min-w-0">
          {analysis && (
            <div className="workspace-stepper sticky top-16 z-20 border-b border-brand-line bg-brand-bg/95 px-3 py-2 backdrop-blur sm:px-5">
              <Tabs
                label="Workspace steps"
                value={activeStep}
                onChange={selectStep}
                tabs={steps.map((step) => ({
                  id: step,
                  label: `${step}${countForStep(analysis, step) === null ? '' : ` ${countForStep(analysis, step)}`}`,
                }))}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-brand-muted">
                <p>Next: {activeStep === 'Brief & handoff' ? 'You’re at the handoff step.' : `Continue to ${nextStep}.`}</p>
                <button type="button" onClick={() => setInsightsOpen(true)} className="min-h-11 rounded-input border border-brand-line bg-white px-3 font-semibold text-brand-ink">
                  Insights <span className="ml-1 rounded-input bg-brand-indigo-soft px-1.5 py-0.5 text-brand-indigo">{insightCount}</span>
                </button>
              </div>
            </div>
          )}
          {sessionError && (
            <div className="px-4 pt-3">
              <Toast message={sessionError} assertive onDismiss={clearSessionError} />
            </div>
          )}
          {state.screen === 'input' || !analysis ? (
            <InputScreen
              text={state.text}
              onTextChange={updateText}
              onClear={clearInput}
              onReview={(next) => { setActiveStep('Review'); review(next); }}
              onError={reportError}
              useAi={useAi}
              onUseAiChange={setUseAi}
              onSaveSession={save}
              onOpenSession={openSessionFile}
              mainContentId="workspace-main"
              samplePickerRef={samplePickerRef}
              error={state.error}
            />
          ) : (
            <ResultsScreen
              key={analysis.text}
              analysis={analysis}
              onBack={back}
              onStartOver={startOver}
              aiState={state.aiState}
              aiNotice={state.aiNotice}
              onSkipAi={skipAi}
              onAnalysisChange={updateAnalysis}
              onPlaybookChange={setPlaybook}
              onDirtyChange={setDirty}
              activeStep={activeStep}
              onActiveStepChange={selectStep}
              evidenceMode={evidenceMode}
              onEvidenceModeChange={setEvidenceMode}
              onOpenInsights={() => setInsightsOpen(true)}
              onToast={notify}
            />
          )}
        </section>
      </div>
      <InsightsDrawer
        open={insightsOpen}
        onClose={() => setInsightsOpen(false)}
        analysis={analysis}
        onAnnounce={notify}
        onJumpToFinding={(findingId) => {
          setInsightsOpen(false);
          setActiveStep('Review');
          window.setTimeout(() => document.getElementById(`finding-${findingId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
        }}
        onOpenQuestions={(question) => {
          if (analysis && !analysis.questions.some((candidate) => candidate.text === question)) {
            const risk = analysis.scopeRisks.find((candidate) => candidate.question === question);
            const updated = {
              ...analysis,
              questions: [...analysis.questions, {
                id: `question-scope-risk-${risk?.id ?? question.length}`,
                text: question,
                priority: 'important' as const,
                score: 8,
                decision: null,
                findingIds: [],
              }].filter((candidate, index, list) => list.findIndex((item) => item.text === candidate.text) === index)
                .sort((a, b) => b.score - a.score || a.text.localeCompare(b.text)),
            };
            updateAnalysis(updated);
          }
          setInsightsOpen(false);
          setActiveStep('Questions');
        }}
      />
      <Dialog open={helpOpen} title="How BriefReady works" onClose={() => setHelpOpen(false)}>
        <p className="text-sm leading-6 text-brand-muted">Review the request, prepare questions, paste the client&apos;s reply as separate evidence, and update the editable handoff. BriefReady never contacts the client.</p>
        <ul className="mt-4 space-y-2 text-sm text-brand-ink">
          <li><kbd className="rounded-input border border-brand-line px-2 py-1 font-mono">Ctrl</kbd> + <kbd className="rounded-input border border-brand-line px-2 py-1 font-mono">Enter</kbd> reviews a request.</li>
          <li>Use the step tabs to move between Review, Questions, Client reply, and Brief &amp; handoff.</li>
          <li>Evidence mode shows exact quote support and marks lines without source evidence.</li>
        </ul>
      </Dialog>
      <Drawer open={mobileMenuOpen} title="Workspace menu" onClose={() => setMobileMenuOpen(false)}>
        <div className="space-y-2">{sidebar}</div>
      </Drawer>
      <Dialog open={confirmAction !== null} title={confirmAction === 'playbook' ? 'Change the project type?' : 'Leave this review?'} onClose={() => { setConfirmAction(null); setPendingPlaybook(null); }}>
        <p className="text-sm leading-6 text-brand-muted">
          {confirmAction === 'playbook'
            ? 'The findings and questions will be recalculated. Current reply and handoff edits are preserved when their items still apply.'
            : 'Your request and in-memory edits are not saved when you start over or return to the request.'}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => { setConfirmAction(null); setPendingPlaybook(null); }}>Cancel</Button>
          <Button variant="danger" onClick={confirmDiscard}>Continue</Button>
        </div>
      </Dialog>
      {toast && <div className="pointer-events-none fixed bottom-4 right-4 z-40 w-[min(24rem,calc(100vw-2rem))]"><Toast message={toast} /></div>}
    </div>
  );
}
