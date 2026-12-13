import { useEffect, useState } from 'react';
import { ArrowDown, CheckCircle2, HelpCircle, Play, Sparkles } from 'lucide-react';

interface Props {
  onTryExample: () => void;
}

export function LandingHero({ onTryExample }: Props) {
  const [replayKey, setReplayKey] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setPlaying(false);
      return;
    }

    setPlaying(true);
    const timeout = window.setTimeout(() => setPlaying(false), 5000);
    return () => window.clearTimeout(timeout);
  }, [replayKey]);

  const replay = () => {
    setPlaying(true);
    setReplayKey((key) => key + 1);
  };

  return (
    <section aria-labelledby="landing-hero-heading" className="landing-hero mb-10 overflow-hidden rounded-card border border-brand-line bg-white shadow-soft">
      <div className="grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-[0.85fr_1.15fr] lg:p-10">
        <div className="relative z-10">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-indigo">
            <Sparkles aria-hidden="true" className="h-4 w-4" />
            A clearer start for every project
          </p>
          <h1 id="landing-hero-heading" className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-brand-ink sm:text-4xl">
            From vague request
            <span className="block text-brand-indigo">to a brief you can trust.</span>
          </h1>
          <p className="mt-4 max-w-xl leading-7 text-brand-muted">
            See what the client actually said, what is still open, and what to ask before you start building.
          </p>
          <button
            type="button"
            onClick={onTryExample}
            className="mt-6 min-h-12 rounded-input bg-brand-indigo px-5 py-3 font-bold text-white"
          >
            Try bakery example
            <ArrowDown aria-hidden="true" className="ml-2 inline h-4 w-4" />
          </button>
          <p className="mt-2 text-xs text-brand-muted">Loads a sample into the box below. It will not run until you choose Review request.</p>
        </div>

        <div className="landing-demo rounded-card bg-brand-bg p-4 sm:p-5">
          <div
            key={replayKey}
            className={`landing-demo-sequence ${playing ? 'is-playing' : 'is-complete'}`}
            role="img"
            aria-label="Example: a bakery website request has a confirmed website, an unclear deadline, and pages still to decide"
          >
            <div className="rounded-card border border-brand-line bg-white p-4 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">A client message</p>
              <p className="landing-demo-message mt-3 text-sm leading-7 text-brand-ink">
                “We need a <mark className="landing-vague">modern</mark> bakery website. Make it <mark className="landing-vague">simple and clean</mark>. We need it <mark className="landing-vague">ASAP</mark>.”
              </p>
            </div>

            <div className="landing-demo-cards mt-3 grid gap-2 sm:grid-cols-3">
              <div className="landing-demo-card rounded-card border border-confirmed-mark bg-confirmed-bg p-3">
                <p className="flex items-center gap-1 text-xs font-bold text-confirmed-fg">
                  <CheckCircle2 className="h-4 w-4" />
                  Confirmed
                </p>
                <p className="mt-2 text-sm font-bold text-brand-ink">Bakery website</p>
                <p className="mt-1 text-xs text-brand-muted">“website”</p>
              </div>
              <div className="landing-demo-card rounded-card border border-unclear-mark bg-unclear-bg p-3">
                <p className="flex items-center gap-1 text-xs font-bold text-unclear-fg">
                  <HelpCircle className="h-4 w-4" />
                  Unclear
                </p>
                <p className="mt-2 text-sm font-bold text-brand-ink">“ASAP”</p>
                <p className="mt-1 text-xs text-brand-muted">Ask for an exact date</p>
              </div>
              <div className="landing-demo-card rounded-card border border-missing-bg bg-white p-3">
                <p className="text-xs font-bold text-missing-fg">Still to decide</p>
                <p className="mt-2 text-sm font-bold text-brand-ink">Pages & deadline</p>
                <p className="mt-1 text-xs text-brand-muted">Confirm before kickoff</p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-brand-muted">A preview, not a guess about client intent.</p>
            <div className="flex gap-2">
              {playing && (
                <button
                  type="button"
                  onClick={() => setPlaying(false)}
                  className="min-h-11 rounded-input px-3 py-2 text-xs font-bold text-brand-indigo underline"
                >
                  Skip animation
                </button>
              )}
              <button
                type="button"
                onClick={replay}
                className="min-h-11 rounded-input border border-brand-line bg-white px-3 py-2 text-xs font-bold text-brand-ink"
              >
                <Play aria-hidden="true" className="mr-1 inline h-3.5 w-3.5" />
                Replay
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
