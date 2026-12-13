import { ArrowRight, GitCompareArrows } from 'lucide-react';
import { getExpectationGaps } from '../core/expectationGap.js';
import { copy } from '../core/copy.js';
import type { Analysis } from '../core/types.js';

interface Props {
  analysis: Analysis;
  onJumpToFinding: (findingId: string) => void;
}

export function ExpectationGap({ analysis, onJumpToFinding }: Props) {
  const gaps = getExpectationGaps(analysis.findings);

  if (gaps.length === 0) {
    return (
      <section className="rounded-card border border-brand-line bg-white p-6 shadow-soft">
        <div className="flex items-start gap-3">
          <GitCompareArrows aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand-indigo" />
          <div>
            <h2 className="text-lg font-bold">{copy.expectationGap.title}</h2>
            <p className="mt-2 text-sm text-brand-muted">{copy.expectationGap.noGaps}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="expectation-gap-heading" className="space-y-5">
      <header className="overflow-hidden rounded-card bg-brand-ink p-6 text-white shadow-soft sm:p-8">
        <div className="flex items-start gap-3">
          <GitCompareArrows aria-hidden="true" className="mt-1 h-6 w-6 shrink-0 text-brand-indigo-soft" />
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-indigo-soft">Expectation Gap</p>
            <h2 id="expectation-gap-heading" className="mt-2 text-2xl font-bold">{copy.expectationGap.title}</h2>
            <p className="mt-3 max-w-2xl text-sm text-white/90">{copy.expectationGap.intro}</p>
          </div>
        </div>
      </header>

      <p className="rounded-card border border-brand-line bg-brand-indigo-soft px-4 py-3 text-sm text-brand-ink">
        {copy.expectationGap.summary}
      </p>

      {gaps.map((gap, gapIndex) => (
        <article key={gap.findingId} className="rounded-card border border-brand-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-unclear-fg">
                Unclear wording {gapIndex + 1}
              </p>
              <blockquote className="mt-2 border-l-4 border-unclear-mark pl-3 text-xl font-bold text-brand-ink">
                “{gap.quote}”
              </blockquote>
            </div>
            <button
              type="button"
              onClick={() => onJumpToFinding(gap.findingId)}
              className="min-h-11 rounded-input border border-brand-line px-3 py-2 text-sm font-bold text-brand-indigo"
            >
              View in review
            </button>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {gap.readings.map((reading, readingIndex) => (
              <div
                key={`${gap.findingId}-${reading.title}`}
                className="relative rounded-card border border-brand-line bg-brand-bg p-4"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                  Possible reading {readingIndex + 1}
                </p>
                <h3 className="mt-2 font-bold text-brand-ink">{reading.title}</h3>
                <p className="mt-2 text-sm leading-6 text-brand-muted">{reading.meaning}</p>
                <div className="mt-4 flex gap-2 rounded-input border border-brand-line bg-white p-3">
                  <ArrowRight aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand-indigo" />
                  <p className="text-xs leading-5 text-brand-ink">
                    <span className="font-bold">Possible impact: </span>
                    {reading.scopeImpact}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </article>
      ))}
    </section>
  );
}
