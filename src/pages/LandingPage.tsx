import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Check, CircleHelp, Play } from 'lucide-react';
import { analyzeRules } from '../core/analyze.js';
import { REQUEST_SAMPLES } from '../core/samples.js';
import type { Status } from '../core/types.js';
import evaluationSummary from '../data/evaluation-summary.json';

const sample = REQUEST_SAMPLES[0];
const sampleAnalysis = analyzeRules(sample.text);
const steps = [
  { title: 'Paste', body: 'Start with the message you received.' },
  { title: 'Review', body: 'See confirmed details, open decisions and exact evidence.' },
  { title: 'Ask', body: 'Use a prioritised, editable list of client questions.' },
  { title: 'Update from the client’s reply', body: 'Add a reply without losing the source of each detail.' },
];
const workflowPreviews = [
  { label: 'Client request', text: `${sample.text.slice(0, 68)}…` },
  { label: 'Confirmed', text: sampleAnalysis.findings.find((finding) => finding.status === 'confirmed')?.quote ?? 'Exact wording from the request' },
  { label: 'Ask first', text: sampleAnalysis.questions[0]?.text ?? 'A prioritised client question' },
  { label: 'Client reply', text: 'Review it as separate evidence before updating the brief.' },
];

const features = [
  ['Evidence for every line', 'Trace confirmed and unclear findings to the client’s exact words.'],
  ['Expectation Gap', 'See plausible interpretations of vague wording without treating them as facts.'],
  ['Project-type playbooks', 'Use domain-focused prompts for websites, ecommerce, apps and more.'],
  ['Client-reply loop', 'Review pasted replies as separate evidence and compare the updated brief.'],
  ['Alignment Pack handoff', 'Edit and copy a concise client-ready scope and open-decision summary.'],
  ['Evidence mode', 'Inspect source support for brief and handoff lines, including lines without evidence.'],
] as const;

const faqs = [
  ['Does BriefReady contact my client?', 'No. It drafts questions for you. Nothing is sent automatically.'],
  ['Is my text stored?', 'Guest use does not save text to browser storage or a BriefReady database.'],
  ['What if the AI check is off?', 'The rules-based review still runs locally in your browser.'],
  ['How accurate is it?', 'The evaluation corpus is small and synthetic. Review every finding and confirm details with your client.'],
  ['Which languages?', 'The current evaluation is English-focused. Other languages are not measured and may be less reliable.'],
  ['Do I need an account?', 'No account or sign-up is required.'],
] as const;

const statusClass: Record<Status, string> = {
  confirmed: 'border-confirmed-mark bg-confirmed-bg text-confirmed-fg',
  unclear: 'border-unclear-mark bg-unclear-bg text-unclear-fg',
  missing: 'border-missing-mark bg-missing-bg text-missing-fg',
};

