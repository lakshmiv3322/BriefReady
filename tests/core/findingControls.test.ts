import { describe, expect, it } from 'vitest';
import { analyzeRules } from '../../src/core/analyze.js';
import { dismissedFindings, dismissFinding, editFinding, restoreFinding } from '../../src/core/findingControls.js';
import { generateBrief } from '../../src/core/brief.js';

describe('finding dismiss and edit controls', () => {
  it('dismisses a false confirmed finding and removes it from brief and counts', () => {
    const analysis = analyzeRules('Build a website. Add a photo gallery.');
    const gallery = analysis.findings.find((finding) => finding.label === 'Photo gallery');
    expect(gallery).toBeDefined();
    if (!gallery) throw new Error('Missing gallery fixture');
    const dismissed = dismissFinding(analysis, gallery.id);
    expect(dismissedFindings(dismissed)).toHaveLength(1);
    expect(dismissed.findings.find((finding) => finding.id === gallery.id)?.state).toBe('dismissed');
    expect(generateBrief(dismissed).sections.some((section) =>
      section.items.some((item) => item.evidence.some((evidence) => evidence.findingId === gallery.id)),
    )).toBe(false);
  });

  it('restores a dismissed finding and preserves its quote', () => {
    const analysis = analyzeRules('Build a website. Add a photo gallery.');
    const gallery = analysis.findings.find((finding) => finding.label === 'Photo gallery');
    if (!gallery) throw new Error('Missing gallery fixture');
    const dismissed = dismissFinding(analysis, gallery.id);
    const restored = restoreFinding(dismissed, gallery.id);
    expect(restored.findings.find((finding) => finding.id === gallery.id)?.quote).toBe(gallery.quote);
    expect(restored.findings.find((finding) => finding.id === gallery.id)?.state).toBe('active');
  });

  it('edits label and question text without changing quote offsets', () => {
    const analysis = analyzeRules('Build a modern website quickly.');
    const unclear = analysis.findings.find((finding) => finding.status === 'unclear');
    if (!unclear) throw new Error('Missing unclear fixture');
    const quote = unclear.quote;
    const start = unclear.start;
    const end = unclear.end;
    const edited = editFinding(analysis, unclear.id, {
      label: 'Client visual preference',
      question: 'Which visual references should we use?',
    });
    const result = edited.findings.find((finding) => finding.id === unclear.id);
    expect(result?.label).toBe('Client visual preference');
    expect(result?.question).toBe('Which visual references should we use?');
    expect(result?.quote).toBe(quote);
    expect(result?.start).toBe(start);
    expect(result?.end).toBe(end);
  });
});
