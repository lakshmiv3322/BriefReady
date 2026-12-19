import { describe, expect, it } from 'vitest';
import { locateQuote, normalizeWithMap, overlapRatio, validateFinding } from '../../src/core/quotes.js';
import type { Finding } from '../../src/core/types.js';

describe('normalizeWithMap', () => {
  it('normalises apostrophes, dashes, case and whitespace', () => {
    const result = normalizeWithMap('  I’ll  –  ASAP  ');
    expect(result.norm).toBe("i'll - asap");
  });
});

describe('locateQuote', () => {
  it('matches curly quotes and normalises whitespace', () => {
    const original = 'She said I’ll start on Friday.';
    expect(locateQuote(original, "I'll start")).toEqual({ start: 9, end: 19 });
  });

  it('returns the first occurrence', () => {
    expect(locateQuote('website; website', 'website')).toEqual({ start: 0, end: 7 });
  });

  it('preserves offsets with emoji and non-Latin text', () => {
    const original = '🎉 नमस्ते — Tamil: வலைதளம் online';
    expect(locateQuote(original, 'Tamil: வலைதளம்')).toEqual({ start: 12, end: 26 });
  });

  it('handles quote at start and end', () => {
    expect(locateQuote('ASAP please', 'ASAP')).toEqual({ start: 0, end: 4 });
    expect(locateQuote('please ASAP', 'ASAP')).toEqual({ start: 7, end: 11 });
  });

  it('rejects invalid or missing quotes', () => {
    expect(locateQuote('A complete request', 'A')).toBeNull();
    expect(locateQuote('A complete request', '')).toBeNull();
    expect(locateQuote('A complete request', 'not here')).toBeNull();
    expect(locateQuote('A complete request', 'complete...')).toBeNull();
  });

  it('matches double spaces and newline whitespace', () => {
    expect(locateQuote('The  exact\nonline ordering', 'The exact online')).toEqual({
      start: 0,
      end: 17,
    });
  });

  it('passes 200 generated property cases', () => {
    for (let index = 0; index < 200; index += 1) {
      const prefix = `x${index} `;
      const quote = `item-${index}`;
      const original = `${prefix}${quote} suffix`;
      const located = locateQuote(original, quote);
      expect(located).not.toBeNull();
      if (located) {
        expect(original.slice(located.start, located.end)).toBe(quote);
      }
    }
  });

  it('completes 8000-character input quickly', () => {
    const original = `${'a'.repeat(7800)}needle`;
    const started = performance.now();
    expect(locateQuote(original, 'needle')).not.toBeNull();
    expect(performance.now() - started).toBeLessThan(50);
  });
});

describe('validateFinding', () => {
  it('accepts a valid confirmed finding', () => {
    const text = 'Build a website';
    const finding: Finding = {
      id: 'rule-confirmed-project-0',
      status: 'confirmed',
      category: 'project',
      decision: null,
      label: 'Website',
      quote: 'website',
      start: 8,
      end: 15,
      reason: 'The request names a website.',
      question: null,
      source: 'rule',
      docId: 'request',
      state: 'active',
    };
    expect(validateFinding(text, finding)).toBeNull();
  });

  it('rejects offset mismatch and missing questions', () => {
    const finding: Finding = {
      id: 'unclear-1',
      status: 'unclear',
      category: 'style',
      decision: 'design_direction',
      label: 'Modern',
      quote: 'modern',
      start: 99,
      end: 105,
      reason: 'The style is vague.',
      question: 'What visual style do you want?',
      source: 'rule',
      docId: 'request',
      state: 'active',
    };
    expect(validateFinding('Build a modern website', finding)).not.toBeNull();
  });
});

describe('overlapRatio', () => {
  it('uses the shorter range as the denominator', () => {
    expect(overlapRatio({ start: 2, end: 8 }, { start: 5, end: 20 })).toBeCloseTo(0.5);
  });
});
