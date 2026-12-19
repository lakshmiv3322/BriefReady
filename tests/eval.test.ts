import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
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
  provenance: 'synthetic-team' | 'consented';
  projectType: string;
  text: string;
  gold: GoldFinding[];
  notes?: string;
}

interface ReplyGold {
  status: 'resolved' | 'still-vague' | 'conflict' | 'new';
  decision: DecisionId | null;
  quote: string;
}
interface ReplyCase {
  id: string;
  provenance: 'synthetic-team' | 'consented';
  request?: string;
  text: string;
  gold: ReplyGold[];
}

interface StatusMetrics {
  precision: number;
  recall: number;
  f1: number;
  predicted: number;
  gold: number;
  matched: number;
}

function readJson(file: string): EvalCase[] {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as EvalCase[];
}

function readReplyJson(file: string): ReplyCase[] {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as ReplyCase[];
}

function matchFinding(caseText: string, predicted: Finding, gold: GoldFinding): boolean {
  if (predicted.status !== gold.status) return false;
  if (gold.status === 'missing') return predicted.decision === gold.decision;
  if (!gold.quote) return false;
  const predictedStart = predicted.start;
  const predictedEnd = predicted.end;
  if (predictedStart === null || predictedEnd === null) return false;
  const goldSpan = locateQuote(caseText, gold.quote);
  if (!goldSpan) return false;
  return overlapRatio(
    { start: predictedStart, end: predictedEnd },
    goldSpan,
  ) >= 0.5;
}

function analyzeEvalCase(evalCase: EvalCase, usePlaybooks: boolean) {
  const analysis = analyzeRules(evalCase.text);
  if (!usePlaybooks) return analysis;
  const detected = detectPlaybook(analysis.text, analysis.projectType);
  return recomputeWithPlaybook(analysis, {
    id: detected.id,
    origin: 'auto',
    triggers: detected.triggers,
    confidence: detected.confidence,
  });
}

function statusMetrics(caseList: EvalCase[], status: Status, usePlaybooks = false): StatusMetrics {
  let predictedCount = 0;
  let goldCount = 0;
  let matched = 0;
  for (const evalCase of caseList) {
    const analysis = analyzeEvalCase(evalCase, usePlaybooks);
    const predicted = analysis.findings.filter((finding) => finding.status === status);
    const gold = evalCase.gold.filter((finding) => finding.status === status);
    predictedCount += predicted.length;
    goldCount += gold.length;
    const unmatchedGold = new Set(gold.map((_, index) => index));
    for (const finding of predicted) {
      const matchIndex = [...unmatchedGold].find((index) => {
        const goldFinding = gold[index];
        return goldFinding ? matchFinding(evalCase.text, finding, goldFinding) : false;
      });
      if (matchIndex !== undefined) {
        matched += 1;
        unmatchedGold.delete(matchIndex);
      }
    }
  }
  const precision = predictedCount === 0 ? 1 : matched / predictedCount;
  const recall = goldCount === 0 ? 1 : matched / goldCount;
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  return { precision, recall, f1, predicted: predictedCount, gold: goldCount, matched };
}

function quoteValidity(caseList: EvalCase[], usePlaybooks = false): number {
  let quoted = 0;
  let valid = 0;
  for (const evalCase of caseList) {
    const analysis = analyzeEvalCase(evalCase, usePlaybooks);
    for (const finding of analysis.findings) {
      if (finding.status === 'missing' || !finding.quote) continue;
      quoted += 1;
      if (finding.start !== null && finding.end !== null &&
        analysis.text.slice(finding.start, finding.end) === finding.quote) valid += 1;
    }
  }
  return quoted === 0 ? 1 : valid / quoted;
}

function unsupportedBriefLines(caseList: EvalCase[], usePlaybooks = false): number {
  let unsupported = 0;
  for (const evalCase of caseList) {
    const analysis = analyzeEvalCase(evalCase, usePlaybooks);
    const brief = generateBrief(analysis);
    for (const section of brief.sections) {
      for (const item of section.items) {
        if (!item.tbc && item.evidence.length === 0) unsupported += 1;
      }
    }
  }
  return unsupported;
}

export function falseConfirmRate(caseList: EvalCase[], usePlaybooks = false): number {
  let predicted = 0;
  let falseConfirmed = 0;
  for (const evalCase of caseList) {
    const analysis = analyzeEvalCase(evalCase, usePlaybooks);
    const confirmed = analysis.findings.filter((finding) => finding.status === 'confirmed');
    predicted += confirmed.length;
    const goldConfirmed = evalCase.gold.filter((finding) => finding.status === 'confirmed');
    for (const finding of confirmed) {
      const matched = goldConfirmed.some((goldFinding) => matchFinding(evalCase.text, finding, goldFinding));
      if (!matched) falseConfirmed += 1;
    }
  }
  return predicted === 0 ? 0 : falseConfirmed / predicted;
}

