import { describe, expect, it } from 'vitest';
import { extractConfirmed } from '../../src/core/extract.js';
import { validateFinding } from '../../src/core/quotes.js';
import { SAMPLE_REQUESTS } from '../fixtures/samples.js';

describe('extractConfirmed', () => {
  it('extracts the required bakery evidence', () => {
    const { projectType, findings } = extractConfirmed(SAMPLE_REQUESTS[0].text);
    expect(projectType).toBe('website');
    expect(findings.map((finding) => finding.label).join(' ').toLowerCase()).toContain('website');
    expect(findings.some((finding) => finding.quote?.toLowerCase().includes('online ordering'))).toBe(true);
    expect(findings.some((finding) => finding.quote?.includes("I'll send the logo and photos"))).toBe(true);
  });

  it('only confirms the website in the short request', () => {
    const { projectType, findings } = extractConfirmed(SAMPLE_REQUESTS[1].text);
    expect(projectType).toBe('website');
    expect(findings.filter((finding) => finding.category === 'feature')).toHaveLength(0);
  });

  it('extracts detailed portfolio facts', () => {
    const { findings } = extractConfirmed(SAMPLE_REQUESTS[2].text);
    const quotes = findings.map((finding) => finding.quote).join(' ');
    expect(quotes).toContain('WordPress');
    expect(quotes).toContain('15 March 2027');
    expect(quotes).toContain('₹40,000');
    expect(quotes).toContain('contact form');
    expect(quotes).toContain('Two rounds of revisions');
  });

  it('does not confirm negated features or question sentences', () => {
    const { findings } = extractConfirmed('No login needed. Do we need payments?');
    expect(findings.some((finding) => finding.label.includes('accounts') || finding.label.includes('Payments'))).toBe(false);
  });

  it('recognises number words, rupee amounts, and responsible parties', () => {
    const text = 'Build a website with five pages. Budget is INR 40,000. I will provide all photos.';
    const { findings } = extractConfirmed(text);
    expect(findings.some((finding) => finding.quote?.includes('five pages'))).toBe(true);
    expect(findings.some((finding) => finding.quote?.includes('40,000'))).toBe(true);
  });

  it('ignores a signature line', () => {
    const { findings } = extractConfirmed('Thanks, Priya');
    expect(findings).toHaveLength(0);
  });

  it('never creates vague confirmed quotes', () => {
    for (const sample of SAMPLE_REQUESTS) {
      const { findings } = extractConfirmed(sample.text);
      for (const finding of findings) {
        expect(validateFinding(sample.text, finding)).toBeNull();
        expect(finding.quote).not.toContain('modern');
        expect(finding.quote).not.toContain('ASAP');
      }
    }
  });
});
