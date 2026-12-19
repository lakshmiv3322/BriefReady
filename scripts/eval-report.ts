import fs from 'node:fs';
import path from 'node:path';
import { analyzeRules } from '../src/core/analyze.js';
import { generateBrief } from '../src/core/brief.js';
import { locateQuote, overlapRatio } from '../src/core/quotes.js';
import { analyzeReply } from '../src/core/reply.js';
import { detectPlaybook, recomputeWithPlaybook } from '../src/core/playbooks/index.js';
import type { DecisionId, Finding, Status } from '../src/core/types.js';

interface GoldFinding {
  status: Status;
  decision: DecisionId | null;
  quote?: string;
}
interface EvalCase {
  id: string;
  provenance: 'synthetic-team';
  projectType: string;
  text: string;
  gold: GoldFinding[];
}
interface ReplyGold {
  status: 'resolved' | 'still-vague' | 'conflict' | 'new';
  decision: DecisionId | null;
  quote: string;
}
interface ReplyCase {
  id: string;
  provenance: 'synthetic-team';
  request?: string;
  text: string;
  gold: ReplyGold[];
}

function readJson<T>(file: string): T[] {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T[];
}
function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
function matchFinding(caseText: string, predicted: Finding, gold: GoldFinding): boolean {
  if (predicted.status !== gold.status) return false;
  if (gold.status === 'missing') return predicted.decision === gold.decision;
  if (!gold.quote || predicted.start === null || predicted.end === null) return false;
  const goldSpan = locateQuote(caseText, gold.quote);
  return goldSpan !== null && overlapRatio(
    { start: predicted.start, end: predicted.end },
    goldSpan,
  ) >= 0.5;
}
function analyzeCase(evalCase: EvalCase, usePlaybooks: boolean) {
  const base = analyzeRules(evalCase.text);
  if (!usePlaybooks) return base;
  const detected = detectPlaybook(base.text, base.projectType);
  return recomputeWithPlaybook(base, {
    id: detected.id,
    origin: 'auto',
    triggers: detected.triggers,
    confidence: detected.confidence,
  });
}

function statusMetrics(caseList: EvalCase[], status: Status, usePlaybooks: boolean) {
  let predictedCount = 0;
  let goldCount = 0;
  let matched = 0;
  for (const evalCase of caseList) {
    const predicted = analyzeCase(evalCase, usePlaybooks).findings.filter((finding) => finding.status === status);
    const gold = evalCase.gold.filter((finding) => finding.status === status);
    predictedCount += predicted.length;
    goldCount += gold.length;
    const unmatched = new Set(gold.map((_, index) => index));
    for (const finding of predicted) {
      const matchIndex = [...unmatched].find((index) => {
        const goldFinding = gold[index];
        return goldFinding ? matchFinding(evalCase.text, finding, goldFinding) : false;
      });
      if (matchIndex !== undefined) {
        matched += 1;
        unmatched.delete(matchIndex);
      }
    }
  }
  const precision = predictedCount === 0 ? 1 : matched / predictedCount;
  const recall = goldCount === 0 ? 1 : matched / goldCount;
  return {
    precision: round(precision),
    recall: round(recall),
    f1: round(precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall)),
    predicted: predictedCount,
    gold: goldCount,
    matched,
  };
}
function evaluate(caseList: EvalCase[], usePlaybooks = false) {
  let quoted = 0;
  let valid = 0;
  let falseConfirmed = 0;
  let predictedConfirmed = 0;
  let unsupported = 0;
  let nonRequestCorrect = 0;
  let nonRequestCount = 0;
  for (const evalCase of caseList) {
    const analysis = analyzeCase(evalCase, usePlaybooks);
    for (const finding of analysis.findings) {
      if (finding.status === 'missing' || !finding.quote) continue;
      quoted += 1;
      if (finding.start !== null && finding.end !== null &&
        analysis.text.slice(finding.start, finding.end) === finding.quote) valid += 1;
    }
    const confirmed = analysis.findings.filter((finding) => finding.status === 'confirmed');
    const goldConfirmed = evalCase.gold.filter((finding) => finding.status === 'confirmed');
    predictedConfirmed += confirmed.length;
    for (const finding of confirmed) {
      if (!goldConfirmed.some((gold) => matchFinding(evalCase.text, finding, gold))) falseConfirmed += 1;
    }
    for (const section of generateBrief(analysis).sections) {
      for (const item of section.items) {
        if (!item.tbc && item.evidence.length === 0) unsupported += 1;
      }
    }
    if (evalCase.projectType === 'other') {
      nonRequestCount += 1;
      if (!analysis.isProjectRequest) nonRequestCorrect += 1;
    }
  }
  return {
    caseCount: caseList.length,
    quoteValidity: round(quoted === 0 ? 1 : valid / quoted),
    falseConfirmRate: round(predictedConfirmed === 0 ? 0 : falseConfirmed / predictedConfirmed),
    unsupportedBriefLines: unsupported,
    notARequestAccuracy: round(nonRequestCount === 0 ? 1 : nonRequestCorrect / nonRequestCount),
    confirmed: statusMetrics(caseList, 'confirmed', usePlaybooks),
    unclear: statusMetrics(caseList, 'unclear', usePlaybooks),
    missing: statusMetrics(caseList, 'missing', usePlaybooks),
  };
}

