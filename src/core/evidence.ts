import type { Analysis, Evidence } from './types.js';
import type { Brief, BriefItem, ChecklistItem } from './brief.js';

export function evidenceForItem(analysis: Analysis, item: BriefItem): Evidence[] {
  return item.evidence.filter((evidence) => hasValidEvidence(analysis, evidence));
}

function hasValidEvidence(analysis: Analysis, evidence: Evidence): boolean {
  const doc = analysis.docs.find((candidate) => candidate.id === evidence.docId);
  return doc !== undefined && doc.text.slice(evidence.start, evidence.end) === evidence.quote;
}

export interface BriefAudit {
  backed: number;
  addedByUser: number;
  tbc: number;
  unbacked: number;
}

export function auditBrief(
  analysis: Analysis,
  brief: Brief,
  checklist: ChecklistItem[] = [],
): BriefAudit {
  let backed = 0;
  let addedByUser = 0;
  let tbc = 0;
  let unbacked = 0;

  for (const section of brief.sections) {
    for (const item of section.items) {
      if (item.tbc) {
        tbc += 1;
        continue;
      }
      if (item.userEdited || item.id.startsWith('added') || item.id.includes('-added-')) {
        addedByUser += 1;
        continue;
      }
      const valid = evidenceForItem(analysis, item).length > 0;
      if (valid) backed += 1;
      else unbacked += 1;
    }
  }

  for (const item of checklist) {
    if (item.kind === 'confirm') {
      tbc += 1;
    } else if (item.userEdited || item.id.includes('-added-')) {
      addedByUser += 1;
    } else if (item.evidence.some((evidence) => hasValidEvidence(analysis, evidence))) {
      backed += 1;
    } else {
      unbacked += 1;
    }
  }
  return { backed, addedByUser, tbc, unbacked };
}
