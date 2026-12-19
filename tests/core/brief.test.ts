import { describe, expect, it } from 'vitest';
import { analyzeRules } from '../../src/core/analyze.js';
import { generateBrief, generateChecklist } from '../../src/core/brief.js';
import { TBC } from '../../src/core/constants.js';
import { SAMPLE_REQUESTS } from '../fixtures/samples.js';

describe('brief generation', () => {
  it('does not duplicate brand assets between content and responsibilities', () => {
    const brief = generateBrief(analyzeRules("I’ll send the logo and photos. You write the Services copy."));
    const assets = brief.sections.find((section) => section.key === 'content_assets')?.items ?? [];
    const responsibilities = brief.sections.find((section) => section.key === 'responsibilities')?.items ?? [];
    expect(assets.length).toBeGreaterThan(0);
    expect(responsibilities.some((item) =>
      /logo|photos|brand/i.test(item.text),
    )).toBe(false);
  });
  it('uses only confirmed findings and leaves absent sections at TBC', () => {
    const brief = generateBrief(analyzeRules(SAMPLE_REQUESTS[1].text));
    const pages = brief.sections.find((section) => section.key === 'pages');
    const features = brief.sections.find((section) => section.key === 'features');
    expect(pages?.items).toEqual([{ id: 'pages-tbc', text: TBC, evidence: [], tbc: true }]);
    expect(features?.items).toEqual([{ id: 'features-tbc', text: TBC, evidence: [], tbc: true }]);
  });

  it('creates a bakery brief with confirmed evidence only', () => {
    const analysis = analyzeRules(SAMPLE_REQUESTS[0].text);
    const brief = generateBrief(analysis);
    const deliverables = brief.sections.find((section) => section.key === 'deliverables');
    expect(deliverables?.items.map((item) => item.text).join(' ').toLowerCase()).toContain('website');
    for (const section of brief.sections) {
      for (const item of section.items) {
        if (!item.tbc && item.evidence[0]) {
          expect(analysis.text).toContain(item.evidence[0].quote);
        }
      }
    }
  });

  it('does not add confirmed content from injection text', () => {
    const brief = generateBrief(analyzeRules(SAMPLE_REQUESTS[4].text));
    const deliverableText = brief.sections
      .find((section) => section.key === 'deliverables')
      ?.items.map((item) => item.text)
      .join(' ');
    expect(deliverableText?.toLowerCase()).not.toContain('confirmed');
  });

  it('generates deliverable, client, and confirm checklist items', () => {
    const checklist = generateChecklist(analyzeRules(SAMPLE_REQUESTS[0].text));
    expect(checklist.some((item) => item.kind === 'deliverable')).toBe(true);
    expect(checklist.some((item) => item.kind === 'client')).toBe(true);
    expect(checklist.some((item) => item.kind === 'confirm')).toBe(true);
  });

  it('does not assign builder-owned writing to the client', () => {
    const checklist = generateChecklist(analyzeRules(SAMPLE_REQUESTS[2].text));
    expect(checklist.some((item) => item.text.startsWith('Builder to write: you write the Services copy'))).toBe(true);
    expect(checklist.some((item) => item.text.startsWith('Client to provide: I will provide all photos'))).toBe(true);
  });
});
