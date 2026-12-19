import { locateQuote, validateFinding } from './quotes.js';
import type { Category, DecisionId, Finding, Status } from './types.js';

export type VagueKind =
  | 'style'
  | 'time'
  | 'quantity'
  | 'quality'
  | 'budget'
  | 'reference'
  | 'placeholder';

export interface VagueEntry {
  pattern: RegExp;
  kind: VagueKind;
  decision: DecisionId;
  reasonTemplate: string;
  questionTemplate: (quote: string) => string;
}

const escaped = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const flexiblePhrase = (phrase: string): RegExp => {
  const pattern = phrase
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map(escaped)
    .join('[\\s-]+');
  return new RegExp(`(?<![\\p{L}\\p{N}_])${pattern}(?![\\p{L}\\p{N}_])`, 'giu');
};

const styleTerms = [
  'modern',
  'clean',
  'simple',
  'minimal',
  'minimalist',
  'sleek',
  'professional',
  'nice',
  'beautiful',
  'attractive',
  'eye-catching',
  'catchy',
  'fresh',
  'stylish',
  'elegant',
  'premium',
  'high quality',
  'high-quality',
  'user friendly',
  'user-friendly',
  'intuitive',
  'easy to use',
  'engaging',
  'creative',
  'unique',
  'cool',
  'trendy',
  'polished',
  'good looking',
  'look good',
];

const timeTerms = [
  'as soon as possible',
  'urgently',
  'urgent',
  'quickly',
  'quick',
  'fast',
  'soon',
  'immediately',
  'right away',
  'last minute',
  'next week',
  'next month',
  'this week',
  'end of the month',
  'tomorrow',
  'tonight',
];

const quantityTerms = [
  'some',
  'a few',
  'several',
  'many',
  'a couple',
  'a lot of',
  'multiple',
  'enough',
  'and so on',
  'and more',
  'etc',
  'whatever',
  'everything',
  'all features',
  'full-featured',
];

const qualityTerms = [
  'robust',
  'scalable',
  'secure',
  'best',
  'top',
  'advanced',
  'standard',
  'usual',
  'typical',
  'basic',
  'proper',
  'complete',
];

const budgetTerms = [
  'low budget',
  'small budget',
  'tight budget',
  'reasonable',
  'affordable',
  'cheap',
  'competitive',
  'negotiable',
  'not too expensive',
  'decent',
  'flexible',
];

const placeholderTerms = [
  'to be decided',
  'you decide',
  'up to you',
  'whatever you think',
  'as needed',
  'if possible',
  'maybe',
  'probably',
  'might',
  'TBD',
];

