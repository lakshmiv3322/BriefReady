import type { Finding } from './types.js';

export function mergeAdjacentEvidence(text: string, findings: Finding[]): Finding[] {
  const merged = findings.map((finding) => ({ ...finding }));
  for (let index = 0; index < merged.length; index += 1) {
    const initial = merged[index];
    if (!initial || initial.status !== 'confirmed' || initial.start === null || initial.end === null) continue;
    let current: Finding = initial;
    const currentStart = initial.start;
    let currentEnd = initial.end;
    for (let nextIndex = index + 1; nextIndex < merged.length; nextIndex += 1) {
      const next = merged[nextIndex];
      if (!next || next.status !== current.status || next.decision !== current.decision ||
        next.start === null || next.end === null) continue;
      if (next.start < currentStart) continue;

      const between = text.slice(currentEnd, next.start);
      const close = next.start - currentEnd <= 3;
      const functionWordJoin = /^[\s]*(?:the|a|of|on|and)[\s]*$/iu.test(between);
      if (!close && !functionWordJoin) continue;

      const left = text.slice(currentStart, currentEnd);
      const right = text.slice(next.start, next.end);
      const differentOwners =
        (/\b(?:i|we|my|our|client)\b/iu.test(left) && /\b(?:you|builder)\b/iu.test(right)) ||
        (/\b(?:you|builder)\b/iu.test(left) && /\b(?:i|we|my|our|client)\b/iu.test(right));
      if (differentOwners) continue;

      const updated: Finding = {
        ...current,
        end: next.end,
        quote: text.slice(currentStart, next.end),
      };
      merged[index] = updated;
      current = updated;
      currentEnd = next.end;
      merged.splice(nextIndex, 1);
      nextIndex -= 1;
    }
  }
  return merged;
}
