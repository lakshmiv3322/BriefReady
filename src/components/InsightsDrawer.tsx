import { Drawer, EmptyState } from './ui/index.js';
import { ExpectationGap } from './ExpectationGap.js';
import { KickoffReadiness } from './KickoffReadiness.js';
import { ScopeRisks } from './ScopeRisks.js';
import type { Analysis } from '../core/types.js';

interface Props {
  open: boolean;
  onClose: () => void;
  analysis: Analysis | null;
  onAnnounce: (message: string) => void;
  onJumpToFinding: (findingId: string) => void;
  onOpenQuestions: (question: string) => void;
}

export function InsightsDrawer({
  open,
  onClose,
  analysis,
  onAnnounce,
  onJumpToFinding,
  onOpenQuestions,
}: Props) {
  return (
    <Drawer open={open} title="Insights" onClose={onClose}>
      {!analysis ? (
        <EmptyState title="Review a request first">Expectation Gap, scope risks, and kickoff readiness appear after a request has been reviewed.</EmptyState>
      ) : (
        <div className="space-y-8">
          <section aria-labelledby="insights-expectation-heading">
            <h2 id="insights-expectation-heading" className="border-l-4 border-brand-indigo pl-3 font-display text-xl font-semibold text-brand-ink">Expectation Gap</h2>
            <p className="mb-3 mt-2 text-sm text-brand-muted">Possible readings of unclear wording, not claims about intent.</p>
            <ExpectationGap analysis={analysis} onJumpToFinding={onJumpToFinding} compact />
          </section>
          <section aria-labelledby="insights-scope-heading">
            <h2 id="insights-scope-heading" className="border-l-4 border-brand-indigo pl-3 font-display text-xl font-semibold text-brand-ink">Scope Risks</h2>
            <ScopeRisks risks={analysis.scopeRisks} onAsk={onOpenQuestions} onAnnounce={onAnnounce} />
          </section>
          <section aria-labelledby="insights-kickoff-heading">
            <h2 id="insights-kickoff-heading" className="border-l-4 border-brand-indigo pl-3 font-display text-xl font-semibold text-brand-ink">Kickoff Readiness</h2>
            <KickoffReadiness analysis={analysis} onAnnounce={onAnnounce} onJumpToFinding={onJumpToFinding} />
          </section>
          {analysis.findings.filter((finding) => finding.status === 'unclear' && finding.state === 'active').length === 0 &&
            analysis.scopeRisks.length === 0 &&
            analysis.questions.length === 0 && (
              <p className="text-sm text-brand-muted" aria-live="polite">No open insights were detected in this review.</p>
            )}
        </div>
      )}
    </Drawer>
  );
}
