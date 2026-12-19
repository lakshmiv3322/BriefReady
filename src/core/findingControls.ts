import type { Analysis, Finding } from './types.js';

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
  const findings = analysis.findings.map((finding) => {
    if (finding.id !== findingId) return finding;
    const label = changes.label?.trim();
    const question = changes.question?.trim();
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
