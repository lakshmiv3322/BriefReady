import { locateQuote } from './quotes.js';
import type { ScopeRisk } from './types.js';

interface ScopeRiskEntry {
  pattern: RegExp;
  reason: string;
  question: (quote: string) => string;
}

const entries: ScopeRiskEntry[] = [
  {
    pattern: /\bunlimited revisions?\b/giu,
    reason: 'Open-ended revisions can change the scope after a price has been agreed.',
    question: (quote) => `You said "${quote}". How many revision rounds are included, and what counts as a revision?`,
  },
  {
    pattern: /\b(?:just|only)\s+(?:a\s+)?(?:small|quick|minor|simple)\s+(?:change|update|tweak|task)\b/giu,
    reason: 'A phrase like this can hide extra work or a change to the agreed scope.',
    question: (quote) => `You said "${quote}". What exact change is included, and is it in the current quote?`,
  },
  {
    pattern: /\bshould be easy\b/giu,
    reason: 'This may underestimate implementation time or skip an acceptance detail.',
    question: (quote) => `You said "${quote}". Which result would make this acceptably complete?`,
  },
  {
    pattern: /\blike\s+(?:the\s+)?other\s+one\b/giu,
    reason: 'A reference to an unstated example leaves design and feature choices open.',
    question: (quote) => `You mentioned "${quote}". Which specific example should we use, and what parts should match it?`,
  },
  {
    pattern: /\b(?:can(?:not|'t| not)|could(?:n['’]?t)?|won['’]?t)\s+you\s+just\b/giu,
    reason: 'Adding work with "just" language may expand scope without a price or deadline change.',
    question: (quote) => `You said "${quote}". Is this additional work, and should it change the price or deadline?`,
  },
  {
    pattern: /\bfor\s+exposure\b/giu,
    reason: 'Exposure instead of payment may create an unclear commercial arrangement.',
    question: (quote) => `You said "${quote}". What commercial payment or credit terms are being offered?`,
  },
  {
    pattern: /\b(?:pay|payment|payment terms)\s+(?:after|on)\s+(?:launch|completion)\b/giu,
    reason: 'Payment timing is linked to an uncertain milestone and may need written terms.',
    question: (quote) => `You said "${quote}". What exact milestone triggers payment, and what are the payment terms?`,
  },
  {
    pattern: /\b(?:we['’]?ll|we will)\s+(?:add|include)\s+(?:more|it|features?)\s+later\b/giu,
    reason: 'Future additions can broaden the project without a clear plan or agreement.',
    question: (quote) => `You said "${quote}". Which items are included now, and which are explicitly deferred?`,
  },
  {
    pattern: /\band\s+(?:everything|all)\s+(?:else|features?)\b/giu,
    reason: 'An open-ended "everything else" phrase has no clear boundaries.',
    question: (quote) => `You said "${quote}". Please list the exact included work and exclusions.`,
  },
];

export function findScopeRisks(text: string): ScopeRisk[] {
  const hits: ScopeRisk[] = [];
  for (const [entryIndex, entry] of entries.entries()) {
    entry.pattern.lastIndex = 0;
    for (const match of text.matchAll(entry.pattern)) {
      const quote = match[0];
      if (!quote) continue;
      const located = locateQuote(text, quote);
      if (!located) continue;
      hits.push({
        id: `scope-risk-${entryIndex}-${located.start}`,
        quote,
        start: located.start,
        end: located.end,
        reason: entry.reason,
        question: entry.question(quote),
      });
    }
  }
  return hits.sort((a, b) => a.start - b.start || a.quote.localeCompare(b.quote));
}
