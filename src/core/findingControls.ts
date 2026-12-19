import type { Analysis, Category, DecisionId, Finding } from './types.js';
import type { Status } from './types.js';

export function dismissFinding(analysis: Analysis, findingId: string): Analysis {
  const findings = analysis.findings.map((finding) =>
    finding.id === findingId
      ? { ...finding, state: 'dismissed' as const }
      : finding,
  );
  return { ...analysis, findings };
}

export function restoreFinding(analysis: Analysis, findingId: string): Analysis {
  const findings = analysis.findings.map((finding) =>
    finding.id === findingId
      ? { ...finding, state: 'active' as const }
      : finding,
  );
  return { ...analysis, findings };
}

export function editFinding(
  analysis: Analysis,
  findingId: string,
  changes: { label?: string; question?: string },
): Analysis {
  const label = changes.label?.trim();
  const question = changes.question?.trim();
  if (label !== undefined && (!label || label.length > 120)) return analysis;
  if (question !== undefined && question.length > 140) return analysis;
  const findings = analysis.findings.map((finding) => {
    if (finding.id !== findingId) return finding;
    return {
      ...finding,
      label: label && label.length <= 120 ? label : finding.label,
      question: finding.status === 'confirmed'
        ? null
        : question && question.length <= 140
          ? question
          : finding.question,
    };
  });
  return { ...analysis, findings };
}

export function dismissedFindings(analysis: Analysis): Finding[] {
  return analysis.findings.filter((finding) => finding.state === 'dismissed');
}

export function addUserFinding(
  analysis: Analysis,
  status: Extract<Status, 'confirmed' | 'unclear'>,
  label: string,
  quote: string,
  start: number,
  end: number,
  question: string | null,
  category: Category = 'other',
  decision: DecisionId = 'other',
): Analysis {
  const cleanLabel = label.trim();
  if (!cleanLabel || cleanLabel.length > 120) return analysis;
  if (!quote || analysis.text.slice(start, end) !== quote) return analysis;
  const id = `user-${status}-${start}-${end}`;
  if (analysis.findings.some((finding) => finding.id === id)) return analysis;
  const finding: Finding = {
    id,
    status,
    category,
    decision,
    label: cleanLabel,
    quote,
    start,
    end,
    reason: 'Added by you from exact text in the original request.',
    question: status === 'confirmed' ? null : question?.trim() || 'What does this detail mean?',
    source: 'user',
    docId: 'request',
    state: 'active',
  };
  return { ...analysis, findings: [...analysis.findings, finding] };
}
