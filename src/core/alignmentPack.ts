import { DECISION_LABELS, PRIORITY_LABELS } from './constants.js';
import { generateBrief, generateChecklist } from './brief.js';
import { copy as uiCopy } from './copy.js';
import type { Analysis, DecisionId, Evidence, Question, Status } from './types.js';

export interface PackLine {
  id: string;
  text: string;
  evidence: Evidence[];
}

export interface OpenDecision extends PackLine {
  status: Extract<Status, 'unclear' | 'missing'>;
}

export interface PackQuestion extends PackLine {
  priority: Question['priority'];
}

export interface PackChecklistItem extends PackLine {
  checked: boolean;
}

export interface EditablePack {
  title: string;
  summary: string;
  scope: Array<{ title: string; items: PackLine[] }>;
  openDecisions: OpenDecision[];
  questions: PackQuestion[];
  checklist: PackChecklistItem[];
}

function evidenceForFinding(finding: Analysis['findings'][number]): Evidence[] {
  return finding.quote && finding.start !== null && finding.end !== null
    ? [{ docId: finding.docId, quote: finding.quote, start: finding.start, end: finding.end, findingId: finding.id }]
    : [];
}

function getDecisionLabel(decision: DecisionId | null, fallback: string): string {
  return decision ? DECISION_LABELS[decision] : fallback;
}

export function getOpenStatusLabel(status: OpenDecision['status']): string {
  return status === 'unclear'
    ? uiCopy.alignmentPack.statusUnclear
    : uiCopy.alignmentPack.statusMissing;
}

export function createEditablePack(analysis: Analysis): EditablePack {
  const brief = generateBrief(analysis);
  const summaryItem = brief.sections.find((section) => section.key === 'summary')?.items
    .find((item) => !item.tbc)?.text ?? '';
  let summary = summaryItem;
  if (/^Website$/iu.test(summary)) {
    const text = analysis.text;
    const countMatch = text.match(/\b(\d{1,6}(?:[- ]page)?\s*(?:portfolio\s+)?(?:website|site|blog|page))\b/iu);
    const subjectMatch = text.match(/\b(?:for|for my|for our)\s+([^,.!?]{2,80})/iu);
    summary = countMatch?.[1]
      ? `${countMatch[1]}${subjectMatch?.[1] ? ` for ${subjectMatch[1].trim()}` : ''}`
      : subjectMatch?.[1]
        ? `Website for ${subjectMatch[1].trim()}`
        : summary;
  }
  if (!summary) {
    const pages = brief.sections.find((section) => section.key === 'pages')?.items
      .find((item) => !item.tbc)?.text;
    const deliverable = brief.sections.find((section) => section.key === 'deliverables')?.items
      .find((item) => !item.tbc)?.text;
    summary = pages && deliverable
      ? `${pages.replace(/^\s*/, '')} ${deliverable.toLowerCase()}`
      : pages ?? deliverable ?? '';
  }
  const scope = brief.sections
    .filter((section) => section.key !== 'summary')
    .map((section) => ({
      title: section.title,
      items: section.items
        .filter((item) => !item.tbc)
        .map((item) => ({ id: item.id, text: item.text, evidence: item.evidence })),
    }))
    .filter((section) => section.items.length > 0);

  const decisions = new Map<string, OpenDecision>();
  for (const finding of analysis.findings) {
    if (finding.status === 'confirmed' || finding.state !== 'active') continue;
    const key = finding.decision ?? finding.id;
    const current = decisions.get(key);
    if (current?.status === 'unclear') continue;
    decisions.set(key, {
      id: `open-${key}`,
      text: getDecisionLabel(finding.decision, finding.label),
      status: finding.status,
      evidence: evidenceForFinding(finding),
    });
  }

  return {
    title: uiCopy.alignmentPack.title,
    summary,
    scope,
    openDecisions: [...decisions.values()],
    questions: analysis.questions.map((question) => ({
      id: question.id,
      text: question.text,
      priority: question.priority,
      evidence: question.findingIds.flatMap((findingId) => {
        const finding = analysis.findings.find((candidate) => candidate.id === findingId);
        return finding ? evidenceForFinding(finding) : [];
      }),
    })),
    checklist: generateChecklist(analysis).map((item) => ({
      id: item.id,
      text: item.text,
      checked: item.checked,
      evidence: item.evidence,
    })),
  };
}

