import { ArrowRight, GitCompareArrows } from 'lucide-react';
import { getExpectationGaps } from '../core/expectationGap.js';
import { copy } from '../core/copy.js';
import type { Analysis } from '../core/types.js';

interface Props {
  analysis: Analysis;
  onJumpToFinding: (findingId: string) => void;
  compact?: boolean;
}

export function ExpectationGap({ analysis, onJumpToFinding, compact = false }: Props) {
  const gaps = getExpectationGaps(analysis.findings);

  if (gaps.length === 0) {
    return (
      <section className="border-t-2 border-brand-indigo pt-4">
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
      <header className="border-l-4 border-brand-indigo bg-white px-5 py-4">
        <div className="flex items-start gap-3">
          <GitCompareArrows aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-brand-indigo" />
          <div>
            <h2 id="expectation-gap-heading" className="text-xl font-bold text-brand-ink">{copy.expectationGap.title}</h2>
            <p className="mt-2 max-w-2xl text-sm text-brand-muted">{copy.expectationGap.intro}</p>
          </div>
        </div>
      </header>

      <p className="border-l-2 border-brand-indigo bg-brand-indigo-soft px-4 py-3 text-sm text-brand-ink">
        {copy.expectationGap.summary}
      </p>

      {gaps.map((gap, gapIndex) => (
        <article key={gap.findingId} className="border-t border-brand-line py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-unclear-fg">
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

          <div className={`mt-5 grid gap-x-5 gap-y-4 ${compact ? 'grid-cols-1' : 'md:grid-cols-3'}`}>
            {gap.readings.map((reading, readingIndex) => (
              <div
                key={`${gap.findingId}-${reading.title}`}
                className="border-t border-brand-line pt-3"
              >
                <p className="text-xs font-bold text-brand-muted">
                  Possible reading {readingIndex + 1}
                </p>
                <h3 className="mt-2 font-bold text-brand-ink">{reading.title}</h3>
                <p className="mt-2 text-sm leading-6 text-brand-muted">{reading.meaning}</p>
                <div className="mt-3 flex gap-2 border-l-2 border-brand-indigo pl-3">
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