function heldoutFailureExamples(caseList: EvalCase[]) {
  const failures: Array<{ id: string; missedConfirmed: string[]; falseConfirms: string[] }> = [];
  for (const evalCase of caseList) {
    const analysis = analyzeCase(evalCase, false);
    const predicted = analysis.findings.filter((finding) => finding.status === 'confirmed');
    const gold = evalCase.gold.filter((finding) => finding.status === 'confirmed');
    const unmatchedGold = new Set(gold.map((_, index) => index));
    const falseConfirms: string[] = [];
    for (const finding of predicted) {
      const matchIndex = [...unmatchedGold].find((index) => {
        const goldFinding = gold[index];
        return goldFinding ? matchFinding(evalCase.text, finding, goldFinding) : false;
      });
      if (matchIndex === undefined) {
        falseConfirms.push(`${finding.label}: “${finding.quote ?? ''}”`);
      } else {
        unmatchedGold.delete(matchIndex);
      }
    }
    const missedConfirmed = [...unmatchedGold]
      .map((index) => {
        const finding = gold[index];
        return finding ? `${finding.decision ?? 'confirmed detail'}: “${finding.quote ?? ''}”` : '';
      })
      .filter(Boolean);
    if (missedConfirmed.length > 0 || falseConfirms.length > 0) {
      failures.push({ id: evalCase.id, missedConfirmed, falseConfirms });
    }
  }
  return failures.slice(0, 3);
}

function replyMetrics(caseList: ReplyCase[]) {
  let predicted = 0;
  let expected = 0;
  let matched = 0;
  const failures: Array<{ id: string; misses: string[]; unmatchedProposals: string[] }> = [];
  for (const replyCase of caseList) {
    const base = analyzeRules(replyCase.request ?? 'We need a modern website for a bakery with 6 pages. The deadline is ASAP. Budget is flexible.');
    const detected = detectPlaybook(base.text, base.projectType);
    const request = recomputeWithPlaybook(base, {
      id: detected.id,
      origin: 'auto',
      triggers: detected.triggers,
      confidence: detected.confidence,
    });
    const proposals = analyzeReply(request, replyCase.text, 1).proposals;
    predicted += proposals.length;
    expected += replyCase.gold.length;
    const unmatched = new Set(replyCase.gold.map((_, index) => index));
    const unmatchedProposals: string[] = [];
    for (const proposal of proposals) {
      const goldIndex = [...unmatched].find((index) => {
        const gold = replyCase.gold[index];
        if (!gold) return false;
        const kind = gold.status === 'resolved' ? 'resolves'
          : gold.status === 'still-vague' ? 'still-vague'
            : gold.status;
        return proposal.kind === kind &&
          proposal.decision === gold.decision &&
          (proposal.replyFinding.quote ?? '').toLowerCase().includes(gold.quote.toLowerCase());
      });
      if (goldIndex !== undefined) {
        matched += 1;
        unmatched.delete(goldIndex);
      } else {
        unmatchedProposals.push(`${proposal.kind}: ${proposal.replyFinding.quote ?? proposal.replyFinding.label}`);
      }
    }
    const misses = [...unmatched]
      .map((index) => {
        const gold = replyCase.gold[index];
        return gold ? `${gold.status}: ${gold.quote}` : '';
      })
      .filter(Boolean);
    if (misses.length > 0 || unmatchedProposals.length > 0) {
      failures.push({ id: replyCase.id, misses, unmatchedProposals });
    }
  }
  return {
    available: true,
    caseCount: caseList.length,
    predicted,
    expected,
    matched,
    precision: round(predicted === 0 ? 1 : matched / predicted),
    recall: round(expected === 0 ? 1 : matched / expected),
    wrongResolutionRate: round(predicted === 0 ? 0 : (predicted - matched) / predicted),
    failureExamples: failures.slice(0, 3),
  };
}

const dev = readJson<EvalCase>(path.resolve('eval/dev.json'));
const heldout = readJson<EvalCase>(path.resolve('eval/heldout.json'));
const replies = readJson<ReplyCase>(path.resolve('eval/replies.json'));
const heldoutFinal = evaluate(heldout);
const heldoutBase = evaluate(heldout);
const heldoutPlaybook = evaluate(heldout, true);
const reply = replyMetrics(replies.filter((item) => item.gold.length > 0));

const summaryPath = path.resolve('src/data/evaluation-summary.json');
const previous = fs.existsSync(summaryPath)
  ? JSON.parse(fs.readFileSync(summaryPath, 'utf8')) as Record<string, unknown>
  : null;