export function mergePackEdits(current: EditablePack, baseline: EditablePack, generated: EditablePack): EditablePack {
  const preserveLine = <T extends PackLine>(next: T[], edited: T[], original: T[]): T[] =>
    next.map((line) => {
      const currentLine = edited.find((candidate) => candidate.id === line.id);
      const baselineLine = original.find((candidate) => candidate.id === line.id);
      return currentLine && baselineLine && currentLine.text !== baselineLine.text
        ? { ...line, text: currentLine.text, evidence: [] }
        : line;
    });
  return {
    ...generated,
    title: current.title !== baseline.title ? current.title : generated.title,
    summary: current.summary !== baseline.summary ? current.summary : generated.summary,
    scope: generated.scope.map((section) => {
      const currentSection = current.scope.find((candidate) => candidate.title === section.title);
      const baselineSection = baseline.scope.find((candidate) => candidate.title === section.title);
      return {
        ...section,
        items: preserveLine(section.items, currentSection?.items ?? [], baselineSection?.items ?? []),
      };
    }),
    openDecisions: preserveLine(generated.openDecisions, current.openDecisions, baseline.openDecisions),
    questions: preserveLine(generated.questions, current.questions, baseline.questions),
    checklist: generated.checklist.map((line) => {
      const currentLine = current.checklist.find((candidate) => candidate.id === line.id);
      const baselineLine = baseline.checklist.find((candidate) => candidate.id === line.id);
      return currentLine && baselineLine
        ? {
            ...line,
            text: currentLine.text !== baselineLine.text ? currentLine.text : line.text,
            checked: currentLine.checked !== baselineLine.checked ? currentLine.checked : line.checked,
            evidence: currentLine.text !== baselineLine.text ? [] : line.evidence,
          }
        : line;
    }),
  };
}

export function packToMarkdown(pack: EditablePack): string {
  const lines = [`# ${pack.title}`, '', pack.summary, '', `## ${uiCopy.alignmentPack.confirmedScope}`];
  if (pack.scope.length === 0) lines.push(`- ${uiCopy.alignmentPack.emptyScope}`);
  for (const section of pack.scope) {
    lines.push('', `### ${section.title}`);
    for (const item of section.items) {
      if (item.text.trim()) lines.push(`- ${item.text}`);
    }
  }

  lines.push('', `## ${uiCopy.alignmentPack.openDecisions}`);
  if (pack.openDecisions.length === 0) lines.push(`- ${uiCopy.alignmentPack.emptyDecisions}`);
  for (const decision of pack.openDecisions) {
    if (decision.text.trim()) lines.push(`- ${getOpenStatusLabel(decision.status)}: ${decision.text}`);
  }

  lines.push('', `## ${uiCopy.alignmentPack.priorityQuestions}`);
  if (pack.questions.length === 0) lines.push(`- ${uiCopy.alignmentPack.emptyQuestions}`);
  pack.questions.forEach((question, index) => {
    if (question.text.trim()) {
      lines.push(`${index + 1}. [${PRIORITY_LABELS[question.priority]}] ${question.text}`);
    }
  });

  lines.push('', `## ${uiCopy.alignmentPack.checklist}`);
  if (pack.checklist.length === 0) lines.push(`- ${uiCopy.alignmentPack.emptyChecklist}`);
  for (const item of pack.checklist) {
    if (item.text.trim()) lines.push(`- [${item.checked ? 'x' : ' '}] ${item.text}`);
  }
  return `${lines.join('\n').trimEnd()}\n`;
}
