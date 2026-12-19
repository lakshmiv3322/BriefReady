import { MAX_INPUT_CHARS, MIN_INPUT_CHARS } from './constants.js';

export interface TextSpan {
  text: string;
  start: number;
  end: number;
}

export type InputValidation =
  | { ok: true }
  | { ok: false; reason: 'EMPTY' | 'TOO_SHORT' | 'TOO_LONG' };

export function sanitizeInput(raw: string): string {
  let text = raw
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ');

  text = Array.from(text)
    .filter((char) => {
      const code = char.codePointAt(0) ?? 0;
      if (char === '\n' || char === '\t') return true;
      if (code >= 0 && code <= 0x1f) return false;
      if (code >= 0x7f && code <= 0x9f) return false;
      if (code >= 0x200b && code <= 0x200f) return false;
      if (code >= 0x202a && code <= 0x202e) return false;
      if (code === 0x2060) return false;
      return true;
    })
    .join('')
    .replace(/\s*\n\s*\n\s*\n(?:\s*\n)*/g, '\n\n');

  text = text.trim();
  return text.replace(/\n{3,}/g, '\n\n');
}

export function validateInput(text: string): InputValidation {
  if (text.length === 0) {
    return { ok: false, reason: 'EMPTY' };
  }
  if (text.length < MIN_INPUT_CHARS) {
    return { ok: false, reason: 'TOO_SHORT' };
  }
  if (text.length > MAX_INPUT_CHARS) {
    return { ok: false, reason: 'TOO_LONG' };
  }
  return { ok: true };
}

function isProtectedAbbreviation(text: string, index: number): boolean {
  const before = text.slice(0, index);
  const local = text.slice(Math.max(0, index - 3), Math.min(text.length, index + 4)).toLowerCase();
  if (/\be\.g\.?/i.test(local) || /\bi\.e\.?/i.test(local)) {
    return true;
  }
  const abbreviations = [/e\.g$/i, /i\.e$/i, /etc$/i, /\bmr$/i, /\bmrs$/i, /\bdr$/i, /\bprof$/i, /\bst$/i];
  if (abbreviations.some((value) => value.test(before))) {
    return true;
  }
  if (/[A-Za-z]\.[A-Za-z]\./.test(text.slice(Math.max(0, index - 5), index + 1))) {
    return true;
  }
  return false;
}

function isDecimalOrCurrency(text: string, index: number): boolean {
  const before = text.slice(Math.max(0, index - 12), index);
  const after = text.slice(index + 1, index + 12);
  if (/\d$/.test(before) && /^\d/.test(after)) {
    return true;
  }
  if (/(?:rs|inr)$/i.test(before) && /^\s*[\d,]/.test(after)) {
    return true;
  }
  return false;
}

export function splitSentences(text: string): TextSpan[] {
  const spans: TextSpan[] = [];
  let start = 0;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const isLineBulletStart = index === 0 || text[index - 1] === '\n' ||
      (text[index - 1] === ' ' && index >= 2 && text[index - 2] === '\n');
    const isBullet = char === '•' || char === '-' && index + 1 < text.length &&
      text[index + 1] === ' ' && isLineBulletStart;
    const isSeparator =
      char === '\n' ||
      char === '.' ||
      char === '!' ||
      char === '?';

    if (isBullet) {
      if (index > start) {
        const rawSlice = text.slice(start, index);
        const raw = rawSlice.trim();
        if (raw) {
          const leading = rawSlice.search(/\S/);
          const first = leading >= 0 ? start + leading : start;
          let trimmedEnd = index;
          while (trimmedEnd > first && /\s/u.test(text[trimmedEnd - 1] ?? '')) trimmedEnd -= 1;
          spans.push({ text: text.slice(first, trimmedEnd), start: first, end: trimmedEnd });
        }
      }
      start = index + 1;
      continue;
    }

    if (!isSeparator) {
      continue;
    }
    if (char === '.' && (isProtectedAbbreviation(text, index) || isDecimalOrCurrency(text, index))) {
      continue;
    }

    const end = char === '.' || char === '!' || char === '?' ? index + 1 : index;
    if (end > start) {
      const slice = text.slice(start, end);
      const trimmed = slice.trim();
      if (trimmed) {
        const leading = slice.search(/\S/);
        let trimmedEnd = end;
        while (trimmedEnd > start && /\s/u.test(text[trimmedEnd - 1] ?? '') && text[trimmedEnd - 1] !== char) trimmedEnd -= 1;
        spans.push({
          text: trimmed,
          start: start + leading,
          end: trimmedEnd,
        });
      }
    }
    start = end < text.length ? end + (text[end] === ' ' ? 1 : 0) : end;
  }

  if (start < text.length) {
    const slice = text.slice(start);
    const trimmed = slice.trim();
    if (trimmed) {
      const leading = slice.search(/\S/);
      let trimmedEnd = text.length;
      while (trimmedEnd > start && /\s/u.test(text[trimmedEnd - 1] ?? '')) trimmedEnd -= 1;
      spans.push({ text: text.slice(start + leading, trimmedEnd), start: start + leading, end: trimmedEnd });
    }
  }

  return spans;
}
