import { describe, expect, it } from 'vitest';
import { analyzeRules } from '../../src/core/analyze.js';
import { generateBrief, generateChecklist } from '../../src/core/brief.js';
import {
  briefToMarkdown,
  briefToPlainText,
  checklistToMarkdown,
  questionsToText,
} from '../../src/core/serialize.js';
import { SAMPLE_REQUESTS } from '../fixtures/samples.js';

describe('serialisers', () => {
  it('produces stable Markdown snapshots', () => {
    const brief = generateBrief(analyzeRules(SAMPLE_REQUESTS[0].text));
    expect(briefToMarkdown(brief, { includeQuotes: true })).toMatchInlineSnapshot(`
"# Project brief

## Summary
- Website for our bakery
  - Source: Request: "website for our bakery"

## Deliverables
- Website
  - Source: Request: "website for our bakery"

## Features
- Online ordering
  - Source: Request: "online ordering"

## Pages or screens
- To be confirmed

## Content and assets
- I'll send the logo and photos
  - Source: Request: "I'll send the logo and photos"

## Timeline
- To be confirmed

## Budget
- To be confirmed

## Constraints
- To be confirmed

## Responsibilities
- I'll send the logo and photos
  - Source: Request: "I'll send the logo and photos"

## Definition of done
- To be confirmed
"
`);
  });

  it('serialises plain text, checklist, and questions cleanly', () => {
    const analysis = analyzeRules(SAMPLE_REQUESTS[0].text);
    const brief = generateBrief(analysis);
    expect(briefToPlainText(brief, { includeQuotes: false })).not.toMatch(/undefined|null/);
    expect(checklistToMarkdown(generateChecklist(analysis))).toContain('- [ ]');
    expect(questionsToText(analysis.questions, { numbered: true, includeGreeting: true })).toContain(
      'Hi, before I start',
    );
  });

  it('never leaks undefined or null into serialised output', () => {
    const brief = generateBrief(analyzeRules(SAMPLE_REQUESTS[1].text));
    const output = briefToMarkdown(brief, { includeQuotes: true }) +
      briefToPlainText(brief, { includeQuotes: true });
    expect(output).not.toContain('undefined');
    expect(output).not.toContain('null');
  });
});