const entries: VagueEntry[] = [
  {
    pattern: flexiblePhrase('simple and clean'),
    kind: 'style',
    decision: 'design_direction',
    reasonTemplate: 'The visual style is open to interpretation.',
    questionTemplate: (quote) => `You said "${quote}". What visual style should we use?`,
  },
  ...styleTerms.map((term) => ({
    pattern: flexiblePhrase(term),
    kind: 'style' as const,
    decision: 'design_direction' as const,
    reasonTemplate: 'The visual style is open to interpretation.',
    questionTemplate: (quote: string) => `You said "${quote}". What visual style should we use?`,
  })),
  ...timeTerms.map((term) => ({
    pattern: flexiblePhrase(term),
    kind: 'time' as const,
    decision: 'deadline' as const,
    reasonTemplate: 'The deadline is relative or unsettled.',
    questionTemplate: (quote: string) => `You said "${quote}". What exact date does it need to be ready?`,
  })),
  {
    pattern: /(?<![\p{L}\p{N}_])(?:asap|a\s*\.\s*s\s*\.\s*a\s*\.\s*p\.?)(?![\p{L}\p{N}_])/giu,
    kind: 'time',
    decision: 'deadline',
    reasonTemplate: 'The deadline is relative or unsettled.',
    questionTemplate: (quote) => `You said "${quote}". What exact date does it need to be live?`,
  },
  {
    pattern: /\bby\s+(?:mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/giu,
    kind: 'time',
    decision: 'deadline',
    reasonTemplate: 'The weekday deadline is not a specific date.',
    questionTemplate: (quote) => `You said "${quote}". Which exact date do you mean?`,
  },
  {
    pattern: /\bbefore\s+(?:festival\s+season|the\s+season|[a-z]+(?:\s+[a-z]+){0,2}\s+season)\b/giu,
    kind: 'time',
    decision: 'deadline',
    reasonTemplate: 'The season deadline does not identify an exact date.',
    questionTemplate: (quote) => `You said "${quote}". What exact date should the work be ready?`,
  },
  {
    pattern: /\bbefore\s+(?!(?:kickoff\b|we\s+start\b|launch\b|starting\b|you\s+begin\b))(?!\d)(?:Diwali|festival\s+season|the\s+wedding|the\s+season|[a-z]+(?:\s+[a-z]+){0,2})\b/giu,
    kind: 'time',
    decision: 'deadline',
    reasonTemplate: 'The event or milestone does not identify an exact date.',
    questionTemplate: (quote) => `You said "${quote}". What exact date should the work be ready?`,
  },
  {
    pattern: /\b(?:0?[1-9]|1[0-2])[/.-](?:0?[1-9]|1[0-2])[/.-]\d{4}\b/giu,
    kind: 'time',
    decision: 'deadline',
    reasonTemplate: 'The numeric date could use more than one date format.',
    questionTemplate: (quote) => `You said "${quote}". Which calendar date and format do you mean?`,
  },
  ...['later', 'eventually', 'when ready', 'at some point', 'sometime'].map((term) => ({
    pattern: flexiblePhrase(term),
    kind: 'time' as const,
    decision: 'brand_assets' as const,
    reasonTemplate: 'The timing for providing assets or content is unsettled.',
    questionTemplate: (quote: string) => `You said "${quote}". When exactly will these assets be available?`,
  })),
  ...quantityTerms.map((term) => ({
    pattern: flexiblePhrase(term),
    kind: 'quantity' as const,
    decision: term === 'some' || term === 'a few' || term === 'several' || term === 'many' ||
      term === 'a couple' || term === 'a lot of' || term === 'multiple' || term === 'enough'
      ? ('scope_pages' as const)
      : ('core_features' as const),
    reasonTemplate: 'The number or amount is unspecified.',
    questionTemplate: (quote: string) => `You said "${quote}". What exact number or specific item do you mean?`,
  })),
  ...budgetTerms.map((term) => ({
    pattern: flexiblePhrase(term),
    kind: 'budget' as const,
    decision: 'budget' as const,
    reasonTemplate: 'The budget is described without an exact amount or range.',
    questionTemplate: (quote: string) => `You said "${quote}". What budget range should we work within?`,
  })),
  ...qualityTerms.map((term) => ({
    pattern: flexiblePhrase(term),
    kind: 'quality' as const,
    decision: 'definition_of_done' as const,
    reasonTemplate: 'The quality level is subjective and not measurable.',
    questionTemplate: (quote: string) => `You said "${quote}". What measurable standard should we meet?`,
  })),
  ...placeholderTerms.map((term) => ({
    pattern: flexiblePhrase(term),
    kind: 'placeholder' as const,
    decision: 'other' as const,
    reasonTemplate: 'The decision is left unresolved.',
    questionTemplate: (quote: string) => `You said "${quote}". Which option should we confirm?`,
  })),
  {
    pattern: /\b(?:like|similar\s+to|same\s+as|inspired\s+by|something\s+like)\s+[^\n,.!?]{2,40}?(?=\s+for\s+|[,.!?]|$)/giu,
    kind: 'reference',
    decision: 'design_direction',
    reasonTemplate: 'The reference needs a clear interpretation.',
    questionTemplate: (quote) => `You mentioned "${quote}". What specific aspects should we follow?`,
  },
];

interface Match {
  start: number;
  end: number;
  entry: VagueEntry;
  quote: string;
}

function findMatches(text: string): Match[] {
  const matches: Match[] = [];
  const perEntryCounts = new Map<VagueEntry, number>();

  for (const entry of entries) {
    if (matches.length >= 50) break;
    entry.pattern.lastIndex = 0;
    let match = entry.pattern.exec(text);
    while (match !== null) {
      const quote = match[0];
      if (quote.length >= 2) {
        const count = perEntryCounts.get(entry) ?? 0;
        if (count < 3) {
          matches.push({ start: match.index, end: match.index + quote.length, entry, quote });
          perEntryCounts.set(entry, count + 1);
        }
      }
      if (matches.length >= 50) break;
      if (match[0].length === 0) {
        entry.pattern.lastIndex += 1;
      }
      match = entry.pattern.exec(text);
    }
  }

  matches.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));

  const kept: Match[] = [];
  for (const match of matches) {
    const overlapping = kept.filter((other) => match.start < other.end && match.end > other.start);
    if (overlapping.length === 0) {
      kept.push(match);
      continue;
    }
    const firstOverlap = overlapping[0];
    if (!firstOverlap) continue;
    const longestOverlap = overlapping.reduce((current, other) => {
      if (!current) return other;
      return other.end - other.start > current.end - current.start ? other : current;
    }, firstOverlap);
    if (match.end - match.start > longestOverlap.end - longestOverlap.start) {
      const replacementIndex = kept.indexOf(longestOverlap);
      kept[replacementIndex] = match;
    }
  }

  return mergeAdjacentMatches(text, kept);
}

