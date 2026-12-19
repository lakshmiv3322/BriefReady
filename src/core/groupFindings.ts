import type { Finding } from './types.js';

export interface FindingGroup {
  key: string;
  title: string;
  findings: Finding[];
}

export function groupFindings(findings: Finding[]): FindingGroup[] {
  const confirmed = findings.filter((finding) => finding.status === 'confirmed' && finding.state === 'active');
  const groups = new Map<string, FindingGroup>();
  for (const finding of confirmed) {
    const key = finding.decision ?? finding.category;
    const title = finding.category === 'project'
      ? 'Project'
      : finding.category === 'feature'
        ? 'Features'
        : finding.category === 'scope'
          ? 'Pages and scope'
          : finding.category === 'date'
            ? 'Timeline'
            : finding.category === 'budget'
              ? 'Budget'
              : finding.category === 'responsibility'
                ? 'Responsibilities'
                : finding.category === 'constraint'
                  ? 'Constraints'
                  : finding.category === 'audience'
                    ? 'Audience'
                    : finding.category === 'style'
                      ? 'Visual style'
                      : 'Other details';
    const existing = groups.get(key);
    if (existing) existing.findings.push(finding);
    else groups.set(key, { key, title, findings: [finding] });
  }
  return [...groups.values()];
}