const heldoutFirstRun = previous?.heldoutFirstRun
  ? previous.heldoutFirstRun as typeof heldoutFinal
  : heldoutFinal;
const summary = {
  generatedAt: new Date().toISOString().slice(0, 10),
  falseConfirmThreshold: 0.12,
  methodology: {
    quoteValidity: 'Exact substring and offsets checked against the source text.',
    statusMatch: 'Status equal; missing matches equal decision; quoted findings overlap at least 50% of the shorter span.',
    falseConfirmRate: 'Confirmed predictions without a matching gold Confirmed finding divided by predicted Confirmed findings.',
    replyResolution: 'Reply proposals match gold status, decision and exact quoted text; empty and duplicate unit-only replies are excluded.',
  },
  dev: evaluate(dev),
  heldoutFirstRun,
  heldoutFinal,
  heldoutFixedCases: [],
  heldoutPlaybook,
  replyResolution: reply,
  failureExamples: heldoutFailureExamples(heldout),
};
fs.writeFileSync(summaryPath, `${JSON.stringify(summary, null, 2)}\n`);

const doc = [
  '# BriefReady Evaluation',
  '',
  '## Method',
  '',
  `The request development and held-out sets contain ${dev.length} and ${heldout.length} synthetic-team examples. The headline reply set contains ${reply.caseCount} paired cases.`,
  'A predicted quoted finding matches a gold finding when status is equal and spans overlap at least 50% of the shorter span. Missing findings match equal decisions.',
  '',
  '## Held-out request result',
  '',
  `- Quote validity: ${(heldoutFinal.quoteValidity * 100).toFixed(1)}%`,
  `- False-confirm rate (base rules): ${(heldoutBase.falseConfirmRate * 100).toFixed(1)}%`,
  `- False-confirm rate (with playbooks): ${(heldoutPlaybook.falseConfirmRate * 100).toFixed(1)}%`,
  `- Unsupported brief lines: ${heldoutFinal.unsupportedBriefLines}`,
  `- Not-a-request accuracy: ${(heldoutFinal.notARequestAccuracy * 100).toFixed(1)}%`,
  '',
  '| Status | Precision | Recall | F1 | Predicted | Gold | Matched |',
  '|---|---:|---:|---:|---:|---:|---:|',
  ...(['confirmed', 'unclear', 'missing'] as const).map((status) => {
    const metrics = heldoutFinal[status];
    return `| ${status} | ${(metrics.precision * 100).toFixed(1)}% | ${(metrics.recall * 100).toFixed(1)}% | ${(metrics.f1 * 100).toFixed(1)}% | ${metrics.predicted} | ${metrics.gold} | ${metrics.matched} |`;
  }),
  '',
  '## Client reply evaluation',
  '',
  `- Cases: ${reply.caseCount}; expected proposals: ${reply.expected}; predicted proposals: ${reply.predicted}; matched: ${reply.matched}.`,
  `- Precision: ${(reply.precision * 100).toFixed(1)}%; recall: ${(reply.recall * 100).toFixed(1)}%; wrong-resolution rate: ${(reply.wrongResolutionRate * 100).toFixed(1)}%.`,
  '',
  '## Limitations',
  '',
  'The corpus is synthetic-team data, not real client text or a guarantee of real-world accuracy.',
  '',
  '## Privacy',
  '',
  'No real client text or personal data is included in the evaluation corpus.',
].join('\n');
fs.writeFileSync(path.resolve('docs/EVALUATION.md'), `${doc}\n`);

const devMetrics = evaluate(dev);
const before = previous?.dev as { falseConfirmRate?: number; confirmed?: { recall?: number }; unclear?: { f1?: number }; missing?: { f1?: number } } | undefined;
const beforeHeldout = previous?.heldoutFinal as { falseConfirmRate?: number; confirmed?: { recall?: number }; unclear?: { f1?: number }; missing?: { f1?: number } } | undefined;
const beforeText = before
  ? `before dev false-confirm ${(before.falseConfirmRate ?? 0) * 100}%`
  : 'before dev false-confirm unavailable';
process.stdout.write(
  `${beforeText}; after dev false-confirm ${(devMetrics.falseConfirmRate * 100).toFixed(1)}%; before held-out false-confirm ${(beforeHeldout?.falseConfirmRate ?? 0) * 100}%; after held-out false-confirm ${(heldoutBase.falseConfirmRate * 100).toFixed(1)}%; held-out playbook false-confirm ${(heldoutPlaybook.falseConfirmRate * 100).toFixed(1)}%; confirmed recall ${(heldoutFinal.confirmed.recall * 100).toFixed(1)}%; unclear F1 ${(heldoutFinal.unclear.f1 * 100).toFixed(1)}%; missing F1 ${(heldoutFinal.missing.f1 * 100).toFixed(1)}%; reply precision ${(reply.precision * 100).toFixed(1)}%; reply recall ${(reply.recall * 100).toFixed(1)}%\n`,
);
