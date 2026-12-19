import { locateQuote, overlapRatio, validateFinding } from './quotes.js';
import { buildQuestions } from './questions.js';
import type { Analysis, Finding, ModelFinding } from './types.js';

function stripMarkup(value: string): string {
  const clean = Array.from(value)
    .filter((char) => {
      const code = char.codePointAt(0) ?? 0;
      return code >= 0x20 && !(code >= 0x7f && code <= 0x9f);
    })
    .join('');
  return clean
    .replace(/<[^>]*>/g, '')
    .replace(/```/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cap(value: string, length: number): string {
  return stripMarkup(value).slice(0, length);
}

function overlapsAtLeast50(a: Finding, start: number, end: number): boolean {
  if (a.start === null || a.end === null) return false;
  return overlapRatio({ start: a.start, end: a.end }, { start, end }) >= 0.5;
}

export function mergeModelFindings(
  analysis: Analysis,
  candidates: ModelFinding[],
): { analysis: Analysis; added: number; rejected: number; ungroundedBlocked: number } {
  let added = 0;
  let rejected = 0;
  let ungroundedBlocked = 0;
  let missingCount = 0;
  const findings = [...analysis.findings];

  for (const candidate of candidates) {
    const label = cap(candidate.label, 60);
    const reason = cap(candidate.reason, 160);
    const question = candidate.question ? cap(candidate.question, 140) : null;
    if (!label || !reason) {
      rejected += 1;
      continue;
    }

    if (candidate.status === 'missing') {
      if (candidate.quote !== null || candidate.decision === null) {
        rejected += 1;
        continue;
      }
      if (candidate.decision !== 'other' && findings.some((finding) => finding.decision === candidate.decision)) {
        rejected += 1;
        continue;
      }
      if (missingCount >= 3) {
        rejected += 1;
        continue;
      }
      missingCount += 1;
      const finding: Finding = {
        id: `model-missing-${missingCount}-${candidate.decision ?? 'other'}`,
        status: 'missing',
        category: candidate.category,
        decision: candidate.decision,
        label,
        quote: null,
        start: null,
        end: null,
        reason,
        question: question && question.length > 0 ? question : `What detail should we confirm about ${label.toLowerCase()}?`,
        source: 'model',
        docId: 'request',
        state: 'active',
      };
      if (validateFinding(analysis.text, finding) === null) {
        findings.push(finding);
        added += 1;
      } else {
        rejected += 1;
      }
      continue;
    }

    if (!candidate.quote) {
      rejected += 1;
      ungroundedBlocked += 1;
      continue;
    }
    const located = locateQuote(analysis.text, candidate.quote);
    if (!located) {
      rejected += 1;
      ungroundedBlocked += 1;
      continue;
    }

    if (candidate.status === 'confirmed') {
      const stopwords = new Set(['the', 'and', 'for', 'with', 'our', 'your', 'a', 'an', 'of', 'to', 'is', 'we']);
      const words = label.toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((word) => word && !stopwords.has(word));
      const quoteWords = candidate.quote.toLowerCase();
      const grounded = words.length === 0 || words.filter((word) => quoteWords.includes(word)).length / words.length >= 0.6;
      if (!grounded) {
        rejected += 1;
        ungroundedBlocked += 1;
        continue;
      }
      if (/\b(?:modern|simple|clean|minimal|professional|asap|soon|quickly|flexible)\b/iu.test(candidate.quote)) {
        rejected += 1;
        continue;
      }
    }

    const overlap = findings.find((finding) => overlapsAtLeast50(finding, located.start, located.end));
    if (overlap) {
      if (overlap.status === 'confirmed' && candidate.status === 'unclear') {
        const unclear: Finding = {
          ...overlap,
          status: 'unclear',
          reason,
          question: question ?? overlap.question,
          source: 'model',
          docId: 'request',
          state: 'active',
        };
        if (unclear.question && validateFinding(analysis.text, unclear) === null) {
          const index = findings.indexOf(overlap);
          findings[index] = unclear;
          added += 1;
          continue;
        }
      }
      rejected += 1;
      continue;
    }

    const finding: Finding = {
      id: `model-${candidate.status}-${located.start}`,
      status: candidate.status,
      category: candidate.category,
      decision: candidate.decision,
      label,
      quote: analysis.text.slice(located.start, located.end),
      start: located.start,
      end: located.end,
      reason,
      question: candidate.status === 'confirmed' ? null : question ?? 'Which option would you like to confirm?',
      source: 'model',
      docId: 'request',
      state: 'active',
    };
    if (validateFinding(analysis.text, finding) === null) {
      findings.push(finding);
      added += 1;
    } else {
      rejected += 1;
    }
  }

  findings.sort((a, b) => {
    if (a.start !== null && b.start !== null) return a.start - b.start;
    if (a.start !== null) return -1;
    if (b.start !== null) return 1;
    return a.id.localeCompare(b.id);
  });
  const questions = buildQuestions(findings);
  const scopeQuestions = analysis.scopeRisks.map((risk) => ({
    id: `question-${risk.id}`,
    text: risk.question,
    priority: 'important' as const,
    score: 8,
    decision: null,
    findingIds: [],
  }));
  const mergedQuestions = [...questions, ...scopeQuestions]
    .filter((question, index, all) => all.findIndex((candidate) => candidate.text === question.text) === index)
    .sort((a, b) => b.score - a.score || a.text.localeCompare(b.text));
  return {
    added,
    rejected,
    ungroundedBlocked,
    analysis: { ...analysis, findings, questions: mergedQuestions, mode: 'rules+ai' },
  };
}
