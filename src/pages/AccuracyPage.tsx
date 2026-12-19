import evaluationSummary from '../data/evaluation-summary.json';

interface HeldoutFailure {
  id: string;
  missedConfirmed: string[];
  falseConfirms: string[];
}

interface ReplyFailure {
  id: string;
  misses: string[];
  unmatchedProposals: string[];
}

function percentage(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-input border border-brand-line bg-white p-4">
      <dt className="text-sm text-brand-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-bold text-brand-ink">{percentage(value)}</dd>
    </div>
  );
}

function CountMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-input border border-brand-line bg-white p-4">
      <dt className="text-sm text-brand-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-bold text-brand-ink">{value}</dd>
    </div>
  );
}

function Cohort({
  title,
  cohort,
}: {
  title: string;
  cohort: typeof evaluationSummary.dev;
}) {
  return (
    <section aria-labelledby={`${title.toLowerCase().replaceAll(' ', '-')}-heading`} className="mt-8">
      <h2 id={`${title.toLowerCase().replaceAll(' ', '-')}-heading`} className="font-display text-2xl font-semibold text-brand-ink">
        {title}
      </h2>
      <p className="mt-1 text-sm text-brand-muted">Synthetic evaluation · {cohort.caseCount} request cases</p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Exact quote validity" value={cohort.quoteValidity} />
        <Metric label="False-confirm rate" value={cohort.falseConfirmRate} />
        <Metric label="Not-a-request accuracy" value={cohort.notARequestAccuracy} />
        <CountMetric label="Unsupported brief lines" value={cohort.unsupportedBriefLines} />
      </dl>
      <div className="mt-4 overflow-x-auto rounded-card border border-brand-line bg-white">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <caption className="sr-only">{title} status metrics</caption>
          <thead className="border-b border-brand-line text-brand-muted">
            <tr>
              <th scope="col" className="p-3">Status</th>
              <th scope="col" className="p-3">Precision</th>
              <th scope="col" className="p-3">Recall</th>
              <th scope="col" className="p-3">F1</th>
              <th scope="col" className="p-3">Predicted</th>
              <th scope="col" className="p-3">Gold</th>
              <th scope="col" className="p-3">Matched</th>
            </tr>
          </thead>
          <tbody>
            {([
              ['Confirmed', cohort.confirmed],
              ['Unclear', cohort.unclear],
              ['Missing', cohort.missing],
            ] as const).map(([label, metric]) => (
              <tr key={label} className="border-b border-brand-line last:border-0">
                <th scope="row" className="p-3 font-semibold text-brand-ink">{label}</th>
                <td className="p-3">{percentage(metric.precision)}</td>
                <td className="p-3">{percentage(metric.recall)}</td>
                <td className="p-3">{percentage(metric.f1)}</td>
                <td className="p-3">{metric.predicted}</td>
                <td className="p-3">{metric.gold}</td>
                <td className="p-3">{metric.matched}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function AccuracyPage() {
  const reply = evaluationSummary.replyResolution;
  const heldoutFailures = evaluationSummary.failureExamples as HeldoutFailure[];
  const replyFailures = reply.failureExamples as ReplyFailure[];

  return (
    <main id="main-content" className="mx-auto w-full max-w-app flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <header className="max-w-reading">
        <p className="text-sm font-bold uppercase tracking-wider text-brand-indigo">Evidence, not a promise</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-brand-ink">Measured accuracy</h1>
        <p className="mt-4 leading-7 text-brand-muted">
          These results come from the in-repository synthetic evaluation set, not a representative sample of real client requests.
          The corpus has {evaluationSummary.dev.caseCount} development cases, {evaluationSummary.heldoutFinal.caseCount} held-out requests and {reply.caseCount} paired reply cases. Treat results as a way to inspect current
          behavior and failure cases, not as a guarantee for a particular project.
        </p>
      </header>
        <section aria-labelledby="cohort-comparison-heading" className="mt-8">
          <h2 id="cohort-comparison-heading" className="font-display text-2xl font-semibold text-brand-ink">Development and held-out comparison</h2>
          <div className="mt-3 overflow-x-auto rounded-card border border-brand-line bg-white">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <caption className="sr-only">Development and held-out aggregate evaluation comparison</caption>
              <thead className="border-b border-brand-line text-brand-muted">
                <tr>
                  <th scope="col" className="p-3">Measure</th>
                  <th scope="col" className="p-3">Development</th>
                  <th scope="col" className="p-3">Held-out first run</th>
                  <th scope="col" className="p-3">Held-out final</th>
                  <th scope="col" className="p-3">With playbooks</th>
                </tr>
              </thead>
              <tbody>
                {([
                  ['False-confirm rate', 'falseConfirmRate'],
                  ['Confirmed recall', 'confirmed'],
                  ['Unclear F1', 'unclear'],
                  ['Missing F1', 'missing'],
                ] as const).map(([label, key]) => {
                  const metric = (cohort: typeof evaluationSummary.dev | typeof evaluationSummary.heldoutFinal | typeof evaluationSummary.heldoutFirstRun | typeof evaluationSummary.heldoutPlaybook) => (
                    key === 'falseConfirmRate'
                      ? percentage(cohort.falseConfirmRate)
                      : key === 'confirmed'
                        ? percentage(cohort.confirmed.recall)
                        : key === 'unclear'
                          ? percentage(cohort.unclear.f1)
                          : percentage(cohort.missing.f1)
                  );
                  return (
                    <tr key={label} className="border-b border-brand-line last:border-0">
                      <th scope="row" className="p-3 font-semibold text-brand-ink">{label}</th>
                      <td className="p-3">{metric(evaluationSummary.dev)}</td>
                      <td className="p-3">{metric(evaluationSummary.heldoutFirstRun)}</td>
                      <td className="p-3">{metric(evaluationSummary.heldoutFinal)}</td>
                      <td className="p-3">{metric(evaluationSummary.heldoutPlaybook)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      <Cohort title="Development set" cohort={evaluationSummary.dev} />
      <Cohort title="Held-out first run" cohort={evaluationSummary.heldoutFirstRun} />
      <Cohort title="Held-out set" cohort={evaluationSummary.heldoutFinal} />
      <Cohort title="Held-out with playbooks" cohort={evaluationSummary.heldoutPlaybook} />
      <section aria-labelledby="reply-evaluation-heading" className="mt-8 rounded-card border border-brand-line bg-white p-5">
        <h2 id="reply-evaluation-heading" className="font-display text-2xl font-semibold text-brand-ink">Client reply resolution</h2>
        <p className="mt-1 text-sm text-brand-muted">Paired synthetic request-and-reply cases · {reply.caseCount} pairs</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Proposal precision" value={reply.precision} />
          <Metric label="Proposal recall" value={reply.recall} />
          <Metric label="Wrong-resolution rate" value={reply.wrongResolutionRate} />
          <div className="rounded-input border border-brand-line bg-white p-4">
            <dt className="text-sm text-brand-muted">Matched proposals</dt>
            <dd className="mt-1 text-2xl font-bold text-brand-ink">{reply.matched} / {reply.expected}</dd>
          </div>
        </dl>
      </section>
      <details className="mt-8 rounded-card border border-brand-line bg-white p-5">
        <summary className="min-h-11 cursor-pointer py-2 font-bold text-brand-ink">Evaluation methodology and failure counts</summary>
        <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
          {Object.entries(evaluationSummary.methodology).map(([label, description]) => (
            <div key={label}>
              <dt className="font-bold capitalize text-brand-ink">{label.replaceAll(/([A-Z])/g, ' $1')}</dt>
              <dd className="mt-1 leading-6 text-brand-muted">{description}</dd>
            </div>
          ))}
          <CountMetric label="Held-out fixed cases" value={evaluationSummary.heldoutFixedCases.length} />
          <CountMetric label="Held-out failure examples" value={evaluationSummary.failureExamples.length} />
          <CountMetric label="Reply failure examples" value={reply.failureExamples.length} />
        </dl>
      </details>
      {(heldoutFailures.length > 0 || replyFailures.length > 0) && (
        <section aria-labelledby="evaluation-failures-heading" className="mt-8">
          <h2 id="evaluation-failures-heading" className="font-display text-2xl font-semibold text-brand-ink">Failure examples</h2>
          <p className="mt-2 text-sm text-brand-muted">Synthetic case IDs and measured misses are shown to make known gaps inspectable.</p>
          {heldoutFailures.length > 0 && (
            <ul className="mt-3 divide-y divide-brand-line border-y border-brand-line">
              {heldoutFailures.map((failure) => (
                <li key={failure.id} className="py-3 text-sm leading-6">
                  <h3 className="font-bold text-brand-ink">{failure.id}</h3>
                  <p className="text-brand-muted">Missed confirmed: {failure.missedConfirmed.join(', ') || 'none'} · False confirms: {failure.falseConfirms.join(', ') || 'none'}</p>
                </li>
              ))}
            </ul>
          )}
          {replyFailures.length > 0 && (
            <ul className="mt-3 divide-y divide-brand-line border-y border-brand-line">
              {replyFailures.map((failure) => (
                <li key={failure.id} className="py-3 text-sm leading-6">
                  <h3 className="font-bold text-brand-ink">{failure.id}</h3>
                  <p className="text-brand-muted">Missed: {failure.misses.join(', ') || 'none'} · Unmatched proposals: {failure.unmatchedProposals.join(', ') || 'none'}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <p className="mt-6 max-w-reading text-sm leading-6 text-brand-muted">
        Do not paste real client text into an evaluation corpus without permission. The published set is synthetic-team data, not anonymized client communications.
      </p>
      <a className="mt-3 inline-flex min-h-11 items-center font-bold text-brand-indigo" href="https://github.com/lakshmiv3322/BriefReady/blob/main/docs/EVALUATION.md" target="_blank" rel="noreferrer">Read docs/EVALUATION.md</a>
      <p className="mt-6 text-sm text-brand-muted">Report generated: {evaluationSummary.generatedAt}. All figures are read from the repository evaluation summary.</p>
    </main>
  );
}
