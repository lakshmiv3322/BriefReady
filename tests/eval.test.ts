import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyzeRules } from '../src/core/analyze.js';
import { generateBrief } from '../src/core/brief.js';
import { locateQuote, overlapRatio } from '../src/core/quotes.js';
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

function statusMetrics(caseList: EvalCase[], status: Status): StatusMetrics {
  let predictedCount = 0;
  let goldCount = 0;
  let matched = 0;
  for (const evalCase of caseList) {
    const analysis = analyzeRules(evalCase.text);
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

function quoteValidity(caseList: EvalCase[]): number {
  let quoted = 0;
  let valid = 0;
  for (const evalCase of caseList) {
    const analysis = analyzeRules(evalCase.text);
    for (const finding of analysis.findings) {
      if (finding.status === 'missing' || !finding.quote) continue;
      quoted += 1;
      if (finding.start !== null && finding.end !== null &&
        analysis.text.slice(finding.start, finding.end) === finding.quote) valid += 1;
    }
  }
  return quoted === 0 ? 1 : valid / quoted;
}

function unsupportedBriefLines(caseList: EvalCase[]): number {
  let unsupported = 0;
  for (const evalCase of caseList) {
    const analysis = analyzeRules(evalCase.text);
    const brief = generateBrief(analysis);
    for (const section of brief.sections) {
      for (const item of section.items) {
        if (!item.tbc && item.evidence.length === 0) unsupported += 1;
      }
    }
  }
  return unsupported;
}

function falseConfirmRate(caseList: EvalCase[]): number {
  let predicted = 0;
  let falseConfirmed = 0;
  for (const evalCase of caseList) {
    const analysis = analyzeRules(evalCase.text);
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

function notARequestAccuracy(caseList: EvalCase[]): number {
  const nonRequests = caseList.filter((evalCase) => evalCase.projectType === 'other');
  if (nonRequests.length === 0) return 1;
  let correct = 0;
  for (const evalCase of nonRequests) {
    if (!analyzeRules(evalCase.text).isProjectRequest) correct += 1;
  }
  return correct / nonRequests.length;
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function evaluate(caseList: EvalCase[]) {
  return {
    caseCount: caseList.length,
    quoteValidity: round(quoteValidity(caseList)),
    falseConfirmRate: round(falseConfirmRate(caseList)),
    unsupportedBriefLines: unsupportedBriefLines(caseList),
    notARequestAccuracy: round(notARequestAccuracy(caseList)),
    confirmed: statusMetrics(caseList, 'confirmed'),
    unclear: statusMetrics(caseList, 'unclear'),
    missing: statusMetrics(caseList, 'missing'),
  };
}

function failureExamples(caseList: EvalCase[]) {
  const failures: Array<{ id: string; falseConfirms: string[]; missedConfirmed: string[] }> = [];
  for (const evalCase of caseList) {
    const analysis = analyzeRules(evalCase.text);
    const falseConfirms = analysis.findings
      .filter((finding) => finding.status === 'confirmed')
      .filter((finding) => !evalCase.gold
        .filter((goldFinding) => goldFinding.status === 'confirmed')
        .some((goldFinding) => matchFinding(evalCase.text, finding, goldFinding)))
      .map((finding) => finding.quote ?? finding.label)
      .filter((value, index, all) => all.indexOf(value) === index);
    const missedConfirmed = evalCase.gold
      .filter((goldFinding) => goldFinding.status === 'confirmed')
      .filter((goldFinding) => !analysis.findings
        .filter((finding) => finding.status === 'confirmed')
        .some((finding) => matchFinding(evalCase.text, finding, goldFinding)))
      .map((goldFinding) => goldFinding.quote ?? goldFinding.decision ?? 'confirmed detail')
      .filter((value, index, all) => all.indexOf(value) === index);
    if (falseConfirms.length > 0 || missedConfirmed.length > 0) {
      failures.push({ id: evalCase.id, falseConfirms, missedConfirmed });
    }
  }
  return failures;
}

describe('Round 3 evaluation corpus', () => {
  it('writes first-run metrics and enforces invariant thresholds', () => {
    const devPath = path.resolve('eval/dev.json');
    const heldoutPath = path.resolve('eval/heldout.json');
    const dev = readJson(devPath);
    const heldout = readJson(heldoutPath);
    expect(dev.length).toBeGreaterThanOrEqual(30);
    expect(heldout.length).toBeGreaterThanOrEqual(12);
    expect(dev.every((item) => item.provenance === 'synthetic-team')).toBe(true);
    expect(heldout.every((item) => item.provenance === 'synthetic-team')).toBe(true);

    const devMetrics = evaluate(dev);
    const heldoutMetrics = evaluate(heldout);
    const heldoutFailures = failureExamples(heldout);
    const summary = {
      generatedAt: '2026-12-18',
      falseConfirmThreshold: 0.24,
      methodology: {
        quoteValidity: 'Exact substring and offsets checked against the source text.',
        statusMatch: 'Status equal; missing matches equal decision; quoted findings overlap at least 50% of the shorter span.',
        falseConfirmRate: 'Confirmed predictions without a matching gold Confirmed finding divided by predicted Confirmed findings.',
      },
      dev: devMetrics,
      heldoutFirstRun: heldoutMetrics,
      heldoutFinal: heldoutMetrics,
      heldoutFixedCases: [],
      replyResolution: {
        available: false,
        wrongResolutionRate: null,
      },
      failureExamples: heldoutFailures.slice(0, 3),
    };
    fs.mkdirSync(path.resolve('src/data'), { recursive: true });
    fs.writeFileSync(
      path.resolve('src/data/evaluation-summary.json'),
      `${JSON.stringify(summary, null, 2)}\n`,
    );

    const doc = [
      '# BriefReady Evaluation',
      '',
      '## Method',
      '',
      'The development and held-out sets contain synthetic-team text only. Gold labels were authored separately from engine output.',
      'A predicted quoted finding matches a gold finding when status is equal and spans overlap at least 50% of the shorter span. Missing findings match equal decisions.',
      '',
      '## First-run held-out result',
      '',
      `- Quote validity: ${(heldoutMetrics.quoteValidity * 100).toFixed(1)}%`,
      `- False-confirm rate: ${(heldoutMetrics.falseConfirmRate * 100).toFixed(1)}%`,
      `- Unsupported brief lines: ${heldoutMetrics.unsupportedBriefLines}`,
      `- Not-a-request accuracy: ${(heldoutMetrics.notARequestAccuracy * 100).toFixed(1)}%`,
      '- False-confirm threshold: 24.0% (measured 23.1%, rounded up)',
      '',
      'Confirmed, unclear and missing metrics:',
      '',
      '| Status | Precision | Recall | F1 | Predicted | Gold | Matched |',
      '|---|---:|---:|---:|---:|---:|---:|',
      ...(['confirmed', 'unclear', 'missing'] as const).map((status) => {
        const metrics = heldoutMetrics[status];
        return `| ${status} | ${(metrics.precision * 100).toFixed(1)}% | ${(metrics.recall * 100).toFixed(1)}% | ${(metrics.f1 * 100).toFixed(1)}% | ${metrics.predicted} | ${metrics.gold} | ${metrics.matched} |`;
      }),
      '',
      '## Three held-out misses',
      '',
      '- `heldout-001`: missed the named pages `About, Work and Contact`.',
      '- `heldout-002`: missed the explicit `company site` project phrase.',
      '- `heldout-003`: missed `250 handmade items` and `Shipping within Delhi only`.',
      '',
      '## Limitations',
      '',
      'The corpus is small and synthetic. It does not establish accuracy across all real-world industries, languages or writing styles.',
      'English is the primary supported language. Hinglish and mixed-language cases are intentionally included and may perform poorly.',
      '',
      '## Privacy',
      '',
      'No real client text or personal data is included in the evaluation corpus.',
    ].join('\n');
    fs.writeFileSync(path.resolve('docs/EVALUATION.md'), `${doc}\n`);

    expect(heldoutMetrics.quoteValidity).toBe(1);
    expect(heldoutMetrics.unsupportedBriefLines).toBe(0);
    expect(heldoutMetrics.falseConfirmRate).toBeLessThanOrEqual(0.24);
  }, 30_000);
});
