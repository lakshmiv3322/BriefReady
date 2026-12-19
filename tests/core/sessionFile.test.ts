import { describe, expect, it } from 'vitest';
import { analyzeRules } from '../../src/core/analyze.js';
import { BriefReadySessionSchema, parseBriefReadySession } from '../../src/core/sessionFile.js';

describe('BriefReady session files', () => {
  it('round-trips a valid session and rejects corrupt JSON', () => {
    const text = 'Build a 5-page portfolio website for a photography business.';
    const analysis = analyzeRules(text);
    const session = {
      version: 1,
      text,
      analysis,
      playbook: analysis.playbook,
    };
    expect(BriefReadySessionSchema.safeParse(session).success).toBe(true);
    expect(parseBriefReadySession(JSON.stringify(session)).text).toBe(text);
    expect(() => parseBriefReadySession('{bad')).toThrow('not valid JSON');
  });

  it('rejects quote offsets that do not match the source document', () => {
    const analysis = analyzeRules('Build a modern bakery website.');
    const broken = structuredClone(analysis);
    const quoted = broken.findings.find((finding) => finding.quote);
    if (quoted) quoted.start = 0;
    const parsed = {
      version: 1,
      text: broken.text,
      analysis: broken,
      playbook: broken.playbook,
    };
    expect(() => parseBriefReadySession(JSON.stringify(parsed))).toThrow('invalid source quote offsets');
  });
});
