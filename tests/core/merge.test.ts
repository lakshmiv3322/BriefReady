import { describe, expect, it } from 'vitest';
import { analyzeRules } from '../../src/core/analyze.js';
import { mergeModelFindings } from '../../src/core/merge.js';
import type { ModelFinding } from '../../src/core/types.js';

describe('mergeModelFindings', () => {
  it('rejects fabricated quotes and vague confirmed evidence', () => {
    const analysis = analyzeRules('Build a modern website quickly.');
    const candidates: ModelFinding[] = [
      { status: 'confirmed', category: 'feature', decision: 'core_features', label: 'Payments', quote: 'invented claim', reason: 'Not in text.', question: null },
      { status: 'confirmed', category: 'style', decision: 'design_direction', label: 'Modern style', quote: 'modern', reason: 'Vague style.', question: null },
    ];
    const merged = mergeModelFindings(analysis, candidates);
    expect(merged.added).toBe(0);
    expect(merged.rejected).toBe(2);
    expect(merged.ungroundedBlocked).toBe(2);
  });

  it('accepts grounded exact evidence and rebuilds questions', () => {
    const analysis = analyzeRules('Need a website. Calendar syncing is requested.');
    const candidates: ModelFinding[] = [
      { status: 'confirmed', category: 'feature', decision: 'core_features', label: 'Calendar syncing', quote: 'Calendar syncing', reason: 'The request explicitly includes calendar syncing.', question: null },
    ];
    const merged = mergeModelFindings(analysis, candidates);
    expect(merged.analysis.mode).toBe('rules+ai');
    expect(merged.added).toBeGreaterThanOrEqual(1);
    expect(merged.ungroundedBlocked).toBe(0);
  });

  it('caps missing candidates at three', () => {
    const analysis = analyzeRules('Build a website.');
    const candidates: ModelFinding[] = Array.from({ length: 5 }, (_, index) => ({
      status: 'missing' as const,
      category: 'other' as const,
      decision: 'other' as const,
      label: `Extra detail ${index}`,
      quote: null,
      reason: 'The request leaves this detail open.',
      question: 'What detail should we confirm?',
    }));
    const merged = mergeModelFindings(analysis, candidates);
    expect(merged.added).toBeLessThanOrEqual(3);
  });

  it('counts unsupported quote claims blocked by the trust check', () => {
    const analysis = analyzeRules('Build a website.');
    const merged = mergeModelFindings(analysis, [
      { status: 'confirmed', category: 'feature', decision: 'core_features', label: 'Payments', quote: 'fabricated payment evidence', reason: 'Unsupported.', question: null },
    ]);
    expect(merged.ungroundedBlocked).toBe(1);
  });

  it('sanitises hostile markup', () => {
    const analysis = analyzeRules('Build a website.');
    const candidates: ModelFinding[] = [
      { status: 'unclear', category: 'other', decision: 'other', label: 'Bad <script>alert(1)</script>', quote: 'website', reason: '```hostile```', question: '<b>What?</b>' },
    ];
    const merged = mergeModelFindings(analysis, candidates);
    expect(JSON.stringify(merged.analysis)).not.toContain('<script>');
  });
});
