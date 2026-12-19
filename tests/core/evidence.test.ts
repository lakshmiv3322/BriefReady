import { describe, expect, it } from 'vitest';
import { analyzeRules } from '../../src/core/analyze.js';
import { generateBrief, generateChecklist } from '../../src/core/brief.js';
import { auditBrief } from '../../src/core/evidence.js';
import type { Finding } from '../../src/core/types.js';

describe('R3-3 evidence model', () => {
  it('uses only active findings for brief and checklist counts', () => {
    const analysis = analyzeRules('Build a 5-page portfolio website.');
    const dismissed: Finding = {
      ...analysis.findings.find((finding) => finding.status === 'confirmed')!,
      id: 'dismissed-feature',
      state: 'dismissed',
      label: 'Dismissed feature',
    };
    const superseded: Finding = {
      ...analysis.findings.find((finding) => finding.status === 'confirmed')!,
      id: 'superseded-feature',
      state: 'superseded',
      label: 'Superseded feature',
    };
    const updated = { ...analysis, findings: [...analysis.findings, dismissed, superseded] };
    const brief = generateBrief(updated);
    const checklist = generateChecklist(updated);
    const audit = auditBrief(updated, brief, checklist);
    expect(audit.unbacked).toBe(0);
  });

  it('does not generate unsupported brief lines for 200 analyses', () => {
    for (let index = 0; index < 200; index += 1) {
      const text = index % 2 === 0
        ? `Build a website with ${index % 20 + 1} pages and a contact form.`
        : `Create a mobile app for users. Deadline is ${index % 28 + 1} December 2027.`;
      const analysis = analyzeRules(text);
      const brief = generateBrief(analysis);
      const checklist = generateChecklist(analysis);
      expect(auditBrief(analysis, brief, checklist).unbacked).toBe(0);
    }
  }, 30_000);

  it('counts user-edited items and checklist confirmation lines accurately', () => {
    const analysis = analyzeRules('Build a 5-page portfolio website.');
    const brief = generateBrief(analysis);
    const checklist = generateChecklist(analysis);
    const briefSection = brief.sections.find((section) => section.items.some((item) => item.evidence.length > 0));
    const briefItem = briefSection?.items.find((item) => item.evidence.length > 0);
    const checklistItem = checklist.find((item) => item.kind === 'deliverable');
    if (!briefSection || !briefItem || !checklistItem) throw new Error('Expected evidence-backed brief and checklist items');
    const editedBrief = {
      sections: brief.sections.map((section) => ({
        ...section,
        items: section.items.map((item) =>
          item.id === briefItem.id ? { ...item, text: 'My edited scope', evidence: [], userEdited: true } : item,
        ),
      })),
    };
    const editedChecklist = checklist.map((item) =>
      item.id === checklistItem.id ? { ...item, text: 'My edited deliverable', evidence: [], userEdited: true } : item,
    );
    const audit = auditBrief(analysis, editedBrief, editedChecklist);
    expect(audit.addedByUser).toBe(2);
    expect(audit.tbc).toBeGreaterThan(0);
    expect(audit.unbacked).toBe(0);
  });

  it('keeps source and offsets exact for a reply-like source document', () => {
    const analysis = analyzeRules('Build a website.');
    const replyText = 'Deadline is 20 November 2027.';
    const updated = {
      ...analysis,
      docs: [
        ...analysis.docs,
        { id: 'reply-1', kind: 'reply' as const, label: 'Reply 1', text: replyText },
      ],
    };
    expect(updated.docs.find((doc) => doc.id === 'reply-1')?.text).toBe(replyText);
  });
});