export function falseConfirmRateWithPlaybooks(caseList: EvalCase[]): number {
  return falseConfirmRate(caseList, true);
}

function notARequestAccuracy(caseList: EvalCase[]): number {
  const nonRequests = caseList.filter((evalCase) => evalCase.projectType === 'other');
  if (nonRequests.length === 0) return 1;
  let correct = 0;
  for (const evalCase of nonRequests) {
    if (!analyzeRules(evalCase.text).isProjectRequest) correct += 1;
  }
  return correct / nonRequests.length;
}

export function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function replyResolutionMetrics(caseList: ReplyCase[]) {
  let predicted = 0;
  let expected = 0;
  let matched = 0;
  const failures: Array<{ id: string; misses: string[]; unmatchedProposals: string[] }> = [];
  for (const replyCase of caseList) {
    const rawRequest = analyzeRules(replyCase.request ??
      'We need a modern website for a bakery with 6 pages. The deadline is ASAP. Budget is flexible.');
    const detected = detectPlaybook(rawRequest.text, rawRequest.projectType);
    const request = recomputeWithPlaybook(rawRequest, {
      id: detected.id,
      origin: 'auto',
      triggers: detected.triggers,
      confidence: detected.confidence,
    });
    const result = analyzeReply(request, replyCase.text, 1);
    const proposals = result.proposals;
    predicted += proposals.length;
    expected += replyCase.gold.length;
    const unmatched = new Set(replyCase.gold.map((_, index) => index));
    const unmatchedProposals: string[] = [];
    for (const proposal of proposals) {
      const goldIndex = [...unmatched].find((index) => {
        const gold = replyCase.gold[index];
        if (!gold) return false;
        const kind =
          gold.status === 'resolved' ? 'resolves'
            : gold.status === 'still-vague' ? 'still-vague'
              : gold.status;
        const quote = proposal.replyFinding.quote?.toLocaleLowerCase() ?? '';
        return proposal.kind === kind &&
          proposal.decision === gold.decision &&
          quote.includes(gold.quote.toLocaleLowerCase());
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
    precision: predicted === 0 ? 1 : round(matched / predicted),
    recall: expected === 0 ? 1 : round(matched / expected),
    wrongResolutionRate: predicted === 0 ? 0 : round((predicted - matched) / predicted),
    failureExamples: failures.slice(0, 3),
  };
}

export function evaluate(caseList: EvalCase[], usePlaybooks = false) {
  return {
    caseCount: caseList.length,
    quoteValidity: round(quoteValidity(caseList, usePlaybooks)),
    falseConfirmRate: round(falseConfirmRate(caseList, usePlaybooks)),
    unsupportedBriefLines: unsupportedBriefLines(caseList, usePlaybooks),
    notARequestAccuracy: round(notARequestAccuracy(caseList)),
    confirmed: statusMetrics(caseList, 'confirmed', usePlaybooks),
    unclear: statusMetrics(caseList, 'unclear', usePlaybooks),
    missing: statusMetrics(caseList, 'missing', usePlaybooks),
  };
}

describe('Round 3 evaluation corpus', () => {
  it('enforces invariant thresholds without writing reports', () => {
    const devPath = path.resolve('eval/dev.json');
    const heldoutPath = path.resolve('eval/heldout.json');
    const dev = readJson(devPath);
    const heldout = readJson(heldoutPath);
    const replyCases = readReplyJson(path.resolve('eval/replies.json'));
    expect(dev.length).toBeGreaterThanOrEqual(50);
    expect(heldout.length).toBeGreaterThanOrEqual(24);
    expect(replyCases.length).toBeGreaterThanOrEqual(20);
    expect(dev.every((item) => item.provenance === 'synthetic-team')).toBe(true);
    expect(heldout.every((item) => item.provenance === 'synthetic-team')).toBe(true);

    const heldoutMetrics = evaluate(heldout);
    const heldoutWithPlaybooks = evaluate(heldout, true);
    expect(heldoutMetrics.quoteValidity).toBe(1);
    expect(heldoutMetrics.unsupportedBriefLines).toBe(0);
    expect(heldoutMetrics.falseConfirmRate).toBeLessThanOrEqual(0.12);
    expect(heldoutMetrics.missing.gold).toBeGreaterThan(0);
    expect(heldoutWithPlaybooks.missing.predicted).not.toBe(heldoutMetrics.missing.predicted);
    expect(replyResolutionMetrics(replyCases).available).toBe(true);
    expect(replyResolutionMetrics(replyCases).caseCount).toBeGreaterThanOrEqual(20);
  }, 30_000);
});
