import type { Finding, SourceDoc } from './types.js';

export interface NormalizedText {
  norm: string;
  map: number[];
}

function originalLengthAt(text: string, index: number): number {
  const codePoint = text.codePointAt(index);
  return codePoint !== undefined && codePoint > 0xffff ? 2 : 1;
}

export function normalizeWithMap(text: string): NormalizedText {
  let norm = '';
  const map: number[] = [];
  let index = 0;

  while (index < text.length) {
    const length = originalLengthAt(text, index);
    const char = text.slice(index, index + length);
    let replacement = char
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[–—]/g, '-')
      .toLowerCase();

    if (/^\s+$/u.test(replacement) && replacement.length > 0) {
      if (norm.endsWith(' ')) {
        index += length;
        continue;
      }
      replacement = ' ';
    }

    for (let offset = 0; offset < replacement.length; offset += 1) {
      norm += replacement[offset];
      map.push(index);
    }
    index += length;
  }

  let start = 0;
  let end = norm.length;
  while (start < end && norm[start] === ' ') {
    start += 1;
  }
  while (end > start && norm[end - 1] === ' ') {
    end -= 1;
  }
  return { norm: norm.slice(start, end), map: map.slice(start, end) };
}

export function locateQuote(original: string, quote: string): { start: number; end: number } | null {
  if (!quote || quote.length < 2 || quote.includes('…') || quote.includes('...')) {
    return null;
  }

  const originalNormalized = normalizeWithMap(original);
  const quoteNormalized = normalizeWithMap(quote);
  if (!quoteNormalized.norm) {
    return null;
  }

  const matchIndex = originalNormalized.norm.indexOf(quoteNormalized.norm);
  if (matchIndex < 0) {
    return null;
  }

  const start = originalNormalized.map[matchIndex];
  const lastMatchIndex = matchIndex + quoteNormalized.norm.length - 1;
  const lastMapIndex = originalNormalized.map[lastMatchIndex];

  if (start === undefined || lastMapIndex === undefined) {
    return null;
  }

  const end = lastMapIndex + originalLengthAt(original, lastMapIndex);
  if (original.slice(start, end).length < 2) {
    return null;
  }

  return { start, end };
}

export function validateFinding(textOrDocs: string | SourceDoc[], finding: Finding): string | null {
  const docs = typeof textOrDocs === 'string'
    ? [{ id: 'request', kind: 'request' as const, label: 'Request', text: textOrDocs }]
    : textOrDocs;
  const doc = docs.find((candidate) => candidate.id === finding.docId);
  if (!doc) return 'Finding source document not found';
  if (!finding.label.trim() || finding.label.length > 120 || finding.label.includes('\n')) {
    return 'Invalid finding label';
  }
  if (!finding.reason.trim() || finding.reason.length > 220 || finding.reason.includes('\n')) {
    return 'Invalid finding reason';
  }
  if (!finding.id.trim()) {
    return 'Invalid finding id';
  }

  if (finding.status === 'missing') {
    if (finding.quote !== null || finding.start !== null || finding.end !== null) {
      return 'Missing findings must not contain quote offsets';
    }
    if (!finding.question?.trim()) {
      return 'Missing findings require a question';
    }
  } else {
    if (finding.quote === null || finding.start === null || finding.end === null) {
      return 'Quoted findings require quote offsets';
    }
    if (doc.text.slice(finding.start, finding.end) !== finding.quote) {
      return 'Quote offset mismatch';
    }
  }

  if (finding.status === 'confirmed') {
    if (finding.question !== null) {
      return 'Confirmed findings must not contain a question';
    }
  } else if (!finding.question?.trim()) {
    return 'Unclear findings require a question';
  }

  return null;
}

export function overlapRatio(
  a: { start: number; end: number },
  b: { start: number; end: number },
): number {
  const intersection = Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
  const shorter = Math.min(a.end - a.start, b.end - b.start);
  return shorter === 0 ? 0 : intersection / shorter;
}
