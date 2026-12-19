import { evaluateDecisions } from './decisions.js';
import { extractConfirmed } from './extract.js';
import { buildQuestions } from './questions.js';
import { locateQuote, validateFinding } from './quotes.js';
import { sanitizeInput, validateInput } from './text.js';
import type { Analysis, Finding } from './types.js';
import { mergeAdjacentEvidence } from './mergeEvidence.js';
import { findVagueTerms } from './vague.js';
import { findScopeRisks } from './scopeRisks.js';
import type { Question } from './types.js';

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

export function runStage<T>(fallback: T, stage: () => T): T {
  try {
    return stage();
  } catch {
    return fallback;
  }
}

export function analyzeRules(rawText: string): Analysis {
  const text = sanitizeInput(rawText);
  const input = validateInput(text);
  if (input.ok === false) throw new InputError(input.reason);

  const vague: Finding[] = runStage([], () => findVagueTerms(text));
  const extracted: ReturnType<typeof extractConfirmed> = runStage(
    { projectType: null, findings: [] },
    () => extractConfirmed(text),
  );
  const missing: Finding[] = runStage([], () =>
    evaluateDecisions(text, extracted.projectType, extracted.findings, vague),
  );

  const mergedEvidence = mergeAdjacentEvidence(text, [...extracted.findings, ...vague, ...missing]);
  const combined = ensureUniqueAndValid(text, mergedEvidence);
  const questions: Analysis['questions'] = runStage([], () => buildQuestions(combined));
  const scopeRisks = runStage([], () => findScopeRisks(text));
  const scopeQuestions: Question[] = scopeRisks.map((risk) => ({
    id: `question-${risk.id}`,
    text: risk.question,
    priority: 'important',
    score: 8,
    decision: null,
    findingIds: [],
  }));
  const mergedQuestions = [...questions, ...scopeQuestions]
    .filter((question, index, all) => all.findIndex((candidate) => candidate.text === question.text) === index)
    .sort((a, b) => b.score - a.score || a.text.localeCompare(b.text));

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
    ) ||
    combined.some((finding) => finding.status === 'unclear' && finding.category === 'project');

  return {
    text,
    projectType: extracted.projectType,
    findings: sorted,
    questions: mergedQuestions,
    scopeRisks,
    mode: 'rules',
    isProjectRequest,
    docs: [{ id: 'request', kind: 'request', label: 'Request', text }],
    playbook: { id: 'general', origin: 'auto', triggers: [], confidence: 'none' },
  };
}
