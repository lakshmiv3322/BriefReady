import { describe, expect, it } from 'vitest';
import { generateBrief, generateChecklist } from '../../src/core/brief.js';
import { analyzeRules } from '../../src/core/analyze.js';
import { briefReducer, createBriefEditorState } from '../../src/hooks/briefReducer.js';

describe('briefReducer', () => {
  it('transitions a TBC item to user text', () => {
    const analysis = analyzeRules('Build a modern website quickly.');
    const initial = createBriefEditorState(generateBrief(analysis), generateChecklist(analysis));
    const state = briefReducer(initial, {
      type: 'edit-item',
      sectionKey: 'pages',
      itemId: 'pages-tbc',
      text: 'Home and Contact',
    });
    const pages = state.brief.sections.find((section) => section.key === 'pages');
    expect(pages?.items[0]?.text).toBe('Home and Contact');
    expect(pages?.items[0]?.tbc).toBe(false);
    expect(pages?.items[0]?.evidence).toEqual([]);
  });

  it('reset all restores generated content', () => {
    const analysis = analyzeRules('Build a modern website quickly.');
    const initial = createBriefEditorState(generateBrief(analysis), generateChecklist(analysis));
    const edited = briefReducer(initial, {
      type: 'edit-item',
      sectionKey: 'summary',
      itemId: 'summary-project',
      text: 'Changed summary',
    });
    const reset = briefReducer(edited, { type: 'reset-all' });
    expect(reset.brief).toEqual(initial.originalBrief);
    expect(reset.edited).toBe(false);
  });

  it('keeps confirm checklist items unchecked', () => {
    const analysis = analyzeRules('Build a modern website quickly.');
    const initial = createBriefEditorState(generateBrief(analysis), generateChecklist(analysis));
    const confirm = initial.checklist.find((item) => item.kind === 'confirm');
    if (!confirm) throw new Error('Expected confirm item');
    const next = briefReducer(initial, { type: 'toggle-checklist', itemId: confirm.id });
    expect(next.checklist.find((item) => item.id === confirm.id)?.checked).toBe(false);
  });
});
