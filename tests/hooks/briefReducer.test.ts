import { describe, expect, it } from 'vitest';
import { generateBrief, generateChecklist } from '../../src/core/brief.js';
import { analyzeRules } from '../../src/core/analyze.js';
import { briefReducer, createBriefEditorState } from '../../src/hooks/briefReducer.js';

describe('briefReducer', () => {
  it('marks generated items as resettable after the user edits them', () => {
    const analysis = analyzeRules('Build a 5-page portfolio website.');
    const initial = createBriefEditorState(generateBrief(analysis), generateChecklist(analysis));
    const section = initial.brief.sections.find((candidate) =>
      candidate.items.some((item) => item.evidence.length > 0),
    );
    const item = section?.items.find((candidate) => candidate.evidence.length > 0);
    if (!section || !item) throw new Error('Expected a source-backed item');
    const edited = briefReducer(initial, {
      type: 'edit-item',
      sectionKey: section.key,
      itemId: item.id,
      text: 'Edited scope text',
    });
    const editedItem = edited.brief.sections.flatMap((candidate) => candidate.items)
      .find((candidate) => candidate.id === item.id);
    expect(editedItem?.userEdited).toBe(true);
    expect(edited.originalBrief.sections.flatMap((candidate) => candidate.items)
      .some((candidate) => candidate.id === item.id)).toBe(true);
  });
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

  it('preserves edits and user-added items when generated content changes', () => {
    const first = analyzeRules('Build a modern website quickly.');
    const initial = createBriefEditorState(generateBrief(first), generateChecklist(first));
    const summary = initial.brief.sections.find((section) => section.key === 'summary')?.items[0];
    if (!summary) throw new Error('Expected generated summary');
    const edited = briefReducer(initial, {
      type: 'edit-item',
      sectionKey: 'summary',
      itemId: summary.id,
      text: 'My edited summary',
    });
    const withCustomItem = briefReducer(edited, { type: 'add-item', sectionKey: 'summary' });
    const regenerated = analyzeRules('Build a modern website for a bakery with online ordering.');
    const next = briefReducer(withCustomItem, {
      type: 'replace-generated',
      brief: generateBrief(regenerated),
      checklist: generateChecklist(regenerated),
    });
    const summaryItems = next.brief.sections.find((section) => section.key === 'summary')?.items ?? [];
    expect(summaryItems.some((item) => item.text === 'My edited summary')).toBe(true);
    expect(summaryItems.some((item) => item.id.includes('-added-'))).toBe(true);
  });

  it('detaches source evidence when a generated line is edited and restores it on reset', () => {
    const analysis = analyzeRules('Build a 5-page portfolio website.');
    const initial = createBriefEditorState(generateBrief(analysis), generateChecklist(analysis));
    const section = initial.brief.sections.find((candidate) => candidate.items.some((item) => item.evidence.length > 0));
    const item = section?.items.find((candidate) => candidate.evidence.length > 0);
    const checklistItem = initial.checklist.find((candidate) => candidate.kind === 'deliverable');
    if (!section || !item || !checklistItem) throw new Error('Expected generated source-backed lines');

    const editedBrief = briefReducer(initial, {
      type: 'edit-item',
      sectionKey: section.key,
      itemId: item.id,
      text: 'My updated scope',
    });
    const editedChecklist = briefReducer(editedBrief, {
      type: 'edit-checklist',
      itemId: checklistItem.id,
      text: 'My updated deliverable',
    });
    expect(editedChecklist.brief.sections.flatMap((section) => section.items).find((candidate) => candidate.id === item.id)?.userEdited).toBe(true);
    expect(editedChecklist.brief.sections.flatMap((section) => section.items).find((candidate) => candidate.id === item.id)?.evidence).toEqual([]);
    expect(editedChecklist.checklist.find((candidate) => candidate.id === checklistItem.id)?.evidence).toEqual([]);

    const sectionKey = editedChecklist.brief.sections.find((section) => section.items.some((candidate) => candidate.id === item.id))?.key;
    if (!sectionKey) throw new Error('Expected edited section');
    const reset = briefReducer(editedChecklist, { type: 'reset-item', sectionKey, itemId: item.id });
    expect(reset.brief.sections.flatMap((section) => section.items).find((candidate) => candidate.id === item.id)?.evidence).toEqual(item.evidence);
  });
});
