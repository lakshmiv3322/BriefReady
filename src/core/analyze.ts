import { evaluateDecisions } from './decisions.js';
import { extractConfirmed } from './extract.js';
import { buildQuestions } from './questions.js';
import { locateQuote, validateFinding } from './quotes.js';
import { sanitizeInput, validateInput } from './text.js';
import type { Analysis, Finding } from './types.js';
import { findVagueTerms } from './vague.js';

export class InputError extends Error {
  readonly reason: 'EMPTY' | 'TOO_SHORT' | 'TOO_LONG';

  constructor(reason: 'EMPTY' | 'TOO_SHORT' | 'TOO_LONG') {
    super(reason);
    this.name = 'InputError';
    this.reason = reason;
  }
}

function ensureUniqueAndValid(text: string, findings: Finding[]): Finding[] {
  const seen = new Set<string>();
  const valid: Finding[] = [];
  for (const finding of findings) {
    if (seen.has(finding.id)) continue;
    let candidate = finding;
    if (finding.status !== 'missing' && finding.quote) {
      const located = locateQuote(text, finding.quote);
      if (located) {
        candidate = { ...finding, start: located.start, end: located.end };
      }
    }
    if (validateFinding(text, candidate) !== null) continue;
    seen.add(candidate.id);
    valid.push(candidate);
  }
  return valid;
}

export function analyzeRules(rawText: string): Analysis {
  const text = sanitizeInput(rawText);
  const input = validateInput(text);
  if (input.ok === false) throw new InputError(input.reason);

  let vague: Finding[] = [];
  let extracted: ReturnType<typeof extractConfirmed>;
  let missing: Finding[] = [];
  let questions: Analysis['questions'] = [];

  try {
    vague = findVagueTerms(text);
  } catch {
    vague = [];
  }
  try {
    extracted = extractConfirmed(text);
  } catch {
    extracted = { projectType: null, findings: [] };
  }
  try {
    missing = evaluateDecisions(text, extracted.projectType, extracted.findings, vague);
  } catch {
    missing = [];
  }

  const combined = ensureUniqueAndValid(text, [...extracted.findings, ...vague, ...missing]);
  try {
    questions = buildQuestions(combined);
  } catch {
    questions = [];
  }

  const quoted = combined
    .filter((finding): finding is Finding & { start: number; end: number } =>
      finding.start !== null && finding.end !== null,
    )
    .sort((a, b) => a.start - b.start);
  const missingSorted = combined
    .filter((finding) => finding.status === 'missing')
    .sort((a, b) => {
      const aWeight = ['deadline', 'scope_pages', 'core_features', 'definition_of_done'].includes(a.decision ?? '')
        ? 10
        : 1;
      const bWeight = ['deadline', 'scope_pages', 'core_features', 'definition_of_done'].includes(b.decision ?? '')
        ? 10
        : 1;
      return bWeight - aWeight;
    });
  const sorted = [...quoted, ...missingSorted];
  const isProjectRequest =
    extracted.projectType !== null ||
    combined.some((finding) =>
      finding.status === 'confirmed' &&
      (finding.category === 'deliverable' || finding.category === 'feature'),
    );

  return {
    text,
    projectType: extracted.projectType,
    findings: sorted,
    questions,
    mode: 'rules',
    isProjectRequest,
  };
}
