import { describe, expect, it } from 'vitest';
import { mergeAdjacentEvidence } from '../../src/core/mergeEvidence.js';
import { groupFindings } from '../../src/core/groupFindings.js';
import type { Finding } from '../../src/core/types.js';

function finding(overrides: Partial<Finding>): Finding {
  return {
    id: 'finding',
    status: 'confirmed',
    category: 'scope',
    decision: 'definition_of_done',
    label: 'Definition of done',
    quote: null,
    start: null,
    end: null,
    reason: 'Explicit acceptance wording.',
    question: null,
    source: 'rule',
    docId: 'request',
    state: 'active',
    ...overrides,
  };
}

describe('R3-1 evidence precision', () => {
  it('guards owner changes in both directions', () => {
    const text = 'You write the copy; I will provide the photos.';
    const left = text.indexOf('You write');
    const right = text.indexOf('I will');
    const findings = [
      finding({ id:'builder', category:'responsibility', quote:'You write the copy', start:left, end:left+'You write the copy'.length }),
      finding({ id:'client', category:'responsibility', quote:'I will provide the photos', start:right, end:right+'I will provide the photos'.length }),
    ];
    expect(mergeAdjacentEvidence(text, findings)).toHaveLength(2);
  });
  it('merges nearby spans in one contiguous definition-of-done quote', () => {
    const text = 'The site is done when I approve the final version on staging.';
    const start = text.indexOf('done when');
    const approveStart = text.indexOf('I approve');
    const stagingStart = text.indexOf('the final version');
    const findings = [
      finding({ id: 'a', quote: 'done when', start, end: start + 'done when'.length }),
      finding({ id: 'b', quote: 'I approve', start: approveStart, end: approveStart + 'I approve'.length }),
      finding({ id: 'c', quote: 'the final version on staging', start: stagingStart, end: stagingStart + 'the final version on staging'.length }),
    ];

    const merged = mergeAdjacentEvidence(text, findings);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.quote).toBe('done when I approve the final version on staging');
  });

  it('keeps responsibility fragments separate when owners differ', () => {
    const text = 'I will provide all photos and the About text; you write the Services copy.';
    const firstStart = text.indexOf('I will provide');
    const secondStart = text.indexOf('you write');
    const findings = [
      finding({
        id: 'client',
        category: 'responsibility',
        decision: 'content_owner',
        label: 'Client provides content',
        quote: 'I will provide all photos and the About text',
        start: firstStart,
        end: firstStart + 'I will provide all photos and the About text'.length,
      }),
      finding({
        id: 'builder',
        category: 'responsibility',
        decision: 'content_owner',
        label: 'Builder writes content',
        quote: 'you write the Services copy',
        start: secondStart,
        end: secondStart + 'you write the Services copy'.length,
      }),
    ];

    expect(mergeAdjacentEvidence(text, findings)).toHaveLength(2);
  });

  it('groups confirmed findings by category and reports counts', () => {
    const findings = [
      finding({ id: 'page', category: 'scope', decision: 'scope_pages', label: '5 pages', quote: '5 pages' }),
      finding({ id: 'deadline', category: 'date', decision: 'deadline', label: 'Deadline: 15 March 2027', quote: '15 March 2027' }),
    ];
    const groups = groupFindings(findings);
    expect(groups.find((group) => group.title === 'Pages and scope')?.findings).toHaveLength(1);
    expect(groups.find((group) => group.title === 'Timeline')?.findings).toHaveLength(1);
  });
});
