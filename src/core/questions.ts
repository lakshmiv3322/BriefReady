import type { Finding, Question } from './types.js';
import { DECISION_CATALOG } from './decisions.js';

export function buildQuestions(findings: Finding[]): Question[] {
  const unsettled = findings.filter((finding) =>
    finding.state === 'active' &&
    (finding.status === 'unclear' || finding.status === 'missing'),
  );
  const grouped = new Map<string, Finding[]>();

  for (const finding of unsettled) {
    const key = finding.decision ?? `finding-${finding.id}`;
    const existing = grouped.get(key) ?? [];
    existing.push(finding);
    grouped.set(key, existing);
  }

  const questions: Question[] = [];
  for (const [decision, related] of grouped) {
    const first = related[0];
    if (!first) continue;
    const unclear = related.find((finding) => finding.status === 'unclear');
    const weight = DECISION_CATALOG.find((item) => item.id === first.decision)?.weight ?? 4;
    const quoteVague =
      unclear?.decision === 'deadline' ||
      unclear?.decision === 'scope_pages' ||
      unclear?.decision === 'budget';
    const hasUnclear = unclear !== undefined;
    let score = weight;
    if (quoteVague) score += 3;
    if (hasUnclear) score += 2;
    if (first.decision === 'scope_pages') score += 1;

    const text = first.question?.trim();
    if (!text) continue;
    questions.push({
      id: `question-${decision}`,
      text: text.slice(0, 140),
      priority: score >= 11 ? 'ask-first' : score >= 7 ? 'important' : 'nice-to-know',
      score,
      decision: first.decision,
      findingIds: related.map((finding) => finding.id),
    });
  }

  // Alphabetical wording makes equal-score questions deterministic.
  return questions.sort((a, b) => b.score - a.score || a.text.localeCompare(b.text));
}
