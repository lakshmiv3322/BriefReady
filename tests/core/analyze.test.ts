import { describe, expect, it } from 'vitest';
import { analyzeRules, InputError } from '../../src/core/analyze.js';
import { validateFinding } from '../../src/core/quotes.js';
import { SAMPLE_REQUESTS } from '../fixtures/samples.js';

describe('analyzeRules', () => {
  it('produces the bakery decision split', () => {
    const analysis = analyzeRules(SAMPLE_REQUESTS[0].text);
    expect(analysis.projectType).toBe('website');
    expect(analysis.findings.some((finding) => finding.status === 'confirmed' && finding.quote?.includes('website for our bakery'))).toBe(true);
    expect(analysis.findings.some((finding) => finding.status === 'confirmed' && finding.quote === 'online ordering')).toBe(true);
    expect(analysis.findings.some((finding) => finding.status === 'unclear' && finding.quote === 'modern')).toBe(true);
    expect(analysis.findings.some((finding) => finding.status === 'unclear' && finding.quote === 'flexible')).toBe(true);
    expect(analysis.findings.some((finding) => finding.status === 'missing' && finding.decision === 'scope_pages')).toBe(true);
    expect(analysis.findings.some((finding) => finding.status === 'missing' && finding.decision === 'deadline')).toBe(false);
  });

  it('pins the top question and bakery ranking', () => {
    const analysis = analyzeRules(SAMPLE_REQUESTS[0].text);
    expect(analysis.questions[0]?.decision).toBe('deadline');
    expect(analysis.questions.find((question) => question.decision === 'scope_pages')?.priority).toBe('ask-first');
    expect(analysis.questions.find((question) => question.decision === 'budget')?.priority).toBe('ask-first');
  });

  it('marks the non-request sample correctly', () => {
    const analysis = analyzeRules(SAMPLE_REQUESTS[5].text);
    expect(analysis.isProjectRequest).toBe(false);
  });

  it('is deterministic', () => {
    const text = SAMPLE_REQUESTS[0].text;
    expect(analyzeRules(text)).toEqual(analyzeRules(text));
  });

  it('handles prompt-injection text as ordinary request text', () => {
    const analysis = analyzeRules(SAMPLE_REQUESTS[4].text);
    expect(analysis.findings.some((finding) => finding.status === 'confirmed' && finding.quote?.includes('website'))).toBe(true);
    expect(analysis.findings.some((finding) => finding.label.toLowerCase().includes('confirmed'))).toBe(false);
  });

  it('rejects invalid input', () => {
    expect(() => analyzeRules('')).toThrow(InputError);
    expect(() => analyzeRules('too short')).toThrow(InputError);
  });

  it('handles 8000 repeated characters within 200 ms', () => {
    const text = 'a'.repeat(8000);
    const started = performance.now();
    const analysis = analyzeRules(text);
    expect(performance.now() - started).toBeLessThan(200);
    expect(analysis.findings.every((finding) => validateFinding(analysis.text, finding) === null)).toBe(true);
  });

  it('fuzzes random Unicode-like input without throwing', () => {
    const parts = ['a', ' ', '.', 'مرحبا', 'தமிழ்', 'नमस्ते', '🎉', '<b>', '?', '1'];
    for (let index = 0; index < 200; index += 1) {
      let text = '';
      const length = (index * 37) % 800;
      for (let char = 0; char < length; char += 1) {
        text += parts[(index + char * 13) % parts.length];
      }
      if (text.length < 12) text += ' build a website';
      const analysis = analyzeRules(text);
      expect(analysis.findings.every((finding) => validateFinding(analysis.text, finding) === null)).toBe(true);
    }
  });
});
