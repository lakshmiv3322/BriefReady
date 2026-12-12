import { describe, expect, it } from 'vitest';
import { appReducer, initialAppState } from '../../src/hooks/appReducer.js';
import { analyzeRules } from '../../src/core/analyze.js';

describe('appReducer', () => {
  it('stores text and clears state', () => {
    const edited = appReducer(initialAppState, { type: 'set-text', text: 'Build a website' });
    expect(edited.text).toBe('Build a website');
    expect(appReducer(edited, { type: 'clear' }).text).toBe('');
  });

  it('moves between input and results', () => {
    const analysis = analyzeRules('Build a modern website quickly.');
    const results = appReducer(initialAppState, { type: 'review', analysis });
    expect(results.screen).toBe('results');
    expect(appReducer(results, { type: 'back' }).screen).toBe('input');
  });
});
