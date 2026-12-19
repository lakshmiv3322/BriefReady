import { describe, expect, it } from 'vitest';
import { validateFinding } from '../../src/core/quotes.js';
import { findVagueTerms } from '../../src/core/vague.js';
import { getExpectationGaps } from '../../src/core/expectationGap.js';
import { findScopeRisks } from '../../src/core/scopeRisks.js';

const bakery = 'Hi! We need a modern website for our bakery with online ordering. Keep it simple and clean. We need it ASAP, before festival season. I\'ll send the logo and photos later. Budget is flexible.';

describe('findVagueTerms', () => {
  it('does not flag process phrases as unclear deadlines', () => {
    const text = 'Before kickoff, before we start, before launch, before starting and before you begin.';
    const findings = findVagueTerms(text);
    expect(findings.some((finding) => finding.decision === 'deadline')).toBe(false);
  });
  it('keeps event phrases as unclear deadlines', () => {
    const findings = findVagueTerms('Before Diwali, before festival season and before the wedding.');
    expect(findings.filter((finding) => finding.decision === 'deadline').length).toBeGreaterThanOrEqual(2);
  });
  it('flags the required bakery terms exactly', () => {
    const findings = findVagueTerms(bakery);
    const quotes = findings.map((finding) => finding.quote);
    expect(quotes).toEqual(['modern', 'simple and clean', 'ASAP', 'before festival season', 'later', 'flexible']);
  });

  describe('findScopeRisks', () => {
    it('flags the named scope and payment phrases with exact quotes', () => {
      const text = 'We want unlimited revisions, but it should be easy. We will add more later and pay after launch.';
      const risks = findScopeRisks(text);
      expect(risks.map((risk) => risk.quote)).toEqual(
        expect.arrayContaining(['unlimited revisions', 'should be easy', 'pay after launch']),
      );
      expect(risks.every((risk) => risk.reason.length > 20 && risk.question.includes(risk.quote))).toBe(true);
    });

    it('returns no scope risks for settled, ordinary detail', () => {
      expect(findScopeRisks('The deadline is 15 March 2027 and the budget is 40000.')).toEqual([]);
    });
  });

  it('flags modern and quickly in the short request', () => {
    const quotes = findVagueTerms('Build a modern website quickly.').map((finding) => finding.quote);
    expect(quotes).toEqual(['modern', 'quickly']);
  });

  it('does not flag the detailed portfolio request', () => {
    const text = 'Please build a 5-page portfolio website (Home, Work, About, Services, Contact) for my photography business using WordPress. The deadline is 15 March 2027 and the budget is ₹40,000.';
    expect(findVagueTerms(text)).toHaveLength(0);
  });

  it('supports case variants and A.S.A.P.', () => {
    expect(findVagueTerms('Need it Asap or A.S.A.P.').map((finding) => finding.quote)).toEqual(
      expect.arrayContaining(['Asap', 'A.S.A.P.']),
    );
  });

  it('does not match a word inside another word', () => {
    expect(findVagueTerms('The modernist gallery')).toEqual([]);
  });

  it('keeps repeated terms and removes overlap by keeping the longest match', () => {
    const findings = findVagueTerms('Modern is modern.');
    expect(findings).toHaveLength(2);
  });

  it('returns only valid findings with exact questions', () => {
    for (const finding of findVagueTerms(bakery)) {
      expect(validateFinding(bakery, finding)).toBeNull();
      expect(finding.question).toContain(finding.quote ?? '');
    }
  });

  it('merges adjacent style words joined by and', () => {
    const findings = findVagueTerms('Keep it simple and clean.');
    expect(findings).toHaveLength(1);
    expect(findings[0]?.quote).toBe('simple and clean');
  });

  it('routes ambiguous numeric dates and supplying delays to the right decisions', () => {
    expect(findVagueTerms('The launch date is 03/04/2027.')[0]?.decision).toBe('deadline');
    expect(findVagueTerms('I will send the logo later.').find((finding) => finding.quote === 'later')?.decision)
      .toBe('brand_assets');
    expect(findVagueTerms('I will send the copy later.').find((finding) => finding.quote === 'later')?.decision)
      .toBe('content_owner');
  });

  it('creates labelled possible readings for bakery ambiguity', () => {
    const findings = findVagueTerms(bakery);
    const gaps = getExpectationGaps(findings);
    expect(gaps.find((gap) => gap.quote === 'ASAP')?.readings).toHaveLength(3);
    expect(gaps.find((gap) => gap.quote === 'modern')?.readings.map((reading) => reading.title))
      .toEqual(['Minimal and spacious', 'Bold and animated', 'Editorial']);
    expect(gaps.find((gap) => gap.quote === 'simple and clean')).toBeDefined();
  });
});
