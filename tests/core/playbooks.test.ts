import { describe, expect, it } from 'vitest';
import { analyzeRules } from '../../src/core/analyze.js';
import { detectPlaybook, PLAYBOOK_OPTIONS, recomputeWithPlaybook } from '../../src/core/playbooks/index.js';
import type { PlaybookId, PlaybookSelection } from '../../src/core/types.js';

function selection(id: PlaybookId, origin: 'auto' | 'manual' = 'manual'): PlaybookSelection {
  return { id, origin, triggers: [], confidence: origin === 'manual' ? 'high' : 'medium' };
}

describe('project-type playbooks', () => {
  it('preserves and deduplicates scope-risk questions through recomputation', () => {
    const analysis = analyzeRules('The website is unlimited revisions, so we will add more features later.');
    expect(analysis.scopeRisks.length).toBeGreaterThan(0);
    const scopeText = analysis.scopeRisks[0]?.question;
    if (!scopeText) throw new Error('Expected a scope-risk question');
    expect(analysis.questions.some((question) => question.text === scopeText)).toBe(true);

    const recomputed = recomputeWithPlaybook(analysis, selection('ecommerce'));
    expect(recomputed.questions.filter((question) => question.text === scopeText)).toHaveLength(1);

    const overridden = recomputeWithPlaybook(recomputed, selection('website'));
    expect(overridden.questions.filter((question) => question.text === scopeText)).toHaveLength(1);
  });
  it('detects website, ecommerce and ambiguous requests with evidence', () => {
    const bakery = analyzeRules('We need a modern website for our bakery with online ordering.');
    const bakeryDetection = detectPlaybook(bakery.text, bakery.projectType);
    expect(bakeryDetection.id).toBe('website');
    expect(bakeryDetection.triggers.some((trigger) => trigger.quote === 'website')).toBe(true);

    const store = analyzeRules('Build an online store with checkout and a shopping cart.');
    const storeDetection = detectPlaybook(store.text, store.projectType);
    expect(storeDetection.id).toBe('ecommerce');
    expect(storeDetection.triggers.some((trigger) => /online store|checkout|shopping cart/i.test(trigger.quote))).toBe(true);

    const ambiguous = detectPlaybook('Need an online platform for my school.', 'other');
    expect(['low', 'none']).toContain(ambiguous.confidence);
  });

  it('adds domain-specific missing decisions and never adds Confirmed findings', () => {
    const website = analyzeRules('Build a website.');
    const ecommerce = recomputeWithPlaybook(website, selection('ecommerce'));
    expect(ecommerce.findings.some((finding) =>
      finding.status === 'missing' &&
      ['catalogue', 'payment_gateway', 'shipping', 'tax_invoicing', 'returns_policy', 'order_notifications'].includes(finding.decision ?? ''),
    )).toBe(true);
    expect(ecommerce.findings.filter((finding) => finding.status === 'confirmed')).toHaveLength(
      website.findings.filter((finding) => finding.status === 'confirmed').length,
    );
  });

  it('keeps a playbook decision open when its only mention is uncertain', () => {
    for (const mention of ['not sure about login', 'maybe login']) {
      const analysis = analyzeRules(`Build a mobile app. ${mention}.`);
      const recomputed = recomputeWithPlaybook(analysis, selection('mobile_app'));
      expect(recomputed.findings.some((finding) =>
        finding.status === 'missing' && finding.decision === 'accounts_login',
      )).toBe(true);
    }

    const explicitNoLogin = analyzeRules('Build a mobile app. No login is needed.');
    const recomputedNoLogin = recomputeWithPlaybook(explicitNoLogin, selection('mobile_app'));
    expect(recomputedNoLogin.findings.some((finding) =>
      finding.status === 'missing' && finding.decision === 'accounts_login',
    )).toBe(false);
  });

  it('manual override round-trips without changing confirmed findings', () => {
    const original = analyzeRules('Build a website for our bakery.');
    const detected = detectPlaybook(original.text, original.projectType);
    const websiteSelection = { id: detected.id, origin: 'auto' as const, triggers: detected.triggers, confidence: detected.confidence };
    const ecommerce = recomputeWithPlaybook(original, selection('ecommerce'));
    const back = recomputeWithPlaybook(ecommerce, websiteSelection);
    expect(back.findings.filter((finding) => finding.status === 'confirmed')).toEqual(
      original.findings.filter((finding) => finding.status === 'confirmed'),
    );
  });

  it('lists all expected playbook types', () => {
    expect(PLAYBOOK_OPTIONS.map((option) => option.id)).toEqual([
      'general', 'website', 'ecommerce', 'mobile_app', 'branding', 'video', 'writing', 'dashboard',
    ]);
  });

  it('forced playbook fuzz never throws and preserves evidence invariants', () => {
    const ids: PlaybookId[] = ['general', 'website', 'ecommerce', 'mobile_app', 'branding', 'video', 'writing', 'dashboard'];
    for (let index = 0; index < 200; index += 1) {
      const text = `Project ${index}; ${index % 2 === 0 ? 'website' : 'mobile app'} with a few details.`;
      const analysis = analyzeRules(text);
      for (const id of ids) {
        const recomputed = recomputeWithPlaybook(analysis, selection(id));
        for (const finding of recomputed.findings) {
          if (finding.status === 'missing') {
            expect(finding.quote).toBeNull();
            expect(finding.docId).toBe('request');
          } else if (finding.status === 'confirmed' || finding.status === 'unclear') {
            expect(finding.quote).not.toBeNull();
            expect(finding.start).not.toBeNull();
            expect(finding.end).not.toBeNull();
          }
        }
      }
    }
  });
});
