import { describe, expect, it } from 'vitest';
import { analyzeRules } from '../../src/core/analyze.js';
import { addUserFinding, dismissedFindings, dismissFinding, editFinding, restoreFinding } from '../../src/core/findingControls.js';
import { generateBrief } from '../../src/core/brief.js';
import { recomputeWithPlaybook } from '../../src/core/playbooks/index.js';

describe('finding dismiss and edit controls', () => {
  it('supports category and decision on user findings and rejects invalid edits', () => {
    const analysis = analyzeRules('Build a 5-page photography website.');
    const quote = 'photography';
    const start = analysis.text.indexOf(quote);
    const added = addUserFinding(analysis, 'confirmed', 'Photography audience', quote, start, start + quote.length, null, 'audience', 'audience');
    const finding = added.findings.find((candidate) => candidate.source === 'user');
    expect(finding?.category).toBe('audience');
    expect(finding?.decision).toBe('audience');
    expect(editFinding(added, finding?.id ?? '', { label: '' })).toBe(added);
  });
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

  it('does not recreate a dismissed playbook decision during recomputation', () => {
    const analysis = recomputeWithPlaybook(
      analyzeRules('Build a website for a bakery.'),
      { id: 'website', origin: 'manual', triggers: [], confidence: 'high' },
    );
    const missing = analysis.findings.find((finding) =>
      finding.status === 'missing' && finding.state === 'active',
    );
    if (!missing) throw new Error('Expected a playbook-generated missing decision');
    const dismissed = dismissFinding(analysis, missing.id);
    const recomputed = recomputeWithPlaybook(dismissed, dismissed.playbook);
    expect(recomputed.findings.find((finding) => finding.id === missing.id)?.state).toBe('dismissed');
    expect(recomputed.findings.some((finding) =>
      finding.id !== missing.id && finding.decision === missing.decision && finding.state === 'active',
    )).toBe(false);
  });
});