function ProductFrame() {
  const [replayKey, setReplayKey] = useState(0);
  const [playing, setPlaying] = useState(true);
  const analysis = useMemo(() => sampleAnalysis, []);
  const findings = (['confirmed', 'unclear', 'missing'] as Status[]).map((status) =>
    analysis.findings.find((finding) => finding.status === status && finding.state === 'active'),
  );
  const highlightedEvidence = analysis.findings
    .filter((finding) => finding.state === 'active' && finding.docId === 'request' && finding.start !== null && finding.end !== null && (finding.status === 'confirmed' || finding.status === 'unclear'))
    .sort((left, right) => (left.start ?? 0) - (right.start ?? 0));

  useEffect(() => {
    const reducedMotion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setPlaying(false);
      return;
    }
    setPlaying(true);
    const timer = window.setTimeout(() => setPlaying(false), 2700);
    return () => window.clearTimeout(timer);
  }, [replayKey]);

  const replay = () => setReplayKey((key) => key + 1);
  const skip = () => setPlaying(false);

  return (
    <div className="landing-product-frame" aria-label="Live sample review">
      <div className="landing-product-topbar">
        <span className="text-sm font-bold text-brand-ink">Bakery website brief</span>
        <span className="rounded-input border border-brand-line px-2.5 py-1 text-xs font-semibold text-brand-muted">Rule-based</span>
      </div>
      <div className="landing-product-message">
        <p className="text-xs font-bold text-brand-muted">Client request</p>
        <p key={replayKey} className={`landing-demo-message mt-3 text-sm leading-7 text-brand-ink ${playing ? 'is-animating' : ''}`}>
          {(() => {
            const parts: ReactNode[] = [];
            let cursor = 0;
            for (const finding of highlightedEvidence) {
              const start = finding.start ?? cursor;
              const end = finding.end ?? start;
              if (start < cursor || end > sample.text.length) continue;
              if (start > cursor) parts.push(<span key={`text-${cursor}`}>{sample.text.slice(cursor, start)}</span>);
              parts.push(
                <mark
                  key={`evidence-${finding.id}`}
                  className={`landing-evidence-highlight ${finding.status === 'confirmed' ? 'landing-evidence-confirmed' : 'landing-evidence-unclear'}`}
                  aria-label={`${finding.status === 'confirmed' ? 'Confirmed' : 'Unclear'}: ${sample.text.slice(start, end)}`}
                >
                  {sample.text.slice(start, end)}
                </mark>,
              );
              cursor = end;
            }
            if (cursor < sample.text.length) parts.push(<span key={`text-${cursor}`}>{sample.text.slice(cursor)}</span>);
            return parts;
          })()}
        </p>
      </div>
      <div className="landing-product-findings">
        {findings.map((finding, index) => {
          const status = (['confirmed', 'unclear', 'missing'] as Status[])[index];
          if (!status || !finding) return null;
          const StatusIcon = status === 'confirmed' ? Check : status === 'unclear' ? CircleHelp : ArrowRight;
          return (
            <article key={status} className={`landing-product-row ${playing ? `landing-row-enter landing-row-${index + 1}` : ''}`}>
              <StatusIcon aria-hidden="true" className={`h-4 w-4 shrink-0 ${status === 'confirmed' ? 'text-confirmed-fg' : status === 'unclear' ? 'text-unclear-fg' : 'text-missing-fg'}`} />
              <div className="min-w-0">
                <span className={`inline-flex rounded-input border px-2 py-0.5 text-xs font-bold ${statusClass[status]}`}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </span>
                <p className="mt-1 truncate text-sm font-bold text-brand-ink">{finding.label}</p>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-brand-muted">
                  {finding.quote ? `“${finding.quote}”` : 'No exact source wording; confirm this decision with the client.'}
                </p>
              </div>
            </article>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-brand-line px-4 py-3">
        <p className="text-xs text-brand-muted">A rules-based example, not a guess about intent.</p>
        <div className="flex shrink-0 gap-1">
          {playing && <button type="button" onClick={skip} className="min-h-11 rounded-input px-2 text-xs font-bold text-brand-indigo underline">Skip animation</button>}
          <button type="button" onClick={replay} className="min-h-11 rounded-input border border-brand-line px-3 text-xs font-bold text-brand-ink">
            <Play aria-hidden="true" className="mr-1 inline h-3.5 w-3.5" /> Replay
          </button>
        </div>
      </div>
    </div>
  );
}

function PublicHeader() {
  return (
    <header className="landing-nav sticky top-0 z-30 border-b border-brand-line bg-brand-bg/95 backdrop-blur">
      <nav className="mx-auto flex min-h-16 max-w-landing items-center gap-4 px-4 sm:px-6" aria-label="Main navigation">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-bold text-brand-ink">
          <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-input bg-brand-ink text-sm font-bold text-white">B</span>
          <span>BriefReady</span>
        </Link>
        <div className="ml-auto hidden items-center gap-5 md:flex">
          <a href="#how-it-works" className="min-h-11 py-3 text-sm font-semibold text-brand-muted hover:text-brand-ink">How it works</a>
          <a href="#features" className="min-h-11 py-3 text-sm font-semibold text-brand-muted hover:text-brand-ink">Features</a>
          <Link to="/accuracy" className="min-h-11 py-3 text-sm font-semibold text-brand-muted hover:text-brand-ink">Accuracy</Link>
          <a href="#faq" className="min-h-11 py-3 text-sm font-semibold text-brand-muted hover:text-brand-ink">FAQ</a>
        </div>
        <Link to="/app" className="min-h-11 rounded-input bg-brand-indigo px-4 py-2 text-sm font-bold leading-7 text-white">Open the app</Link>
      </nav>
      <nav className="mx-auto flex max-w-landing gap-4 overflow-x-auto px-4 pb-2 text-xs font-semibold text-brand-muted md:hidden" aria-label="Page sections">
        <a href="#how-it-works" className="min-h-11 shrink-0 py-3">How it works</a>
        <a href="#features" className="min-h-11 shrink-0 py-3">Features</a>
        <Link to="/accuracy" className="min-h-11 shrink-0 py-3">Accuracy</Link>
        <a href="#faq" className="min-h-11 shrink-0 py-3">FAQ</a>
      </nav>
    </header>
  );
}

export function LandingPage() {
  return (
    <>
      <PublicHeader />
      <main id="main-content">
        <section className="mx-auto grid max-w-landing items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:py-20">
          <div>
            <p className="text-sm font-bold text-brand-indigo">A clearer start for every project</p>
            <h1 className="mt-4 max-w-reading font-display text-4xl font-semibold leading-tight tracking-tight text-brand-ink sm:text-5xl">
              Turn a vague client message into a clear brief.
            </h1>
            <p className="mt-5 max-w-reading text-base leading-7 text-brand-muted">
              Paste a request. See what the client confirmed, what&apos;s unclear and what&apos;s missing, each with their exact words as proof. Then ask the right questions before you start.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/app" className="inline-flex min-h-12 items-center rounded-input bg-brand-indigo px-5 py-3 font-bold text-white">
                Try it now — no sign-up
              </Link>
              <a href="#how-it-works" className="inline-flex min-h-12 items-center rounded-input px-4 py-3 font-bold text-brand-indigo">
                See how it works <ArrowDown aria-hidden="true" className="ml-2 h-4 w-4" />
              </a>
            </div>
            <p className="mt-4 max-w-reading text-sm leading-6 text-brand-muted">
              Guests store nothing. Your text stays in your browser unless you turn on the AI check.
            </p>
          </div>
          <ProductFrame />
        </section>

        <section className="border-y border-brand-line bg-white" aria-labelledby="problem-heading">
          <div className="mx-auto max-w-landing px-4 py-12 sm:px-6">
            <h2 id="problem-heading" className="font-display text-2xl font-semibold text-brand-ink">“Build a modern website quickly.”</h2>
            <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-3">
              {['“Modern” does not say what to build.', '“Quickly” is not a date.', '“Website” leaves the scope open.'].map((statement) => (
                <li key={statement} className="border-t border-brand-line pt-3 text-sm leading-6 text-brand-ink">{statement}</li>
              ))}
            </ul>
            <p className="mt-6 text-sm font-semibold text-brand-ink">Four unanswered questions:</p>
            <ul className="mt-2 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
              {['How many pages?', 'What must it do?', 'Who writes the content?', 'What does “quickly” mean?'].map((question) => (
                <li key={question} className="border-t-2 border-brand-indigo pt-3 font-semibold text-brand-ink">{question}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-28 mx-auto max-w-landing px-4 py-14 sm:px-6">
          <div className="max-w-reading">
            <h2 className="font-display text-3xl font-semibold text-brand-ink">From message to a shared starting point</h2>
            <p className="mt-3 leading-7 text-brand-muted">Keep the client&apos;s request visible while you clarify the work together.</p>
          </div>
          <ol className="landing-steps mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title} className="landing-step relative border-t-2 border-brand-line pt-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-input bg-brand-indigo text-sm font-bold text-white" aria-hidden="true">{index + 1}</span>
                <h3 className="mt-3 text-lg font-bold text-brand-ink">{step.title}</h3>
                <p className="mt-1 text-sm leading-6 text-brand-muted">{step.body}</p>
                <div className="mt-4 border-t border-brand-line pt-3">
                  <p className="text-xs font-bold text-brand-indigo">{workflowPreviews[index]?.label}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-brand-muted">{workflowPreviews[index]?.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="features" className="scroll-mt-28 border-y border-brand-line bg-white">
          <div className="mx-auto max-w-landing px-4 py-14 sm:px-6">
            <h2 className="font-display text-3xl font-semibold text-brand-ink">What you get</h2>
            <ul className="mt-6 divide-y divide-brand-line">
              {features.map(([title, description]) => (
                <li key={title} className="grid gap-1 py-4 sm:grid-cols-[minmax(12rem,0.55fr)_1fr] sm:gap-8">
                  <h3 className="font-bold text-brand-ink">{title}</h3>
                  <p className="max-w-reading text-sm leading-6 text-brand-muted">{description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="accuracy" className="scroll-mt-28 mx-auto max-w-landing px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-l-4 border-brand-indigo pl-5">
            <div>
              <h2 className="font-display text-3xl font-semibold text-brand-ink">Measured, not claimed</h2>
              <p className="mt-2 max-w-reading text-sm leading-6 text-brand-muted">
                The current corpus is small and synthetic. These measurements do not guarantee results on real client requests.
              </p>
            </div>
            <Link to="/accuracy" className="inline-flex min-h-11 items-center gap-2 font-bold text-brand-indigo">
              See full evaluation <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <dl className="mt-6 grid gap-5 border-t border-brand-line pt-5 sm:grid-cols-3">
            <div><dt className="text-sm text-brand-muted">Held-out requests</dt><dd className="mt-1 text-2xl font-bold text-brand-ink">{evaluationSummary.heldoutFinal.caseCount}</dd></div>
            <div><dt className="text-sm text-brand-muted">Exact quote validity</dt><dd className="mt-1 text-2xl font-bold text-brand-ink">{(evaluationSummary.heldoutFinal.quoteValidity * 100).toFixed(1)}%</dd></div>
            <div><dt className="text-sm text-brand-muted">Reply proposal precision</dt><dd className="mt-1 text-2xl font-bold text-brand-ink">{(evaluationSummary.replyResolution.precision * 100).toFixed(1)}%</dd></div>
          </dl>
        </section>

        <section className="border-y border-brand-line bg-white" aria-labelledby="privacy-summary-heading">
          <div className="mx-auto max-w-landing px-4 py-12 sm:px-6">
            <h2 id="privacy-summary-heading" className="font-display text-3xl font-semibold text-brand-ink">Your request stays yours</h2>
            <ul className="mt-5 grid gap-4 sm:grid-cols-3">
              <li className="border-t border-brand-line pt-3 text-sm leading-6 text-brand-muted">No account, browser storage, or BriefReady database for your request.</li>
              <li className="border-t border-brand-line pt-3 text-sm leading-6 text-brand-muted">A <code>.briefready.json</code> file is saved or opened only when you choose the action.</li>
              <li className="border-t border-brand-line pt-3 text-sm leading-6 text-brand-muted">The optional AI check sends request text to the provider configured for the deployment.</li>
            </ul>
            <Link to="/privacy" className="mt-4 inline-flex min-h-11 items-center font-bold text-brand-indigo">Read privacy details <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" /></Link>
          </div>
        </section>

        <section id="faq" className="scroll-mt-28 mx-auto max-w-landing px-4 py-14 sm:px-6">
          <h2 className="font-display text-3xl font-semibold text-brand-ink">Frequently asked questions</h2>
          <div className="mt-5 divide-y divide-brand-line border-y border-brand-line">
            {faqs.map(([question, answer]) => (
              <details key={question} className="group py-4">
                <summary className="min-h-11 cursor-pointer py-2 font-bold text-brand-ink">{question}</summary>
                <p className="max-w-reading pb-2 text-sm leading-6 text-brand-muted">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bg-brand-indigo-soft">
          <div className="mx-auto flex max-w-landing flex-wrap items-center justify-between gap-5 px-4 py-10 sm:px-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-brand-ink">Start with the request you have.</h2>
              <p className="mt-1 text-sm text-brand-muted">Make the open decisions visible before the work begins.</p>
            </div>
            <Link to="/app" className="inline-flex min-h-12 items-center rounded-input bg-brand-indigo px-5 py-3 font-bold text-white">Open the app</Link>
          </div>
        </section>
      </main>
      <footer className="bg-brand-ink text-white">
        <div className="mx-auto flex max-w-landing flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm sm:px-6">
          <span>Made by Team Solo Syntax</span>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-4">
            <Link to="/app" className="min-h-11 py-3">App</Link>
            <Link to="/accuracy" className="min-h-11 py-3">Accuracy</Link>
            <Link to="/privacy" className="min-h-11 py-3">Privacy</Link>
            <a href="https://github.com/lakshmiv3322/BriefReady" className="min-h-11 py-3" target="_blank" rel="noreferrer">GitHub</a>
          </nav>
        </div>
      </footer>
    </>
  );
}
