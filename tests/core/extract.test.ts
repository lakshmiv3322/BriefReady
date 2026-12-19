import { describe, expect, it } from 'vitest';
import { extractConfirmed } from '../../src/core/extract.js';
import { validateFinding } from '../../src/core/quotes.js';
import { SAMPLE_REQUESTS } from '../fixtures/samples.js';

describe('extractConfirmed', () => {
  it('ranks a website deliverable ahead of incidental content wording', () => {
    const { projectType } = extractConfirmed('Build a website once I send the content');
    expect(projectType).toBe('website');
  });
  it('extracts company site and large item quantities', () => {
    const { projectType, findings } = extractConfirmed('Build a company site for 250 handmade items.');
    expect(projectType).toBe('website');
    expect(findings.some((finding) => finding.quote === '250 handmade items')).toBe(true);
  });
  it('does not confirm cards without payment context', () => {
    const { findings } = extractConfirmed('Print business cards and greeting cards. Also use a loyalty card.');
    expect(findings.some((finding) => finding.decision === 'payments')).toBe(false);
  });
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

  it('asks about portfolio format instead of inferring a website or gallery', () => {
    const { projectType, findings } = extractConfirmed('Build a portfolio for my photography work.');
    expect(projectType).toBeNull();
    expect(findings.some((finding) =>
      finding.status === 'unclear' &&
      finding.label === 'Portfolio format' &&
      finding.quote === 'portfolio',
    )).toBe(true);
    expect(findings.some((finding) => finding.label === 'Gallery')).toBe(false);
  });

  it('grounds the website label in the full phrase portfolio website', () => {
    const { projectType, findings } = extractConfirmed('Build a portfolio website for my photography work.');
    expect(projectType).toBe('website');
    expect(findings.some((finding) =>
      finding.label === 'Website' && finding.quote === 'portfolio website',
    )).toBe(true);
    expect(findings.some((finding) => finding.label === 'Gallery')).toBe(false);
  });

  it('does not infer gallery for a portfolio website project phrase', () => {
    const { findings } = extractConfirmed('Build a 5-page portfolio website for my photography business.');
    expect(findings.some((finding) =>
      finding.status === 'confirmed' &&
      finding.category === 'feature' &&
      finding.label === 'Gallery',
    )).toBe(false);
  });

  it.each([
    ['Add a photo gallery', 'Photo gallery'],
    ['We need a portfolio section', 'Portfolio section'],
    ['Include a portfolio page', 'Portfolio page'],
    ['Showcase of my work', 'Showcase of work'],
  ])('confirms gallery only for explicit feature wording: %s', (text, label) => {
    const { findings } = extractConfirmed(text);
    expect(findings.some((finding) =>
      finding.status === 'confirmed' &&
      finding.category === 'feature' &&
      finding.label === label,
    )).toBe(true);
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

  it('uses the explicit quantity as the page-count label', () => {
    const { findings } = extractConfirmed('Build a website with 5 pages.');
    expect(findings.some((finding) => finding.label === '5 pages' && finding.quote === '5 pages')).toBe(true);
  });

  it('uses specific labels derived only from confirmed quote text', () => {
    const text = 'Build a 5 pages website. The deadline is 15 March 2027. The budget is ₹40,000. 2 rounds of revisions are included.';
    const { findings } = extractConfirmed(text);
    expect(findings.some((finding) => finding.label === '5 pages')).toBe(true);
    expect(findings.some((finding) => finding.label === 'Deadline: 15 March 2027')).toBe(true);
    expect(findings.some((finding) => finding.label === 'Budget: ₹40,000')).toBe(true);
    expect(findings.some((finding) => finding.label === '2 rounds of revisions')).toBe(true);
  });

  it('keeps acceptance criteria and approver wording in one evidence quote', () => {
    const text = 'The site is done when I approve the final version on staging.';
    const { findings } = extractConfirmed(text);
    expect(findings.some((finding) =>
      finding.label === 'Definition of done' &&
      finding.quote === 'done when I approve the final version on staging',
    )).toBe(true);
    expect(findings.some((finding) => finding.label === 'Approver')).toBe(false);
  });

  it('does not confirm negated features or question sentences', () => {
    const { findings } = extractConfirmed('No login needed. Do we need payments?');
    expect(findings.some((finding) => finding.category === 'feature')).toBe(false);
    expect(findings.some((finding) => finding.category === 'constraint' && finding.quote === 'No login')).toBe(true);
  });

  it('recognises number words, rupee amounts, and responsible parties', () => {
    const text = 'Build a website with five pages. Budget is INR 40,000. I will provide all photos.';
    const { findings } = extractConfirmed(text);
    expect(findings.some((finding) => finding.quote?.includes('five pages'))).toBe(true);
    expect(findings.some((finding) => finding.quote?.includes('40,000'))).toBe(true);
  });

  it('only treats an amount near budget language as the project budget', () => {
    const text = 'The request mentions 10 products costing ₹400. The project budget is ₹40,000.';
    const { findings } = extractConfirmed(text);
    expect(findings.some((finding) => finding.decision === 'budget' && finding.quote === '₹40,000')).toBe(true);
    expect(findings.some((finding) => finding.decision === 'budget' && finding.quote === '₹400')).toBe(false);
    expect(findings.some((finding) => finding.label === 'Explicit item count' && finding.quote === '10 products')).toBe(true);
  });

  it('separates payment features from confirmed payment methods', () => {
    const { findings } = extractConfirmed('Build a website with a payment button and Stripe.');
    expect(findings.some((finding) => finding.quote === 'payment button' && finding.decision === 'core_features')).toBe(true);
    expect(findings.some((finding) => finding.quote === 'Stripe' && finding.decision === 'payments')).toBe(true);
  });

  it('extracts multiple features without confirming question-only mentions', () => {
    const { findings } = extractConfirmed('Add coupons and discounts. Should we add file upload?');
    expect(findings.some((finding) => finding.quote === 'coupons')).toBe(true);
    expect(findings.some((finding) => finding.quote === 'discounts')).toBe(true);
    expect(findings.some((finding) => finding.quote === 'file upload')).toBe(false);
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
