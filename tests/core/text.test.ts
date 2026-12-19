import { describe, expect, it } from 'vitest';
import { MAX_INPUT_CHARS } from '../../src/core/constants.js';
import { sanitizeInput, splitSentences, validateInput } from '../../src/core/text.js';

describe('sanitizeInput', () => {
  it('normalises CRLF and trims whitespace', () => {
    expect(sanitizeInput('  Hi\r\nteam\r\n  ')).toBe('Hi\nteam');
  });

  it('removes zero-width characters and control characters', () => {
    expect(sanitizeInput('Hel\u200blo\u200c\u0001 world')).toBe('Hello world');
  });

  it('normalises NBSP and repeated blank lines', () => {
    expect(sanitizeInput('Hello\u00a0world\n\n\n\nNext')).toBe('Hello world\n\nNext');
  });
});

describe('validateInput', () => {
  it('validates empty, short, long, and valid input', () => {
    const empty = validateInput('');
    const short = validateInput('eleven char');
    const long = validateInput('a'.repeat(MAX_INPUT_CHARS + 1));
    expect(empty.ok ? null : empty.reason).toBe('EMPTY');
    expect(short.ok ? null : short.reason).toBe('TOO_SHORT');
    expect(long.ok ? null : long.reason).toBe('TOO_LONG');
    expect(validateInput('Build a website')).toEqual({ ok: true });
  });
});

describe('splitSentences', () => {
  it('only treats line-start hyphens as bullets and trims trailing span whitespace', () => {
    expect(splitSentences('Use a dash - keep this mid-sentence')).toHaveLength(1);
    const text = '- First item\n- Second item  ';
    const spans = splitSentences(text);
    expect(spans).toHaveLength(2);
    for (const span of spans) {
      expect(span.text).toBe(span.text.trimEnd());
      expect(text.slice(span.start, span.end)).toBe(span.text);
    }
  });
  it('does not split decimals or currency amounts', () => {
    const text = 'The price is Rs. 5,000. Version 2.5 is ready!';
    const spans = splitSentences(text);
    expect(spans.map((span) => span.text)).toEqual([
      'The price is Rs. 5,000.',
      'Version 2.5 is ready!',
    ]);
  });

  it('does not split common abbreviations', () => {
    expect(splitSentences('Use e.g. a form. Then continue.').map((span) => span.text)).toEqual([
      'Use e.g. a form.',
      'Then continue.',
    ]);
  });

  it('splits lines and returns exact offsets', () => {
    const text = 'First line\nSecond line';
    const spans = splitSentences(text);
    expect(text.slice(spans[0]?.start ?? -1, spans[0]?.end ?? -1)).toBe('First line');
    expect(text.slice(spans[1]?.start ?? -1, spans[1]?.end ?? -1)).toBe('Second line');
  });
});
