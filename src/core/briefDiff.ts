import type { Brief } from './brief.js';
import type { BriefDiff, BriefDiffLine, Evidence } from './types.js';

function evidenceKey(evidence: Evidence[]): string {
  return evidence.map((item) => `${item.docId}:${item.start}:${item.end}:${item.quote}`).sort().join('|');
}

export function diffBriefs(before: Brief, after: Brief): BriefDiff {
  const lines: BriefDiffLine[] = [];
  for (const afterSection of after.sections) {
    const beforeSection = before.sections.find((section) => section.key === afterSection.key);
    for (const afterItem of afterSection.items) {
      const beforeItem = beforeSection?.items.find((item) => item.id === afterItem.id);
      let kind: BriefDiffLine['kind'] = 'added';
      if (!beforeItem) kind = 'added';
      else if (afterItem.tbc) kind = 'still-tbc';
      else if (beforeItem.tbc) kind = 'changed';
      else if (beforeItem.text === afterItem.text &&
        evidenceKey(beforeItem.evidence) === evidenceKey(afterItem.evidence)) {
        kind = 'unchanged';
      } else kind = 'changed';
      lines.push({
        id: afterItem.id,
        sectionKey: afterSection.key,
        text: afterItem.text,
        previousEvidence: beforeItem?.evidence ?? [],
        evidence: afterItem.evidence,
        kind,
      });
    }
  }
  return { lines };
}