function mergeAdjacentMatches(text: string, matches: Match[]): Match[] {
  const merged: Match[] = [];

  for (const match of [...matches].sort((a, b) => a.start - b.start)) {
    const previous = merged[merged.length - 1];
    if (!previous) {
      merged.push(match);
      continue;
    }

    const between = text.slice(previous.end, match.start);
    const sameDecision = previous.entry.decision === match.entry.decision;
    const sensibleJoin = /^[\s]*(?:and|or|,)[\s]*$/i.test(between);
    if (
      sameDecision &&
      sensibleJoin &&
      match.start - previous.end < 12 &&
      previous.entry.kind === 'style' &&
      match.entry.kind === 'style'
    ) {
      previous.end = match.end;
      previous.quote = text.slice(previous.start, previous.end);
    } else {
      merged.push(match);
    }
  }

  return merged;
}

export function findVagueTerms(text: string): Finding[] {
  const findings: Finding[] = [];

  for (const match of findMatches(text)) {
    const located = locateQuote(text, match.quote);
    if (!located) continue;

    const category: Category = match.entry.kind === 'style'
      ? 'style'
      : match.entry.kind === 'budget'
        ? 'budget'
        : match.entry.kind === 'time'
          ? 'date'
          : 'other';

    let decision = match.entry.decision;
    if (match.entry.kind === 'time' && /^(?:later|eventually|when ready|at some point|sometime)$/iu.test(match.quote)) {
      const contextStart = Math.max(0, match.start - 100);
      const contextEnd = Math.min(text.length, match.end + 30);
      const context = text.slice(contextStart, contextEnd);
      decision = /\b(?:text|copy|content|writing)\b/iu.test(context) ? 'content_owner' : 'brand_assets';
    }

    const finding: Finding = {
      id: `rule-unclear-${match.entry.kind}-${located.start}`,
      status: 'unclear' as Status,
      category,
      decision,
      label: match.quote.slice(0, 120),
      quote: text.slice(located.start, located.end),
      start: located.start,
      end: located.end,
      reason: match.entry.reasonTemplate,
      question: match.entry.questionTemplate(match.quote),
      source: 'rule',
      docId: 'request',
      state: 'active',
    };

    if (validateFinding(text, finding) === null) {
      findings.push(finding);
    }
  }

  return findings.sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
}
