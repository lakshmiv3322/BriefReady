import type { DecisionId, Evidence, PlaybookId } from '../types.js';

export interface PlaybookSignal {
  phrase: RegExp;
  weight: number;
  label: string;
}

export interface PlaybookDecision {
  id: DecisionId;
  label: string;
  weight: number;
  questionTemplate: string;
  checklistLabel: string;
  detector: RegExp;
}

export interface PlaybookDefinition {
  id: PlaybookId;
  label: string;
  description: string;
  signals: PlaybookSignal[];
  decisions: PlaybookDecision[];
}

export interface PlaybookDetection {
  id: PlaybookId;
  origin: 'auto' | 'manual';
  confidence: 'high' | 'medium' | 'low' | 'none';
  triggers: Evidence[];
}

export function evidenceFromText(
  findingId: string,
  docText: string,
  quote: string,
  startHint = 0,
): Evidence | null {
  const fromHint = docText.indexOf(quote, startHint);
  const start = fromHint >= 0 ? fromHint : docText.indexOf(quote);
  if (start < 0) return null;
  return { docId: 'request', quote, start, end: start + quote.length, findingId };
}
